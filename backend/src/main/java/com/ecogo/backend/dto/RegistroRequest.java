package com.ecogo.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

// Registro público de ciudadanos El rol siempre es CIUDADANO
public record RegistroRequest(
        @NotBlank(message = "El nombre es obligatorio") @Size(max = 120) String nombre,
        @NotBlank(message = "El correo es obligatorio") @Email(message = "Ingresa un correo válido") @Size(max = 160) String correo,
        @NotBlank(message = "La contraseña es obligatoria")
        @Pattern(regexp = PasswordPolicy.REGEX, message = PasswordPolicy.MENSAJE) String password
) {}
