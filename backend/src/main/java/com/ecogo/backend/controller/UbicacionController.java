package com.ecogo.backend.controller;

import com.ecogo.backend.dto.UbicacionResponse;
import com.ecogo.backend.security.UsuarioAutenticado;
import com.ecogo.backend.service.ReporteService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

// Direcciones registradas agrupadas por distrito
@RestController
@RequestMapping("/api/ubicaciones")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMINISTRADOR', 'RECOLECTOR')")
public class UbicacionController {

    private final ReporteService reporteService;

    @GetMapping
    public List<UbicacionResponse> listar(@AuthenticationPrincipal UsuarioAutenticado actor) {
        return reporteService.ubicaciones(actor);
    }
}
