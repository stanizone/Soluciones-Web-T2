package com.ecogo.backend.dto;

import jakarta.validation.constraints.FutureOrPresent;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.time.LocalDate;

// Formulario de asignar recojo
public record AsignarSolicitudRequest(
        @NotNull(message = "Selecciona un recolector") @Positive Long recolectorId,
        @NotNull(message = "Selecciona la fecha programada")
        @FutureOrPresent(message = "La fecha programada no puede ser anterior a hoy") LocalDate fechaProgramada
) {}
