package com.ecogo.backend.dto;

import com.ecogo.backend.domain.EstadoSolicitud;
import com.ecogo.backend.domain.Material;
import com.ecogo.backend.domain.RolUsuario;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record SolicitudResponse(
        Long id,
        String codigo,
        Material material,
        BigDecimal cantidadKg,
        String direccion,
        LocalDate fechaRecojo,
        String observaciones,
        EstadoSolicitud estado,
        LocalDate fechaProgramada,
        BigDecimal cantidadRecogidaKg,
        String observacionesServicio,
        UsuarioResumen solicitante,
        UsuarioResumen recolector,
        List<HistorialItem> historial,
        LocalDateTime creadoEn,
        LocalDateTime actualizadoEn
) {
    public record UsuarioResumen(Long id, String nombre, String correo) {}

    public record HistorialItem(EstadoSolicitud estadoAnterior, EstadoSolicitud estadoNuevo,
                                String usuario, RolUsuario rol, String comentario, LocalDateTime fecha) {}
}
