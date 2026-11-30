package com.ecogo.backend.exception;

// La violación de una regla de negocio (transición no permitida, correo duplicado...). Se traduce a HTTP 409. 
public class ReglaNegocioException extends RuntimeException {
    public ReglaNegocioException(String message) {
        super(message);
    }
}
