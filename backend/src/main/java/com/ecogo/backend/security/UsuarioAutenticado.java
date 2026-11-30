package com.ecogo.backend.security;

import com.ecogo.backend.domain.RolUsuario;
import com.ecogo.backend.entity.Usuario;

// Usuario de la petición actual, obtenido del token JWT.
public record UsuarioAutenticado(Long id, String nombre, String correo, RolUsuario rol) {

    public static UsuarioAutenticado de(Usuario usuario) {
        return new UsuarioAutenticado(usuario.getId(), usuario.getNombre(), usuario.getCorreo(), usuario.getRol());
    }

    public boolean es(RolUsuario esperado) {
        return rol == esperado;
    }
}
