package com.ecogo.backend.dto;

import com.ecogo.backend.domain.Material;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.LocalDate;

//Formulario de registro de solicitud
// El solicitante se toma del usuario autenticado, no del cuerpo de la petición.

public record CrearSolicitudRequest(
        @NotNull(message = "Selecciona un material") Material material,
        @NotNull(message = "Indica la cantidad aproximada")
        @DecimalMin(value = "0.1", message = "La cantidad debe ser positiva")
        @Digits(integer = 8, fraction = 2) BigDecimal cantidadKg,
        @NotBlank(message = "La dirección es obligatoria") @Size(max = 240) String direccion,
        @NotNull(message = "Selecciona una fecha")
        @FutureOrPresent(message = "La fecha no puede ser anterior a hoy") LocalDate fechaRecojo,
        @Size(max = 600) String observaciones
) {}
