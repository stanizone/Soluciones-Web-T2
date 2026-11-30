package com.ecogo.backend.repository;

import com.ecogo.backend.domain.EstadoSolicitud;
import com.ecogo.backend.entity.Solicitud;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;

import java.util.Optional;

public interface SolicitudRepository extends JpaRepository<Solicitud, Long>, JpaSpecificationExecutor<Solicitud> {
    Optional<Solicitud> findByCodigo(String codigo);
    long countByEstado(EstadoSolicitud estado);
}
