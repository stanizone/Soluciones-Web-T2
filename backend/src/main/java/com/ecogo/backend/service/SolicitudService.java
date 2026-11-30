package com.ecogo.backend.service;

import com.ecogo.backend.domain.EstadoSolicitud;
import com.ecogo.backend.domain.Material;
import com.ecogo.backend.domain.RolUsuario;
import com.ecogo.backend.dto.ActualizarEstadoRequest;
import com.ecogo.backend.dto.AsignarSolicitudRequest;
import com.ecogo.backend.dto.CrearSolicitudRequest;
import com.ecogo.backend.dto.SolicitudResponse;
import com.ecogo.backend.entity.HistorialEstado;
import com.ecogo.backend.entity.Solicitud;
import com.ecogo.backend.entity.Usuario;
import com.ecogo.backend.exception.AccesoDenegadoException;
import com.ecogo.backend.exception.RecursoNoEncontradoException;
import com.ecogo.backend.exception.ReglaNegocioException;
import com.ecogo.backend.repository.SolicitudRepository;
import com.ecogo.backend.repository.UsuarioRepository;
import com.ecogo.backend.security.UsuarioAutenticado;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.List;

import static com.ecogo.backend.repository.SolicitudSpecifications.*;


// Reglas de negocio de las solicitudes de recojo: registro, consulta según rol ,
// asignación, transiciones de estado, registro de recolección e historial .

@Service
@RequiredArgsConstructor
@Transactional
public class SolicitudService {

    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final SolicitudRepository solicitudRepository;
    private final UsuarioRepository usuarioRepository;

    // Filtros de consulta. Para el administrador también aplican solicitanteId y recolectorId.
    public record Filtros(EstadoSolicitud estado, Material material, LocalDate fechaDesde, LocalDate fechaHasta,
                          String buscar, Long solicitanteId, Long recolectorId) {}

    @Transactional(readOnly = true)
    public List<SolicitudResponse> listar(Filtros filtros, UsuarioAutenticado actor) {
        Specification<Solicitud> spec = Specification.where(conEstado(filtros.estado()))
                .and(conMaterial(filtros.material()))
                .and(desde(filtros.fechaDesde()))
                .and(hasta(filtros.fechaHasta()))
                .and(buscar(filtros.buscar()));
        // Cada rol ve solo lo que le corresponde
        spec = switch (actor.rol()) {
            case CIUDADANO -> spec.and(deSolicitante(actor.id()));
            case RECOLECTOR -> spec.and(deRecolector(actor.id()));
            case ADMINISTRADOR -> spec.and(deSolicitante(filtros.solicitanteId())).and(deRecolector(filtros.recolectorId()));
        };
        return solicitudRepository.findAll(spec, Sort.by(Sort.Direction.DESC, "id")).stream()
                .map(item -> toResponse(item, false))
                .toList();
    }

    @Transactional(readOnly = true)
    public SolicitudResponse obtener(String codigo, UsuarioAutenticado actor) {
        Solicitud solicitud = buscarPorCodigo(codigo);
        validarVisibilidad(solicitud, actor);
        return toResponse(solicitud, true);
    }

    public SolicitudResponse crear(CrearSolicitudRequest request, UsuarioAutenticado actor) {
        Usuario solicitante = usuarioRepository.findById(actor.id())
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el solicitante"));
        if (solicitante.getRol() != RolUsuario.CIUDADANO) {
            throw new ReglaNegocioException("Solo un ciudadano puede registrar solicitudes de recojo");
        }
        Solicitud solicitud = solicitudRepository.save(Solicitud.builder()
                .codigo(CodigoSolicitud.temporal())
                .material(request.material())
                .cantidadKg(request.cantidadKg())
                .direccion(request.direccion().trim())
                .fechaRecojo(request.fechaRecojo())
                .observaciones(textoOpcional(request.observaciones()))
                .estado(EstadoSolicitud.PENDIENTE)
                .solicitante(solicitante)
                .build());
        solicitud.setCodigo(CodigoSolicitud.desdeId(solicitud.getId()));
        solicitud.registrarCambio(null, EstadoSolicitud.PENDIENTE, solicitante, "Solicitud registrada");
        return guardar(solicitud);
    }

