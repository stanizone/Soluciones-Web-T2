package com.ecogo.backend.dto;

import com.ecogo.backend.domain.RolUsuario;
import jakarta.validation.constraints.*;

// Alta de usuarios por el administrador, con rol autorizado.
public record CrearUsuarioRequest(
        @NotBlank(message = "El nombre es obligatorio") @Size(max = 120) String nombre,
        @NotBlank(message = "El correo es obligatorio") @Email(message = "Ingresa un correo válido") @Size(max = 160) String correo,
        @NotBlank(message = "La contraseña es obligatoria")
        @Pattern(regexp = PasswordPolicy.REGEX, message = PasswordPolicy.MENSAJE) String password,
        @NotNull(message = "El rol es obligatorio") RolUsuario rol
) {}
