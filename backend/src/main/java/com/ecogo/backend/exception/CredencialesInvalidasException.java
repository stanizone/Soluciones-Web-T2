package com.ecogo.backend.exception;

// Correo o contraseña incorrectos, o cuenta desactivada
public class CredencialesInvalidasException extends RuntimeException {
    public CredencialesInvalidasException(String message) {
        super(message);
    }
}
