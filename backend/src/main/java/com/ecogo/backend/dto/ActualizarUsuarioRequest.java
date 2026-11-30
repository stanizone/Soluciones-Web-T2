package com.ecogo.backend.dto;

import com.ecogo.backend.domain.RolUsuario;
import jakarta.validation.constraints.*;

// Edición de una cuenta por el administrador
public record ActualizarUsuarioRequest(
        @NotBlank(message = "El nombre es obligatorio") @Size(max = 120) String nombre,
        @NotBlank(message = "El correo es obligatorio") @Email(message = "Ingresa un correo válido") @Size(max = 160) String correo,
        @NotNull(message = "El rol es obligatorio") RolUsuario rol,
        @NotNull(message = "Indica si la cuenta está activa") Boolean activo
) {}
