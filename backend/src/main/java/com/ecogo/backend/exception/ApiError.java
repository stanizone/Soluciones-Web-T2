package com.ecogo.backend.exception;

import java.time.OffsetDateTime;
import java.util.Map;

//Formato único de error JSON para que el frontend muestre mensajes.
public record ApiError(OffsetDateTime timestamp, int status, String message, Map<String, String> fields) {

    public static ApiError of(int status, String message) {
        return new ApiError(OffsetDateTime.now(), status, message, Map.of());
    }
}
