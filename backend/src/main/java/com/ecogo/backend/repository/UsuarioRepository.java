package com.ecogo.backend.repository;

import com.ecogo.backend.domain.RolUsuario;
import com.ecogo.backend.entity.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    Optional<Usuario> findByCorreoIgnoreCase(String correo);
    List<Usuario> findAllByOrderByNombreAsc();
    List<Usuario> findByRolOrderByNombreAsc(RolUsuario rol);
    List<Usuario> findByRolAndActivoOrderByNombreAsc(RolUsuario rol, Boolean activo);
    List<Usuario> findByActivoOrderByNombreAsc(Boolean activo);
    boolean existsByCorreoIgnoreCase(String correo);
    boolean existsByCorreoIgnoreCaseAndIdNot(String correo, Long id);
}
