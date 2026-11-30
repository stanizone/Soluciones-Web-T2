import { Routes } from '@angular/router';
import { authGuard, invitadoGuard, rolGuard } from './core/guards/auth.guards';
import { LayoutComponent } from './layout/layout.component';

// Mapa de navegación: todos ingresan por el inicio de sesión y, según su rol, acceden a sus vistas.
// Ciudadano: Nueva solicitud / Mis solicitudes 
// Recolector: Mis recojos 
// Administrador: gestión completa.

export const routes: Routes = [
  { path: 'login', canActivate: [invitadoGuard], title: 'EcoGo · Iniciar sesión',
    loadComponent: () => import('./pages/auth/login.component').then(m => m.LoginComponent) },
  { path: 'registro', canActivate: [invitadoGuard], title: 'EcoGo · Registro',
    loadComponent: () => import('./pages/auth/registro.component').then(m => m.RegistroComponent) },
  {
    path: '',
    component: LayoutComponent,
    canActivate: [authGuard],
    canActivateChild: [rolGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      { path: 'dashboard', title: 'EcoGo · Resumen',
        loadComponent: () => import('./pages/dashboard/dashboard.component').then(m => m.DashboardComponent) },
      { path: 'solicitudes', title: 'EcoGo · Solicitudes', data: { roles: ['CIUDADANO', 'ADMINISTRADOR'] },
        loadComponent: () => import('./pages/solicitudes/solicitudes.component').then(m => m.SolicitudesComponent) },
      { path: 'solicitudes/nueva', title: 'EcoGo · Nueva solicitud', data: { roles: ['CIUDADANO'] },
        loadComponent: () => import('./pages/solicitudes/nueva-solicitud.component').then(m => m.NuevaSolicitudComponent) },
      { path: 'solicitudes/:codigo', title: 'EcoGo · Detalle de solicitud',
        loadComponent: () => import('./pages/solicitudes/solicitud-detalle.component').then(m => m.SolicitudDetalleComponent) },
      { path: 'recojos', title: 'EcoGo · Mis recojos', data: { roles: ['RECOLECTOR'] },
        loadComponent: () => import('./pages/recojos/recojos.component').then(m => m.RecojosComponent) },
      { path: 'asignaciones', title: 'EcoGo · Asignaciones', data: { roles: ['ADMINISTRADOR'] },
        loadComponent: () => import('./pages/asignaciones/asignaciones.component').then(m => m.AsignacionesComponent) },
      { path: 'ubicaciones', title: 'EcoGo · Ubicaciones', data: { roles: ['ADMINISTRADOR', 'RECOLECTOR'] },
        loadComponent: () => import('./pages/ubicaciones/ubicaciones.component').then(m => m.UbicacionesComponent) },
      { path: 'reportes', title: 'EcoGo · Reportes', data: { roles: ['ADMINISTRADOR'] },
        loadComponent: () => import('./pages/reportes/reportes.component').then(m => m.ReportesComponent) },
      { path: 'usuarios', title: 'EcoGo · Usuarios', data: { roles: ['ADMINISTRADOR'] },
        loadComponent: () => import('./pages/usuarios/usuarios.component').then(m => m.UsuariosComponent) }
    ]
  },
  { path: '**', redirectTo: 'dashboard' }
];
