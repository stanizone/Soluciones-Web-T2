import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { filter, map } from 'rxjs';
import { Rol } from '../core/models/models';
import { AuthService } from '../core/services/auth.service';
import { RolPipe } from '../shared/pipes';

interface ItemMenu { ruta: string; icono: string; texto: string; roles: Rol[]; grupo: 'operacion' | 'gestion'; }

// Menú lateral, barra superior y área de contenido 
@Component({
  selector: 'app-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, RolPipe],
  templateUrl: './layout.component.html',
  styleUrl: './layout.component.css'
})
export class LayoutComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  readonly usuario = this.auth.usuario;
  readonly menuAbierto = signal(false);

  private readonly items: ItemMenu[] = [
    { ruta: '/dashboard', icono: 'bi-house', texto: 'Resumen', roles: ['CIUDADANO', 'RECOLECTOR', 'ADMINISTRADOR'], grupo: 'operacion' },
    { ruta: '/solicitudes/nueva', icono: 'bi-plus-circle', texto: 'Nueva solicitud', roles: ['CIUDADANO'], grupo: 'operacion' },
    { ruta: '/solicitudes', icono: 'bi-list-check', texto: 'Mis solicitudes', roles: ['CIUDADANO'], grupo: 'operacion' },
    { ruta: '/recojos', icono: 'bi-truck', texto: 'Mis recojos', roles: ['RECOLECTOR'], grupo: 'operacion' },
    { ruta: '/solicitudes', icono: 'bi-list-check', texto: 'Solicitudes', roles: ['ADMINISTRADOR'], grupo: 'operacion' },
    { ruta: '/asignaciones', icono: 'bi-person-gear', texto: 'Asignaciones', roles: ['ADMINISTRADOR'], grupo: 'operacion' },
    { ruta: '/ubicaciones', icono: 'bi-geo-alt', texto: 'Ubicaciones', roles: ['ADMINISTRADOR', 'RECOLECTOR'], grupo: 'operacion' },
    { ruta: '/reportes', icono: 'bi-bar-chart', texto: 'Reportes', roles: ['ADMINISTRADOR'], grupo: 'gestion' },
    { ruta: '/usuarios', icono: 'bi-people', texto: 'Usuarios', roles: ['ADMINISTRADOR'], grupo: 'gestion' }
  ];

  // Cada usuario solo ve las opciones que tiene su rol
  readonly menu = computed(() => {
    const rol = this.auth.rol();
    const visibles = this.items.filter(i => rol !== null && i.roles.includes(rol));
    return {
      operacion: visibles.filter(i => i.grupo === 'operacion'),
      gestion: visibles.filter(i => i.grupo === 'gestion')
    };
  });

  readonly iniciales = computed(() =>
    (this.usuario()?.nombre ?? '').split(' ').filter(Boolean).slice(0, 2).map(p => p[0]).join('').toUpperCase());

  private readonly url = toSignal(
    this.router.events.pipe(filter(e => e instanceof NavigationEnd), map(e => (e as NavigationEnd).urlAfterRedirects)),
    { initialValue: this.router.url });

  readonly titulo = computed(() => {
    const url = this.url();
    const item = [...this.items].sort((a, b) => b.ruta.length - a.ruta.length).find(i => url.startsWith(i.ruta));
    if (url.startsWith('/solicitudes/') && !url.startsWith('/solicitudes/nueva')) return 'Detalle de solicitud';
    return item?.texto ?? 'EcoGo';
  });

  constructor() {
    this.router.events.pipe(filter(e => e instanceof NavigationEnd)).subscribe(() => this.menuAbierto.set(false));
  }

  cerrarSesion(): void {
    this.auth.logout();
  }
}
