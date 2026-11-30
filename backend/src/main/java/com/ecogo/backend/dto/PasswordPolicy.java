package com.ecogo.backend.dto;

// Requisito de contraseña segura
public final class PasswordPolicy {
    public static final String REGEX = "^(?=.*[A-Za-z])(?=.*\\d).{8,72}$";
    public static final String MENSAJE = "La contraseña debe tener entre 8 y 72 caracteres e incluir letras y números";

    private PasswordPolicy() {}
}
