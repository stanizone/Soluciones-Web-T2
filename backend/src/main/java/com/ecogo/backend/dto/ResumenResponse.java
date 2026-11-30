package com.ecogo.backend.dto;

import java.math.BigDecimal;
import java.util.Map;

//Estadísticas básicas 
public record ResumenResponse(
        long solicitudesTotales,
        long pendientes,
        long asignadas,
        long enCamino,
        long completadas,
        BigDecimal kgRecogidos,
        BigDecimal tasaCumplimiento,
        Map<String, Long> solicitudesPorMaterial,
        Map<String, BigDecimal> kgPorMaterial,
        long recolectoresActivos
) {}
