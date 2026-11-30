## Estructura del frontedd
.
├── frontend/                                           
├── index.html / styles.css / components.css / app.js   Prototipo inicial, los datos estan en memoria.
├── backend/
│   ├── pom.xml                                         
│   ├── database/ecogo_mysql.sql                        Modelo de datos MySQL 
│   ├── src/main/java/com/ecogo/backend
│   │   ├── controller/                                 Controladores REST 
│   │   ├── service/                                    Reglas de negocio
│   │   ├── repository/                                 Repositorios JPA 
│   │   ├── entity/ · dto/ · domain/                    Modelo, contratos JSON y enumeraciones
│   │   ├── security/ · config/                         JWT, Spring Security, CORS y datos demo
│   │   └── exception/                                  Errores JSON uniformes 
│   └── src/test/java/...                               Pruebas unitarias 
└── postman/                                            Colección con login JWT y 24 requests
```

Ejecutar el sistema:
    1. Backend (H2 en memoria. para MySQL, usar el perfil mysql)
        cd backend 
        vn spring-boot:run

    2. Frontend 
        cd frontend && npm install && npm start      # http://localhost:4200

    3. Abre index.html en el navegador (o con Live Server de VS Code). Cuentas demo, contraseña 'ecogo2026':
        Rol: Ciudadano. Correo: celia@ecogo.pe
        Rol: Recolector. Correo: juan@ecogo.pe
        Rol: Administrador. Correo: maria@ecogo.pe

## Backend

    cd backend
    mvn clean test                                   # pruebas 
    mvn spring-boot:run                              
    mvn spring-boot:run -Dspring-boot.run.profiles=mysql   

    API en http://localhost:8080. Detalle de endpoints, perfiles y variables en 'backend/README.md'.

