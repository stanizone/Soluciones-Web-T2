package com.ecogo.backend.dto;

import com.ecogo.backend.domain.RolUsuario;

import java.time.LocalDateTime;

// datos publicos de un usuaroi
public record UsuarioResponse(Long id, String nombre, String correo, RolUsuario rol, Boolean activo, LocalDateTime creadoEn) {}
