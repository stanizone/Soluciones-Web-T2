package com.ecogo.backend.controller;

import com.ecogo.backend.domain.EstadoSolicitud;
import com.ecogo.backend.domain.Material;
import com.ecogo.backend.dto.ActualizarEstadoRequest;
import com.ecogo.backend.dto.AsignarSolicitudRequest;
import com.ecogo.backend.dto.CrearSolicitudRequest;
import com.ecogo.backend.dto.SolicitudResponse;
import com.ecogo.backend.security.UsuarioAutenticado;
import com.ecogo.backend.service.SolicitudService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

// Solicitudes de recojo. El identificador de ruta es el código de confirmación (ECO-####).
// Asignar y actualizar estado aceptan PUT (como figura en el diseño de endpoints) y PATCH.
 
@RestController
@RequestMapping("/api/solicitudes")
@RequiredArgsConstructor
public class SolicitudController {

    private final SolicitudService solicitudService;

    @GetMapping
    public List<SolicitudResponse> listar(
            @RequestParam(required = false) EstadoSolicitud estado,
            @RequestParam(required = false) Material material,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaDesde,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fechaHasta,
            @RequestParam(required = false) String buscar,
            @RequestParam(required = false) Long solicitanteId,
            @RequestParam(required = false) Long recolectorId,
            @AuthenticationPrincipal UsuarioAutenticado actor) {
        var filtros = new SolicitudService.Filtros(estado, material, fechaDesde, fechaHasta, buscar, solicitanteId, recolectorId);
        return solicitudService.listar(filtros, actor);
    }

    @GetMapping("/{codigo}")
    public SolicitudResponse obtener(@PathVariable String codigo, @AuthenticationPrincipal UsuarioAutenticado actor) {
        return solicitudService.obtener(codigo, actor);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CIUDADANO')")
    public SolicitudResponse crear(@Valid @RequestBody CrearSolicitudRequest request,
                                   @AuthenticationPrincipal UsuarioAutenticado actor) {
        return solicitudService.crear(request, actor);
    }

    @RequestMapping(value = "/{codigo}/asignar", method = {RequestMethod.PUT, RequestMethod.PATCH})
    @PreAuthorize("hasRole('ADMINISTRADOR')")
    public SolicitudResponse asignar(@PathVariable String codigo, @Valid @RequestBody AsignarSolicitudRequest request,
                                     @AuthenticationPrincipal UsuarioAutenticado actor) {
        return solicitudService.asignar(codigo, request, actor);
    }

    @RequestMapping(value = "/{codigo}/estado", method = {RequestMethod.PUT, RequestMethod.PATCH})
    @PreAuthorize("hasRole('RECOLECTOR')")
    public SolicitudResponse actualizarEstado(@PathVariable String codigo, @Valid @RequestBody ActualizarEstadoRequest request,
                                              @AuthenticationPrincipal UsuarioAutenticado actor) {
        return solicitudService.actualizarEstado(codigo, request, actor);
    }
}
