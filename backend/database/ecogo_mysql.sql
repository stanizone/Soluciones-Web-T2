-- =======================================================================================================
-- Uso:
--   mysql -u root -p < database/ecogo_mysql.sql
--   cd backend && mvn spring-boot:run -Dspring-boot.run.profiles=mysql
--
-- Con el perfil "mysql" Hibernate usa ddl-auto=update, así que las tablas tambiéN se crean solas.
-- Las contraseñas se guardan como hash BCrypt. 
-- Los usuarios demo los inserta la aplicación al arrancar (DataInitializer) con la contraseña ecogo2026.
-- =======================================================================================================

CREATE DATABASE IF NOT EXISTS ecogo CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE USER IF NOT EXISTS 'ecogo'@'localhost' IDENTIFIED BY 'ecogo2026';
GRANT ALL PRIVILEGES ON ecogo.* TO 'ecogo'@'localhost';
FLUSH PRIVILEGES;

USE ecogo;

-- Usuarios del sistema: ciudadanos, recolectores y administradores 
CREATE TABLE IF NOT EXISTS usuarios (
    id BIGINT NOT NULL AUTO_INCREMENT,
    nombre VARCHAR(120) NOT NULL,
    correo VARCHAR(160) NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    rol VARCHAR(20) NOT NULL,
    activo BIT(1) NOT NULL DEFAULT b'1',
    creado_en DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_usuario_correo UNIQUE (correo),
    CONSTRAINT ck_usuario_rol CHECK (rol IN ('CIUDADANO', 'RECOLECTOR', 'ADMINISTRADOR'))
) ENGINE = InnoDB;

-- Solicitudes de recojo 
CREATE TABLE IF NOT EXISTS solicitudes (
    id BIGINT NOT NULL AUTO_INCREMENT,
    codigo VARCHAR(20) NOT NULL,
    material VARCHAR(20) NOT NULL,
    cantidad_kg DECIMAL(10,2) NOT NULL,
    direccion VARCHAR(240) NOT NULL,
    fecha_recojo DATE NOT NULL,
    observaciones VARCHAR(600),
    estado VARCHAR(20) NOT NULL,
    fecha_programada DATE,
    cantidad_recogida_kg DECIMAL(10,2),
    observaciones_servicio VARCHAR(600),
    solicitante_id BIGINT NOT NULL,
    recolector_id BIGINT,
    creado_en DATETIME(6) NOT NULL,
    actualizado_en DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT uk_solicitud_codigo UNIQUE (codigo),
    CONSTRAINT fk_solicitud_solicitante FOREIGN KEY (solicitante_id) REFERENCES usuarios (id),
    CONSTRAINT fk_solicitud_recolector FOREIGN KEY (recolector_id) REFERENCES usuarios (id),
    CONSTRAINT ck_solicitud_material CHECK (material IN ('PAPEL', 'CARTON', 'PLASTICO', 'VIDRIO')),
    CONSTRAINT ck_solicitud_estado CHECK (estado IN ('PENDIENTE', 'ASIGNADA', 'EN_CAMINO', 'COMPLETADA')),
    CONSTRAINT ck_solicitud_cantidad CHECK (cantidad_kg > 0),
    CONSTRAINT ck_solicitud_recogido CHECK (cantidad_recogida_kg IS NULL OR cantidad_recogida_kg >= 0),
    INDEX idx_solicitud_estado (estado),
    INDEX idx_solicitud_material (material),
    INDEX idx_solicitud_fecha (fecha_recojo)
) ENGINE = InnoDB;

-- Historial de cambios de estado de cada solicitud (RF-10)
CREATE TABLE IF NOT EXISTS historial_estados (
    id BIGINT NOT NULL AUTO_INCREMENT,
    solicitud_id BIGINT NOT NULL,
    estado_anterior VARCHAR(20),
    estado_nuevo VARCHAR(20) NOT NULL,
    usuario_id BIGINT NOT NULL,
    comentario VARCHAR(300),
    fecha DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    CONSTRAINT fk_historial_solicitud FOREIGN KEY (solicitud_id) REFERENCES solicitudes (id) ON DELETE CASCADE,
    CONSTRAINT fk_historial_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios (id),
    INDEX idx_historial_solicitud (solicitud_id)
) ENGINE = InnoDB;

-- ej de consulta para reportes de kilos recolectados por material
-- SELECT material, COUNT(*) AS solicitudes, COALESCE(SUM(cantidad_recogida_kg), 0) AS kg
-- FROM solicitudes GROUP BY material;