package com.ecogo.backend.controller;

import com.ecogo.backend.domain.RolUsuario;
import com.ecogo.backend.dto.ActualizarUsuarioRequest;
import com.ecogo.backend.dto.CambiarEstadoUsuarioRequest;
import com.ecogo.backend.dto.CrearUsuarioRequest;
import com.ecogo.backend.dto.UsuarioResponse;
import com.ecogo.backend.security.UsuarioAutenticado;
import com.ecogo.backend.service.UsuarioService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Gestión de usuarios
@RestController
@RequestMapping("/api/usuarios")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMINISTRADOR')")
public class UsuarioController {

    private final UsuarioService usuarioService;

    // ej: GET /api/usuarios?rol=RECOLECTOR&activo=true para el selector de asignación. 
    @GetMapping
    public List<UsuarioResponse> listar(@RequestParam(required = false) RolUsuario rol,
                                        @RequestParam(required = false) Boolean activo) {
        return usuarioService.listar(rol, activo);
    }

    @GetMapping("/{id}")
    public UsuarioResponse obtener(@PathVariable Long id) {
        return usuarioService.obtener(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioResponse crear(@Valid @RequestBody CrearUsuarioRequest request) {
        return usuarioService.crear(request);
    }

    @PutMapping("/{id}")
    public UsuarioResponse actualizar(@PathVariable Long id, @Valid @RequestBody ActualizarUsuarioRequest request,
                                      @AuthenticationPrincipal UsuarioAutenticado actor) {
        return usuarioService.actualizar(id, request, actor);
    }

    @PatchMapping("/{id}/estado")
    public UsuarioResponse cambiarEstado(@PathVariable Long id, @Valid @RequestBody CambiarEstadoUsuarioRequest request,
                                         @AuthenticationPrincipal UsuarioAutenticado actor) {
        return usuarioService.cambiarEstado(id, request.activo(), actor);
    }
}
