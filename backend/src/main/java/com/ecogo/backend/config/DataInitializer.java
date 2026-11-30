package com.ecogo.backend.config;

import com.ecogo.backend.domain.EstadoSolicitud;
import com.ecogo.backend.domain.Material;
import com.ecogo.backend.domain.RolUsuario;
import com.ecogo.backend.entity.Solicitud;
import com.ecogo.backend.entity.Usuario;
import com.ecogo.backend.repository.SolicitudRepository;
import com.ecogo.backend.repository.UsuarioRepository;
import com.ecogo.backend.service.CodigoSolicitud;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.time.LocalDate;

// Datos de demostración (solo si la base está vacía). Desactivar con ecogo.seed.enabled=false.
// contraseña de todas las cuentas demo: ecogo2026

@Configuration
@RequiredArgsConstructor
@ConditionalOnProperty(name = "ecogo.seed.enabled", havingValue = "true", matchIfMissing = true)
public class DataInitializer {

    public static final String PASSWORD_DEMO = "ecogo2026";

    private final UsuarioRepository usuarioRepository;
    private final SolicitudRepository solicitudRepository;
    private final PasswordEncoder passwordEncoder;
    private final TransactionTemplate transactionTemplate;

    @Bean
    CommandLineRunner seedData() {
        return args -> transactionTemplate.executeWithoutResult(status -> cargar());
    }

    private void cargar() {
        if (usuarioRepository.count() > 0) return;
        Usuario celia = usuario("Celia Casas", "celia@ecogo.pe", RolUsuario.CIUDADANO, true);
        Usuario juan = usuario("Juan Pérez", "juan@ecogo.pe", RolUsuario.RECOLECTOR, true);
        Usuario maria = usuario("María López", "maria@ecogo.pe", RolUsuario.ADMINISTRADOR, true);
        Usuario ana = usuario("Ana Torres", "ana@ecogo.pe", RolUsuario.RECOLECTOR, true);
        Usuario roberto = usuario("Roberto Díaz", "roberto@ecogo.pe", RolUsuario.CIUDADANO, true);
        usuario("Luis Mendoza", "luis@ecogo.pe", RolUsuario.RECOLECTOR, false);

        LocalDate hoy = LocalDate.now();

        // ECO-1001: pendiente
        solicitud(celia, Material.CARTON, "12", "Av. Las Flores 430, Miraflores", hoy.plusDays(3),
                "Cajas plegadas junto a la puerta principal.");

        // ECO-1002: asignada a Juan
        Solicitud s2 = solicitud(celia, Material.PLASTICO, "8", "Jr. Los Olivos 182, San Isidro", hoy.plusDays(2),
                "Bolsas transparentes, separadas por tipo.");
        asignar(s2, juan, maria, hoy.plusDays(2));

        // ECO-1003: en camino con Juan
        Solicitud s3 = solicitud(roberto, Material.PAPEL, "15", "Calle Grau 690, Barranco", hoy,
                "Material seco. Tocar el timbre azul.");
        asignar(s3, juan, maria, hoy);
        avanzar(s3, EstadoSolicitud.EN_CAMINO, null, "Inicio de ruta");

        // ECO-1004: completada por Ana
        Solicitud s4 = solicitud(celia, Material.VIDRIO, "22", "Av. El Sol 215, Surco", hoy,
                "Frascos y botellas sin tapas.");
        asignar(s4, ana, maria, hoy);
        avanzar(s4, EstadoSolicitud.EN_CAMINO, null, "Inicio de ruta");
        avanzar(s4, EstadoSolicitud.COMPLETADA, new BigDecimal("20"), "Se recogieron 20 kg; dos frascos rotos descartados.");

        // ECO-1005: pendiente
        solicitud(roberto, Material.PAPEL, "6", "Calle Lima 102, Pueblo Libre", hoy.plusDays(4), null);
    }

    private Usuario usuario(String nombre, String correo, RolUsuario rol, boolean activo) {
        return usuarioRepository.save(Usuario.builder().nombre(nombre).correo(correo)
                .passwordHash(passwordEncoder.encode(PASSWORD_DEMO)).rol(rol).activo(activo).build());
    }

    private Solicitud solicitud(Usuario ciudadano, Material material, String kg, String direccion, LocalDate fecha, String obs) {
        Solicitud s = solicitudRepository.save(Solicitud.builder().codigo(CodigoSolicitud.temporal())
                .material(material).cantidadKg(new BigDecimal(kg)).direccion(direccion).fechaRecojo(fecha)
                .observaciones(obs).estado(EstadoSolicitud.PENDIENTE).solicitante(ciudadano).build());
        s.setCodigo(CodigoSolicitud.desdeId(s.getId()));
        s.registrarCambio(null, EstadoSolicitud.PENDIENTE, ciudadano, "Solicitud registrada");
        return s;
    }

    private void asignar(Solicitud s, Usuario recolector, Usuario admin, LocalDate fecha) {
        s.setRecolector(recolector);
        s.setFechaProgramada(fecha);
        s.setEstado(EstadoSolicitud.ASIGNADA);
        s.registrarCambio(EstadoSolicitud.PENDIENTE, EstadoSolicitud.ASIGNADA, admin, "Asignada a " + recolector.getNombre());
    }

    private void avanzar(Solicitud s, EstadoSolicitud nuevo, BigDecimal kg, String comentario) {
        EstadoSolicitud anterior = s.getEstado();
        s.setEstado(nuevo);
        if (kg != null) s.setCantidadRecogidaKg(kg);
        if (nuevo == EstadoSolicitud.COMPLETADA) s.setObservacionesServicio(comentario);
        s.registrarCambio(anterior, nuevo, s.getRecolector(), comentario);
    }
}
