package com.ecogo.backend;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class SolicitudControllerIntegrationTest {

    private static final String CIUDADANO = "celia@ecogo.pe";
    private static final String RECOLECTOR = "juan@ecogo.pe";
    private static final String OTRO_RECOLECTOR = "ana@ecogo.pe";
    private static final String ADMIN = "maria@ecogo.pe";

    @Autowired MockMvc mockMvc;
    @Autowired ObjectMapper objectMapper;

    @Test
    void sinTokenResponde401() throws Exception {
        mockMvc.perform(get("/api/solicitudes"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    void loginIncorrectoResponde401() throws Exception {
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("correo", CIUDADANO, "password", "incorrecta1"))))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void loginDevuelveTokenYRol() throws Exception {
        mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("correo", ADMIN, "password", "ecogo2026"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.usuario.rol", is("ADMINISTRADOR")))
                .andExpect(jsonPath("$.usuario.passwordHash").doesNotExist());
    }

    @Test
    void registroCreaCiudadanoYRechazaDuplicados() throws Exception {
        var nuevo = Map.of("nombre", "Rosa Quispe", "correo", "rosa@ecogo.pe", "password", "Reciclo2026");
        mockMvc.perform(post("/api/auth/registro").contentType(MediaType.APPLICATION_JSON).content(json(nuevo)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.rol", is("CIUDADANO")));
        mockMvc.perform(post("/api/auth/registro").contentType(MediaType.APPLICATION_JSON).content(json(nuevo)))
                .andExpect(status().isConflict());
    }

    @Test
    void registroExigeContrasenaSegura() throws Exception {
        mockMvc.perform(post("/api/auth/registro").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("nombre", "Rosa", "correo", "rosa2@ecogo.pe", "password", "123"))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.password").exists());
    }

    @Test
    void ciudadanoVeSoloSusSolicitudes() throws Exception {
        mockMvc.perform(auth(get("/api/solicitudes"), CIUDADANO))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$[*].solicitante.correo", everyItem(is(CIUDADANO))));
    }

    @Test
    void recolectorVeSoloSusServiciosAsignados() throws Exception {
        mockMvc.perform(auth(get("/api/solicitudes"), RECOLECTOR))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].recolector.correo", everyItem(is(RECOLECTOR))));
    }

    @Test
    void administradorFiltraPorMaterial() throws Exception {
        mockMvc.perform(auth(get("/api/solicitudes").param("material", "PAPEL"), ADMIN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThanOrEqualTo(1))))
                .andExpect(jsonPath("$[*].material", everyItem(is("PAPEL"))));
    }

    @Test
    void flujoCompletoDeUnaSolicitud() throws Exception {
        //Crear solicitud como cuidadano 
        String creada = mockMvc.perform(auth(post("/api/solicitudes"), CIUDADANO)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of(
                                "material", "PAPEL",
                                "cantidadKg", 10,
                                "direccion", "Calle Prueba 123, Lince",
                                "fechaRecojo", LocalDate.now().plusDays(5).toString(),
                                "observaciones", "Prueba de integración"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estado", is("PENDIENTE")))
                .andExpect(jsonPath("$.codigo", matchesPattern("ECO-\\d+")))
                .andReturn().getResponse().getContentAsString();
        String codigo = JsonPath.read(creada, "$.codigo");

        //Asignar recolector activo como administrador
        mockMvc.perform(auth(put("/api/solicitudes/" + codigo + "/asignar"), ADMIN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("recolectorId", idDe(RECOLECTOR),
                                "fechaProgramada", LocalDate.now().plusDays(1).toString()))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado", is("ASIGNADA")))
                .andExpect(jsonPath("$.recolector.correo", is(RECOLECTOR)));

        //El recolector edita el estado a "en camino" y registra la cantidad recogida.
        mockMvc.perform(auth(put("/api/solicitudes/" + codigo + "/estado"), RECOLECTOR)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("estado", "EN_CAMINO"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado", is("EN_CAMINO")));
        mockMvc.perform(auth(patch("/api/solicitudes/" + codigo + "/estado"), RECOLECTOR)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("estado", "COMPLETADA", "cantidadRecogidaKg", 9.5, "observaciones", "Todo en orden"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado", is("COMPLETADA")))
                .andExpect(jsonPath("$.cantidadRecogidaKg", is(9.5)));

        // Consultar detallo con su historial como Ciudadano. 
        mockMvc.perform(auth(get("/api/solicitudes/" + codigo), CIUDADANO))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.historial", hasSize(4)))
                .andExpect(jsonPath("$.historial[3].estadoNuevo", is("COMPLETADA")));
    }

    @Test
    void noSePuedenSaltarEstados() throws Exception {
        mockMvc.perform(auth(patch("/api/solicitudes/ECO-1002/estado"), RECOLECTOR)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("estado", "COMPLETADA", "cantidadRecogidaKg", 5))))
                .andExpect(status().isConflict());
    }

    @Test
    void recolectorNoAsignadoRecibe403() throws Exception {
        mockMvc.perform(auth(patch("/api/solicitudes/ECO-1002/estado"), OTRO_RECOLECTOR)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("estado", "EN_CAMINO"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void cantidadRecogidaNoPuedeSerNegativa() throws Exception {
        mockMvc.perform(auth(patch("/api/solicitudes/ECO-1003/estado"), RECOLECTOR)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("estado", "COMPLETADA", "cantidadRecogidaKg", -1))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.cantidadRecogidaKg").exists());
    }

    @Test
    void ciudadanoNoPuedeAsignar() throws Exception {
        mockMvc.perform(auth(put("/api/solicitudes/ECO-1001/asignar"), CIUDADANO)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("recolectorId", 2, "fechaProgramada", LocalDate.now().toString()))))
                .andExpect(status().isForbidden());
    }

    @Test
    void noSeAsignaARecolectorInactivo() throws Exception {
        mockMvc.perform(auth(put("/api/solicitudes/ECO-1005/asignar"), ADMIN)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("recolectorId", idDe("luis@ecogo.pe"),
                                "fechaProgramada", LocalDate.now().plusDays(1).toString()))))
                .andExpect(status().isConflict());
    }

    @Test
    void debeValidarCamposObligatorios() throws Exception {
        mockMvc.perform(auth(post("/api/solicitudes"), CIUDADANO).contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fields.material").exists())
                .andExpect(jsonPath("$.fields.direccion").exists());
    }

    @Test
    void ciudadanoNoVeSolicitudesAjenas() throws Exception {
        mockMvc.perform(auth(get("/api/solicitudes/ECO-1003"), CIUDADANO))
                .andExpect(status().isForbidden());
    }
    
    @Test
    void reportesSoloParaAdministrador() throws Exception {
        mockMvc.perform(auth(get("/api/reportes"), ADMIN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.solicitudesTotales", greaterThanOrEqualTo(5)))
                .andExpect(jsonPath("$.kgPorMaterial.VIDRIO").exists());
        mockMvc.perform(auth(get("/api/reportes/resumen"), CIUDADANO))
                .andExpect(status().isForbidden());
    }

    @Test
    void ubicacionesAgrupadasPorDistrito() throws Exception {
        mockMvc.perform(auth(get("/api/ubicaciones"), ADMIN))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[*].distrito", hasItem("Miraflores")));
    }

    @Test
    void administradorCreaYDesactivaUsuarios() throws Exception {
        String creado = mockMvc.perform(auth(post("/api/usuarios"), ADMIN).contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("nombre", "Pedro Ramos", "correo", "pedro@ecogo.pe",
                                "password", "Recolector1", "rol", "RECOLECTOR"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.rol", is("RECOLECTOR")))
                .andReturn().getResponse().getContentAsString();
        Integer id = JsonPath.read(creado, "$.id");
        mockMvc.perform(auth(patch("/api/usuarios/" + id + "/estado"), ADMIN).contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("activo", false))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activo", is(false)));
    }

    @Test
    void ciudadanoNoGestionaUsuarios() throws Exception {
        mockMvc.perform(auth(get("/api/usuarios"), CIUDADANO))
                .andExpect(status().isForbidden());
    }

    // ---------- utilidades ----------

    private MockHttpServletRequestBuilder auth(MockHttpServletRequestBuilder request, String correo) throws Exception {
        return request.header(HttpHeaders.AUTHORIZATION, "Bearer " + token(correo));
    }

    private String token(String correo) throws Exception {
        String body = mockMvc.perform(post("/api/auth/login").contentType(MediaType.APPLICATION_JSON)
                        .content(json(Map.of("correo", correo, "password", "ecogo2026"))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.token");
    }

    private Number idDe(String correo) throws Exception {
        String body = mockMvc.perform(auth(get("/api/usuarios"), ADMIN))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        List<Number> ids = JsonPath.read(body, "$[?(@.correo == '" + correo + "')].id");
        return ids.get(0);
    }

    private String json(Object value) throws Exception {
        return objectMapper.writeValueAsString(value);
    }
}
