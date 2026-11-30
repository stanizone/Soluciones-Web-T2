package com.ecogo.backend.service;

import com.ecogo.backend.domain.EstadoSolicitud;
import com.ecogo.backend.domain.Material;
import com.ecogo.backend.domain.RolUsuario;
import com.ecogo.backend.dto.ResumenResponse;
import com.ecogo.backend.dto.UbicacionResponse;
import com.ecogo.backend.entity.Solicitud;
import com.ecogo.backend.repository.SolicitudRepository;
import com.ecogo.backend.repository.UsuarioRepository;
import com.ecogo.backend.security.UsuarioAutenticado;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.*;
import java.util.stream.Collectors;

import static com.ecogo.backend.repository.SolicitudSpecifications.deRecolector;

// Estadísticas y consulta de ubicaciones registradas 
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class ReporteService {

    private final SolicitudRepository solicitudRepository;
    private final UsuarioRepository usuarioRepository;

    public ResumenResponse resumen() {
        List<Solicitud> solicitudes = solicitudRepository.findAll();
        long total = solicitudes.size();
        long completadas = contar(solicitudes, EstadoSolicitud.COMPLETADA);

        Map<String, Long> porMaterial = new LinkedHashMap<>();
        Map<String, BigDecimal> kgPorMaterial = new LinkedHashMap<>();
        for (Material material : Material.values()) {
            porMaterial.put(material.name(), solicitudes.stream().filter(s -> s.getMaterial() == material).count());
            kgPorMaterial.put(material.name(), sumarKg(solicitudes.stream().filter(s -> s.getMaterial() == material).toList()));
        }
        BigDecimal tasa = total == 0 ? BigDecimal.ZERO
                : BigDecimal.valueOf(completadas * 100.0 / total).setScale(1, RoundingMode.HALF_UP);

        return new ResumenResponse(total,
                contar(solicitudes, EstadoSolicitud.PENDIENTE),
                contar(solicitudes, EstadoSolicitud.ASIGNADA),
                contar(solicitudes, EstadoSolicitud.EN_CAMINO),
                completadas,
                sumarKg(solicitudes),
                tasa,
                porMaterial,
                kgPorMaterial,
                usuarioRepository.findByRolAndActivoOrderByNombreAsc(RolUsuario.RECOLECTOR, true).size());
    }

    // El administrador ve todas las direcciones, mientras que el recolector, solo las de sus servicios
    public List<UbicacionResponse> ubicaciones(UsuarioAutenticado actor) {
        List<Solicitud> solicitudes = actor.rol() == RolUsuario.RECOLECTOR
                ? solicitudRepository.findAll(deRecolector(actor.id()), Sort.by("id"))
                : solicitudRepository.findAll(Sort.by("id"));

        Map<String, List<Solicitud>> porDistrito = solicitudes.stream()
                .collect(Collectors.groupingBy(s -> distrito(s.getDireccion()), TreeMap::new, Collectors.toList()));

        return porDistrito.entrySet().stream().map(entry -> new UbicacionResponse(
                entry.getKey(),
                entry.getValue().size(),
                entry.getValue().stream().filter(s -> s.getEstado() != EstadoSolicitud.COMPLETADA).count(),
                entry.getValue().stream().map(s -> new UbicacionResponse.Punto(s.getCodigo(), s.getDireccion(),
                        s.getMaterial().name(), s.getEstado().name(),
                        s.getRecolector() == null ? null : s.getRecolector().getNombre())).toList()
        )).toList();
    }

    // Toma el texto después de la última coma como distrito ("Av. El Sol 215, Surco" -> "Surco"). 
    static String distrito(String direccion) {
        int coma = direccion.lastIndexOf(',');
        String valor = coma >= 0 ? direccion.substring(coma + 1).trim() : "";
        return valor.isEmpty() ? "Sin distrito" : valor;
    }

    private static long contar(List<Solicitud> solicitudes, EstadoSolicitud estado) {
        return solicitudes.stream().filter(s -> s.getEstado() == estado).count();
    }

    private static BigDecimal sumarKg(List<Solicitud> solicitudes) {
        return solicitudes.stream().map(Solicitud::getCantidadRecogidaKg).filter(Objects::nonNull)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
