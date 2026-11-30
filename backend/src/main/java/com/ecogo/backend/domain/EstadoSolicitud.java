package com.ecogo.backend.domain;

// Ciclo de vida de una solicitud de recojo.
//Flujo permitido: PENDIENTE, ASIGNADA, EN_CAMINO, COMPLETADA

public enum EstadoSolicitud {
    PENDIENTE,
    ASIGNADA,
    EN_CAMINO,
    COMPLETADA;

    // Estado al que el recolector puede avanzar desde el actual, o null si no hay ninguno.
    public EstadoSolicitud siguienteParaRecolector() {
        return switch (this) {
            case ASIGNADA -> EN_CAMINO;
            case EN_CAMINO -> COMPLETADA;
            default -> null;
        };
    }
}
