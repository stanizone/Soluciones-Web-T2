

# Perfiles
1. dev (por defecto), tiene H2 en memoria.
2. mysql
3. prod, con MySQL y https, para este se requiere un keystone PKC512

mvn clean test
mvn spring-boot:run                                        para dev
mysql -u root -p < database/ecogo_mysql.sql                crea la base y el usuario ecogo
mvn spring-boot:run -Dspring-boot.run.profiles=mysql       perfil mysql


# Autenticación para poder entrar a la api, o sea al localhost:8080.

1. "POST /api/auth/login" con "{ "correo": "...", "password": "..." }" devuelve "token", "expiraEn" y "usuario", con su rol.
2. Cada petición protegida envía "Authorization: Bearer <token>".
3. Cerrar sesión: el cliente descarta el token (con "POST /api/auth/logout" responde 204).

Si el administrador desactiva una cuenta, su token deja de funcionar de inmediato.

# Métodos y Endpoints

El método POST en el endpoint /api/auth/login es accesible por todos, y su fin es el inicio de sesión.
El método POST en el endpoint /api/auth/registro es accesible por todos, y su fin es poder registrarse como ciudadano.
El método GET en el endpoint /api/auth/me es accesible por los que ya se autenticaron, y su fin es ver tu propio perfil.
El método GET en el endpoint /api/auth/solcitudes es accesible por todos, y su fin es ver tu lista de solicitudes.

El método GET en el endpoint /api/solicitudes/{codigo} es accesible por todos, y te da un detalle con historial.
El método POST en el endpoint /api/solicitudes/ es accesible por ciudadanos, y te deja registrar una solicitud.
El método PUT/PATCH en el endpoint /api/solicitudes/{codigo}/asignar es accesible por el administrador, y te deja asignar un recolector activo.
El método PUT/PATCH en el endpoint /api/solicitudes/{codigo}/estado es accesible por el recolector asignado, y le deja editar el estado de la solicitud.

El método GET en el endpoint /api/reportes/ es accesible por el Administrador, el cual te da las estadisticas de los reportes.
El método GET en el endpoint /api/ubicaciones/ es accesible por el Administrador y el recolector, que da las direcciones agrupadas por distritos.

El método GET en el endpoint /api/usuarios?rol=&activo= es accesible por el administrador, y nos permite listar usuarios.
El método POST en el endpoint /api/usuarios es accesible por el administrador, y nos permite crear usuarios con roles.
El método PUT en el endpoint /api/usuarios/{id} es accesible por el administrador, y permite editar nombre, correo, rol y estado.
El método PATCH en el endpoint /api/usuarios/{id}/estado es accesible por el administrador, y permite activar o desactivar cuentas de usuarios.
El método GET en el endpoint /actuator/health es accesible por el público, y permite ver el estado del servicio.

## Reglas de negocio

- Solo un "Ciudadano" registra solicitudes; el solicitante sale del token, no del cuerpo.
- Cantidad positiva, fecha de hoy en adelante y dirección obligatoria.
- Solo se asignan solicitudes "pendiente" y solo a recolectores activos.
- Flujo del recolector: "Asignada", "En camino" y "Completada", el orden es obligatorio.
- Al completar, la cantidad recogida es obligatoria y no puede ser negativa.
- Cada cambio de estado queda en 'historial_estados' con usuario, fecha y comentario.
- Correos únicos y contraseñas con BCrypt.
- Un administrador no puede desactivarse ni quitarse el rol a sí mismo.

# Postman

Para usarlo, importa '../postman/EcoGo.postman_collection.json', inicia el backend y ejecuta la colección completa en orden
