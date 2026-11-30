import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Rol } from '../models/models';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

// Solo usuarios que se registraron
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.autenticado() && auth.token) return true;
  auth.limpiar();
  return inject(Router).createUrlTree(['/login'], { queryParams: { volver: state.url } });
};

// si ya está registrado ya no muestra la pantalla de login y registro
export const invitadoGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.autenticado() && auth.token ? inject(Router).createUrlTree(['/dashboard']) : true;
};

// Navegación por rol
export const rolGuard: CanActivateFn = route => {
  const roles = (route.data['roles'] ?? []) as Rol[];
  const auth = inject(AuthService);
  if (roles.length === 0 || auth.tieneRol(...roles)) return true;
  inject(ToastService).aviso('Acceso restringido', 'Tu rol no tiene acceso a esa sección.');
  return inject(Router).createUrlTree(['/dashboard']);
};
