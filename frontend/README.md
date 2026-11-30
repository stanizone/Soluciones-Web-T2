
La URL de la API está en 'src/environments/environment.development.ts' para desarrollo y
'src/environments/environment.ts' para producción
El backend ya permite el origen http://localhost:4200 por CORS.

#Estrucutra:

src/app
├── app.component.ts            
├── app.routes.ts               
├── layout/                     LayoutComponent: menú lateral, barra superior y área de contenido
├── core/
│   ├── models/models.ts        Contratos JSON de la API y catálogos (estados, materiales, roles)
│   ├── services/               AuthService, SolicitudService, UsuarioService, ReporteService, ToastService
│   ├── interceptors/           Envía tokens y gestiona sesión expirada
│   ├── guards/                 authGuard, invitadoGuard, rolGuard
│   └── utils/                  Validadores y mensajes de error
├── shared/                     Badge de estado, errores de campo, pipes, toasts
└── pages/
    ├── auth/                   Login y registro
    ├── dashboard/              DashboardComponent
    ├── solicitudes/            SolicitudesComponent, NuevaSolicitud y Detalle
    ├── recojos/                RecojosComponent 
    ├── asignaciones/           Asignación de recolectores 
    ├── reportes/               ReportesComponent
    ├── usuarios/               UsuariosComponent
    └── ubicaciones/            UbicacionesComponent
```

## Navegación por rol

El ciudadano puede acceder a: Resumen, Nueva solicitud, Mis solicitudes y Detalle
El recolector, a Resumen, Mis recojos, Ubicaciones y Detalle
El administrador, a Resumen, Solicitudes, Asignaciones, Ubicaciones, Reportes, Usuarios y Detalle

rolGuard, que se encuentra en la carpeta guards, impide entrar por URL a vistas de otro rol, ya que el backend vuelve a validar cada permiso.
