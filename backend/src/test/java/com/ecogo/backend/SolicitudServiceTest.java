package com.ecogo.backend;

import com.ecogo.backend.domain.EstadoSolicitud;
import com.ecogo.backend.domain.Material;
import com.ecogo.backend.domain.RolUsuario;
import com.ecogo.backend.dto.ActualizarEstadoRequest;
import com.ecogo.backend.entity.Solicitud;
import com.ecogo.backend.entity.Usuario;
import com.ecogo.backend.exception.AccesoDenegadoException;
import com.ecogo.backend.exception.ReglaNegocioException;
import com.ecogo.backend.repository.SolicitudRepository;
import com.ecogo.backend.repository.UsuarioRepository;
import com.ecogo.backend.security.UsuarioAutenticado;
import com.ecogo.backend.service.SolicitudService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

/** Pruebas unitarias de las reglas de transición de estado (US-06, US-07). */
class SolicitudServiceTest {

    private final Usuario recolector = Usuario.builder().id(2L).nombre("Juan Pérez").correo("juan@ecogo.pe").rol(RolUsuario.RECOLECTOR).build();
    private final Usuario ciudadano = Usuario.builder().id(1L).nombre("Celia Casas").correo("celia@ecogo.pe").rol(RolUsuario.CIUDADANO).build();
    private final UsuarioAutenticado juan = UsuarioAutenticado.de(recolector);

    private SolicitudRepository repository;
    private SolicitudService service;
    private Solicitud solicitud;

    @BeforeEach
    void setUp() {
        repository = mock(SolicitudRepository.class);
        service = new SolicitudService(repository, mock(UsuarioRepository.class));
        solicitud = Solicitud.builder().id(2L).codigo("ECO-1002").material(Material.PLASTICO)
                .cantidadKg(BigDecimal.TEN).direccion("Jr. Los Olivos 182, San Isidro").fechaRecojo(LocalDate.now())
                .estado(EstadoSolicitud.ASIGNADA).solicitante(ciudadano).recolector(recolector).build();
        when(repository.findByCodigo("ECO-1002")).thenReturn(Optional.of(solicitud));
    }

    @Test
    void noSePuedeSaltarDeAsignadaACompletada() {
        var request = new ActualizarEstadoRequest(EstadoSolicitud.COMPLETADA, BigDecimal.ONE, null);
        assertThrows(ReglaNegocioException.class, () -> service.actualizarEstado("ECO-1002", request, juan));
        assertEquals(EstadoSolicitud.ASIGNADA, solicitud.getEstado());
    }

    @Test
    void avanzaAEnCaminoYRegistraHistorial() {
        var response = service.actualizarEstado("ECO-1002", new ActualizarEstadoRequest(EstadoSolicitud.EN_CAMINO, null, "Saliendo"), juan);
        assertEquals(EstadoSolicitud.EN_CAMINO, response.estado());
        assertEquals(1, solicitud.getHistorial().size());
        assertEquals(EstadoSolicitud.ASIGNADA, solicitud.getHistorial().get(0).getEstadoAnterior());
    }

    @Test
    void completarExigeCantidadRecogida() {
        solicitud.setEstado(EstadoSolicitud.EN_CAMINO);
        var request = new ActualizarEstadoRequest(EstadoSolicitud.COMPLETADA, null, null);
        assertThrows(ReglaNegocioException.class, () -> service.actualizarEstado("ECO-1002", request, juan));
    }

    @Test
    void soloElRecolectorAsignadoPuedeActualizar() {
        var otro = new UsuarioAutenticado(9L, "Ana Torres", "ana@ecogo.pe", RolUsuario.RECOLECTOR);
        var request = new ActualizarEstadoRequest(EstadoSolicitud.EN_CAMINO, null, null);
        assertThrows(AccesoDenegadoException.class, () -> service.actualizarEstado("ECO-1002", request, otro));
    }

    @Test
    void unaSolicitudCompletadaNoAdmiteMasCambios() {
        solicitud.setEstado(EstadoSolicitud.COMPLETADA);
        var request = new ActualizarEstadoRequest(EstadoSolicitud.EN_CAMINO, null, null);
        var error = assertThrows(ReglaNegocioException.class, () -> service.actualizarEstado("ECO-1002", request, juan));
        assertTrue(error.getMessage().contains("ya no admite cambios"));
    }
}