    public SolicitudResponse asignar(String codigo, AsignarSolicitudRequest request, UsuarioAutenticado actor) {
        Solicitud solicitud = buscarPorCodigo(codigo);
        if (solicitud.getEstado() != EstadoSolicitud.PENDIENTE) {
            throw new ReglaNegocioException("Solo se pueden asignar solicitudes en estado PENDIENTE");
        }
        Usuario recolector = usuarioRepository.findById(request.recolectorId())
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el recolector indicado"));
        if (recolector.getRol() != RolUsuario.RECOLECTOR || !Boolean.TRUE.equals(recolector.getActivo())) {
            throw new ReglaNegocioException("El usuario seleccionado no es un recolector activo");
        }
        Usuario administrador = usuarioRepository.getReferenceById(actor.id());
        solicitud.setRecolector(recolector);
        solicitud.setFechaProgramada(request.fechaProgramada());
        solicitud.setEstado(EstadoSolicitud.ASIGNADA);
        solicitud.registrarCambio(EstadoSolicitud.PENDIENTE, EstadoSolicitud.ASIGNADA, administrador,
                "Asignada a " + recolector.getNombre() + " para el " + request.fechaProgramada().format(FECHA));
        return guardar(solicitud);
    }

    public SolicitudResponse actualizarEstado(String codigo, ActualizarEstadoRequest request, UsuarioAutenticado actor) {
        Solicitud solicitud = buscarPorCodigo(codigo);
        if (solicitud.getRecolector() == null || !solicitud.getRecolector().getId().equals(actor.id())) {
            throw new AccesoDenegadoException("Solo el recolector asignado puede actualizar este servicio");
        }
        EstadoSolicitud actual = solicitud.getEstado();
        EstadoSolicitud permitido = actual.siguienteParaRecolector();
        if (permitido == null || request.estado() != permitido) {
            String sugerencia = permitido == null ? "El servicio ya no admite cambios." : "El siguiente estado permitido es " + permitido + ".";
            throw new ReglaNegocioException("Transición no permitida: " + actual + " -> " + request.estado() + ". " + sugerencia);
        }
        if (permitido == EstadoSolicitud.COMPLETADA && request.cantidadRecogidaKg() == null) {
            throw new ReglaNegocioException("La cantidad recogida es obligatoria al completar el servicio");
        }
        solicitud.setEstado(permitido);
        if (request.cantidadRecogidaKg() != null) solicitud.setCantidadRecogidaKg(request.cantidadRecogidaKg());
        String observaciones = textoOpcional(request.observaciones());
        if (observaciones != null) solicitud.setObservacionesServicio(observaciones);
        solicitud.registrarCambio(actual, permitido, solicitud.getRecolector(), observaciones);
        return guardar(solicitud);
    }

    
    // La entidad ya está gestionada por JPA: basta con sincronizar con flush para que se inserten
    // los registros nuevos del historial y se completen las fechas de auditoría.
     
    private SolicitudResponse guardar(Solicitud solicitud) {
        solicitudRepository.flush();
        return toResponse(solicitud, true);
    }

    private void validarVisibilidad(Solicitud solicitud, UsuarioAutenticado actor) {
        boolean puedeVer = switch (actor.rol()) {
            case ADMINISTRADOR -> true;
            case CIUDADANO -> solicitud.getSolicitante().getId().equals(actor.id());
            case RECOLECTOR -> solicitud.getRecolector() != null && solicitud.getRecolector().getId().equals(actor.id());
        };
        if (!puedeVer) throw new AccesoDenegadoException("No tienes acceso a la solicitud " + solicitud.getCodigo());
    }

    private Solicitud buscarPorCodigo(String codigo) {
        return solicitudRepository.findByCodigo(codigo.trim().toUpperCase())
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe la solicitud " + codigo));
    }

    private static String textoOpcional(String texto) {
        return texto == null || texto.isBlank() ? null : texto.trim();
    }

    static SolicitudResponse toResponse(Solicitud item, boolean incluirHistorial) {
        List<SolicitudResponse.HistorialItem> historial = incluirHistorial
                ? item.getHistorial().stream().map(SolicitudService::toHistorial).toList()
                : null;
        return new SolicitudResponse(item.getId(), item.getCodigo(), item.getMaterial(), item.getCantidadKg(),
                item.getDireccion(), item.getFechaRecojo(), item.getObservaciones(), item.getEstado(),
                item.getFechaProgramada(), item.getCantidadRecogidaKg(), item.getObservacionesServicio(),
                resumen(item.getSolicitante()), item.getRecolector() == null ? null : resumen(item.getRecolector()),
                historial, item.getCreadoEn(), item.getActualizadoEn());
    }

    private static SolicitudResponse.HistorialItem toHistorial(HistorialEstado h) {
        return new SolicitudResponse.HistorialItem(h.getEstadoAnterior(), h.getEstadoNuevo(),
                h.getUsuario().getNombre(), h.getUsuario().getRol(), h.getComentario(), h.getFecha());
    }

    private static SolicitudResponse.UsuarioResumen resumen(Usuario usuario) {
        return new SolicitudResponse.UsuarioResumen(usuario.getId(), usuario.getNombre(), usuario.getCorreo());
    }
}
