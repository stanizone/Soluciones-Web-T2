package com.ecogo.backend.service;

import java.util.UUID;

// Generación del código de confirmación (RF-05). Se deriva del id autoincremental
// de la base de datos, por lo que es único aunque el servidor se reinicie.

public final class CodigoSolicitud {

    private static final long OFFSET = 1000;

    private CodigoSolicitud() {}

    public static String desdeId(Long id) {
        return "ECO-" + (OFFSET + id);
    }

    // Valor temporal único mientras la base de datos asigna el id. 
    public static String temporal() {
        return "TMP-" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
    }
}
