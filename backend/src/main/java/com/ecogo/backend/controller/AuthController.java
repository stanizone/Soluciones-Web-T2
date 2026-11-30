package com.ecogo.backend.controller;

import com.ecogo.backend.dto.LoginRequest;
import com.ecogo.backend.dto.LoginResponse;
import com.ecogo.backend.dto.RegistroRequest;
import com.ecogo.backend.dto.UsuarioResponse;
import com.ecogo.backend.security.UsuarioAutenticado;
import com.ecogo.backend.service.AuthService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
@RequiredArgsConstructor
public class AuthController {

    private final AuthService authService;

    // Inicio de sesión: devuelve el token JWT y los datos del usuario para redirigir a su panel
    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request) {
        return authService.login(request);
    }

    // Registro público de ciudadanos 
    @PostMapping("/registro")
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioResponse registro(@Valid @RequestBody RegistroRequest request) {
        return authService.registrarCiudadano(request);
    }

    @GetMapping("/me")
    public UsuarioResponse perfil(@AuthenticationPrincipal UsuarioAutenticado actor) {
        return authService.perfil(actor);
    }

    // Cierre de sesión , eliminando también el token del cliente
    
    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout() {
  
    }
}
