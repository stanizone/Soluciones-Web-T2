package com.ecogo.backend.controller;

import com.ecogo.backend.dto.ResumenResponse;
import com.ecogo.backend.service.ReporteService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

// Estadísticas básicas para el administrador
@RestController
@RequestMapping("/api/reportes")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMINISTRADOR')")
public class ReporteController {

    private final ReporteService reporteService;

    @GetMapping({"", "/resumen"})
    public ResumenResponse resumen() {
        return reporteService.resumen();
    }
}
