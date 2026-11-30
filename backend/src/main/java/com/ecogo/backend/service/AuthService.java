package com.ecogo.backend.service;

import com.ecogo.backend.domain.RolUsuario;
import com.ecogo.backend.dto.LoginRequest;
import com.ecogo.backend.dto.LoginResponse;
import com.ecogo.backend.dto.RegistroRequest;
import com.ecogo.backend.dto.UsuarioResponse;
import com.ecogo.backend.entity.Usuario;
import com.ecogo.backend.exception.CredencialesInvalidasException;
import com.ecogo.backend.exception.RecursoNoEncontradoException;
import com.ecogo.backend.repository.UsuarioRepository;
import com.ecogo.backend.security.JwtService;
import com.ecogo.backend.security.UsuarioAutenticado;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

// Inicio de sesión y registro de ciudadanos 
@Service
@RequiredArgsConstructor
@Transactional
public class AuthService {

    private static final String CREDENCIALES_INVALIDAS = "Correo o contraseña incorrectos";

    private final UsuarioRepository usuarioRepository;
    private final UsuarioService usuarioService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        Usuario usuario = usuarioRepository.findByCorreoIgnoreCase(request.correo().trim())
                .filter(u -> passwordEncoder.matches(request.password(), u.getPasswordHash()))
                .orElseThrow(() -> new CredencialesInvalidasException(CREDENCIALES_INVALIDAS));
        if (!Boolean.TRUE.equals(usuario.getActivo())) {
            throw new CredencialesInvalidasException("Tu cuenta está desactivada. Comunícate con el administrador");
        }
        JwtService.TokenGenerado token = jwtService.generar(usuario);
        return new LoginResponse(token.token(), "Bearer", token.expiraEn(), UsuarioService.toResponse(usuario));
    }

    // El registro público siempre crea cuentas con rol Ciudadano; los demás roles los asigna el administrador.
    public UsuarioResponse registrarCiudadano(RegistroRequest request) {
        return UsuarioService.toResponse(usuarioService.registrar(request.nombre(), request.correo(), request.password(), RolUsuario.CIUDADANO));
    }

    @Transactional(readOnly = true)
    public UsuarioResponse perfil(UsuarioAutenticado actor) {
        return usuarioRepository.findById(actor.id()).map(UsuarioService::toResponse)
                .orElseThrow(() -> new RecursoNoEncontradoException("No existe el usuario autenticado"));
    }
}
