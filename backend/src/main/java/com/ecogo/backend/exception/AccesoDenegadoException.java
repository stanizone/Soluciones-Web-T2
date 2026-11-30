package com.ecogo.backend.exception;

// El usuario autenticado intenta ver o modificar datos que no le pertenecen 
public class AccesoDenegadoException extends RuntimeException {
    public AccesoDenegadoException(String message) {
        super(message);
    }
}
