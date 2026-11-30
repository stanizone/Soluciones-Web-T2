package com.ecogo.backend.dto;

import java.util.List;

// Direcciones registradas agrupadas por distrito
public record UbicacionResponse(String distrito, long totalSolicitudes, long activas, List<Punto> puntos) {
    public record Punto(String codigo, String direccion, String material, String estado, String recolector) {}
}
