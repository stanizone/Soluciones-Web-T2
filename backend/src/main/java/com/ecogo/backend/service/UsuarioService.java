package com.ecogo.backend.service;

import com.ecogo.backend.domain.RolUsuario;
import com.ecogo.backend.dto.ActualizarUsuarioRequest;
import com.ecogo.backend.dto.CrearUsuarioRequest;
import com.ecogo.backend.dto.UsuarioResponse;
import com.ecogo.backend.entity.Usuario;
import com.ecogo.backend.exception.RecursoNoEncontradoException;
import com.ecogo.backend.exception.ReglaNegocioException;
import com.ecogo.backend.repository.UsuarioRepository;
import com.ecogo.backend.security.UsuarioAutenticado;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

// Gestión de cuentas 
@Service
@RequiredArgsConstructor
@Transactional
public class UsuarioService {

    private final UsuarioRepository usuarioRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional(readOnly = true)
    public List<UsuarioResponse> listar(RolUsuario rol, Boolean activo) {
        List<Usuario> usuarios;
        if (rol != null && activo != null) usuarios = usuarioRepository.findByRolAndActivoOrderByNombreAsc(rol, activo);
        else if (rol != null) usuarios = usuarioRepository.findByRolOrderByNombreAsc(rol);
        else if (activo != null) usuarios = usuarioRepository.findByActivoOrderByNombreAsc(activo);
        else usuarios = usuarioRepository.findAllByOrderByNombreAsc();
        return usuarios.stream().map(UsuarioService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public UsuarioResponse obtener(Long id) {
        return toResponse(buscar(id));
    }

    // Alta hecha por el administrador: puede asignar cualquier rol.
    public UsuarioResponse crear(CrearUsuarioRequest request) {
        return toResponse(registrar(request.nombre(), request.correo(), request.password(), request.rol()));
    }

    // Alta común: valida correo único y guarda la contraseña con BCrypt. 
    public Usuario registrar(String nombre, String correo, String password, RolUsuario rol) {
        String correoNormalizado = normalizar(correo);
        if (usuarioRepository.existsByCorreoIgnoreCase(correoNormalizado)) {
            throw new ReglaNegocioException("Ya existe una cuenta registrada con ese correo");
        }
        Usuario usuario = Usuario.builder()
                .nombre(nombre.trim())
                .correo(correoNormalizado)
                .passwordHash(passwordEncoder.encode(password))
                .rol(rol)
                .activo(true)
                .build();
        return usuarioRepository.save(usuario);
    }

    public UsuarioResponse actualizar(Long id, ActualizarUsuarioRequest request, UsuarioAutenticado actor) {
        Usuario usuario = buscar(id);
        String correo = normalizar(request.correo());
        if (usuarioRepository.existsByCorreoIgnoreCaseAndIdNot(correo, id)) {
            throw new ReglaNegocioException("Ya existe otra cuenta con ese correo");
        }
        validarNoSeQuitaAdmin(actor, id, request.rol(), request.activo());
        usuario.setNombre(request.nombre().trim());
        usuario.setCorreo(correo);
        usuario.setRol(request.rol());
        usuario.setActivo(request.activo());
        return toResponse(usuario);
    }

    public UsuarioResponse cambiarEstado(Long id, boolean activo, UsuarioAutenticado actor) {
        Usuario usuario = buscar(id);
        validarNoSeQuitaAdmin(actor, id, usuario.getRol(), activo);
        usuario.setActivo(activo);
        return toResponse(usuario);
    }

    public static UsuarioResponse toResponse(Usuario usuario) {
        return new UsuarioResponse(usuario.getId(), usuario.getNombre(), usuario.getCorreo(),
                usuario.getRol(), usuario.getActivo(), usuario.getCreadoEn());
    }

    private void validarNoSeQuitaAdmin(UsuarioAutenticado actor, Long id, RolUsuario nuevoRol, Boolean activo) {
        if (actor != null && actor.id().equals(id) && (nuevoRol != RolUsuario.ADMINISTRADOR || !Boolean.TRUE.equals(activo))) {
            throw new ReglaNegocioException("No puedes desactivar tu propia cuenta ni quitarte el rol de administrador");
        }
    }

    private Usuario buscar(Long id) {
        return usuarioRepository.findById(id).orElseThrow(() -> new RecursoNoEncontradoException("No existe el usuario " + id));
    }

    private static String normalizar(String correo) {
        return correo.trim().toLowerCase(Locale.ROOT);
    }
}
