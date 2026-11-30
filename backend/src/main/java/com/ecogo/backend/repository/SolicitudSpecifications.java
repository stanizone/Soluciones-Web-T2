package com.ecogo.backend.repository;

import com.ecogo.backend.domain.EstadoSolicitud;
import com.ecogo.backend.domain.Material;
import com.ecogo.backend.entity.Solicitud;
import org.springframework.data.jpa.domain.Specification;

import java.time.LocalDate;
import java.text.Normalizer;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;

// Filtros para la consulta de solicitudes 
public final class SolicitudSpecifications {

    private SolicitudSpecifications() {}

    public static Specification<Solicitud> conEstado(EstadoSolicitud estado) {
        return (root, query, cb) -> estado == null ? null : cb.equal(root.get("estado"), estado);
    }

    public static Specification<Solicitud> conMaterial(Material material) {
        return (root, query, cb) -> material == null ? null : cb.equal(root.get("material"), material);
    }

    public static Specification<Solicitud> desde(LocalDate fecha) {
        return (root, query, cb) -> fecha == null ? null : cb.greaterThanOrEqualTo(root.get("fechaRecojo"), fecha);
    }

    public static Specification<Solicitud> hasta(LocalDate fecha) {
        return (root, query, cb) -> fecha == null ? null : cb.lessThanOrEqualTo(root.get("fechaRecojo"), fecha);
    }

    public static Specification<Solicitud> deSolicitante(Long id) {
        return (root, query, cb) -> id == null ? null : cb.equal(root.get("solicitante").get("id"), id);
    }

    public static Specification<Solicitud> deRecolector(Long id) {
        return (root, query, cb) -> id == null ? null : cb.equal(root.get("recolector").get("id"), id);
    }

    // Búsqueda libre por código, material o dirección. 
    public static Specification<Solicitud> buscar(String texto) {
        return (root, query, cb) -> {
            if (texto == null || texto.isBlank()) return null;
            String valor = texto.trim().toLowerCase(Locale.ROOT);
            String patron = "%" + valor + "%";
            // El material es un enum: se comparan sus nombres en Java
            List<Material> materiales = Arrays.stream(Material.values())
                    .filter(m -> m.name().toLowerCase(Locale.ROOT).contains(sinTildes(valor)))
                    .toList();
            var porTexto = cb.or(
                    cb.like(cb.lower(root.get("codigo")), patron),
                    cb.like(cb.lower(root.get("direccion")), patron));
            return materiales.isEmpty() ? porTexto : cb.or(porTexto, root.get("material").in(materiales));
        };
    }

    private static String sinTildes(String texto) {
        return Normalizer.normalize(texto, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
    }
}
