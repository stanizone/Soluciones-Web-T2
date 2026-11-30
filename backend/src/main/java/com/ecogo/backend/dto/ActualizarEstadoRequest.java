package com.ecogo.backend.dto;

import com.ecogo.backend.domain.EstadoSolicitud;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

// Formulario de actualización de servicio del recolector 
public record ActualizarEstadoRequest(
        @NotNull(message = "Selecciona el nuevo estado") EstadoSolicitud estado,
        @DecimalMin(value = "0.0", message = "La cantidad recogida no puede ser negativa")
        @Digits(integer = 8, fraction = 2) BigDecimal cantidadRecogidaKg,
        @Size(max = 600) String observaciones
) {}
