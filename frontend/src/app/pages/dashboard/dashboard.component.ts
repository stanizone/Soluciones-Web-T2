import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { MATERIALES, MATERIAL_ICON, Resumen, Solicitud } from '../../core/models/models';
import { AuthService } from '../../core/services/auth.service';
import { ReporteService } from '../../core/services/reporte.service';
import { SolicitudService } from '../../core/services/solicitud.service';
import { hoyIso } from '../../core/utils/fechas';
import { mensajeError } from '../../core/utils/validadores';
import { CargandoComponent } from '../../shared/cargando.component';
import { EstadoBadgeComponent } from '../../shared/estado-badge.component';
import { MaterialPipe } from '../../shared/pipes';

interface Indicador { etiqueta: string; valor: string; detalle: string; icono: string; }

// Resumen de la actividad según rol.
@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DatePipe, DecimalPipe, CargandoComponent, EstadoBadgeComponent, MaterialPipe],
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent {
  private readonly auth = inject(AuthService);
  private readonly solicitudService = inject(SolicitudService);
  private readonly reporteService = inject(ReporteService);

  readonly usuario = this.auth.usuario;
  readonly rol = this.auth.rol;
  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);
  readonly solicitudes = signal<Solicitud[]>([]);
  readonly resumen = signal<Resumen | null>(null);
  readonly materiales = MATERIALES;
  readonly iconos = MATERIAL_ICON;
  readonly hoy = new Date();

  readonly abiertas = computed(() => this.solicitudes().filter(s => s.estado !== 'COMPLETADA'));
  readonly completadas = computed(() => this.solicitudes().filter(s => s.estado === 'COMPLETADA'));
  readonly kgRecogidos = computed(() => this.completadas().reduce((t, s) => t + (s.cantidadRecogidaKg ?? 0), 0));
  readonly recientes = computed(() =>
    [...this.solicitudes()].sort((a, b) => b.actualizadoEn.localeCompare(a.actualizadoEn)).slice(0, 5));

  readonly kgPorMaterial = computed(() => {
    const total = this.kgRecogidos();
    return this.materiales.map(m => {
      const kg = this.completadas().filter(s => s.material === m).reduce((t, s) => t + (s.cantidadRecogidaKg ?? 0), 0);
      return { material: m, kg, pct: total ? Math.round((kg / total) * 100) : 0 };
    });
  });

  readonly proximo = computed(() =>
    [...this.abiertas()].sort((a, b) => (a.fechaProgramada ?? a.fechaRecojo).localeCompare(b.fechaProgramada ?? b.fechaRecojo))[0]);

  readonly indicadores = computed<Indicador[]>(() => {
    const abiertas = this.abiertas().length;
    const completadas = this.completadas().length;
    const kg = `${this.kgRecogidos().toLocaleString('es-PE', { maximumFractionDigits: 1 })} kg`;
    switch (this.rol()) {
      case 'RECOLECTOR': {
        const hoy = this.abiertas().filter(s => s.fechaProgramada === hoyIso()).length;
        return [
          { etiqueta: 'Servicios asignados', valor: String(abiertas), detalle: `${hoy} programado(s) para hoy`, icono: 'bi-clipboard-check' },
          { etiqueta: 'En camino', valor: String(this.solicitudes().filter(s => s.estado === 'EN_CAMINO').length), detalle: 'Rutas activas', icono: 'bi-truck' },
          { etiqueta: 'Completados', valor: String(completadas), detalle: 'Servicios cerrados', icono: 'bi-check2-circle' },
          { etiqueta: 'Kg recolectados', valor: kg, detalle: 'Cantidad real registrada', icono: 'bi-recycle' }
        ];
      }
      case 'ADMINISTRADOR': {
        const r = this.resumen();
        return [
          { etiqueta: 'Solicitudes activas', valor: String(abiertas), detalle: `${r?.pendientes ?? 0} pendiente(s) de asignar`, icono: 'bi-list-check' },
          { etiqueta: 'Kg recuperados', valor: `${(r?.kgRecogidos ?? 0).toLocaleString('es-PE')} kg`, detalle: `${r?.completadas ?? 0} servicio(s) completado(s)`, icono: 'bi-recycle' },
          { etiqueta: 'Recolectores activos', valor: String(r?.recolectoresActivos ?? 0), detalle: 'Disponibles para asignar', icono: 'bi-people' },
          { etiqueta: 'Tasa de cumplimiento', valor: `${r?.tasaCumplimiento ?? 0}%`, detalle: 'Completadas / registradas', icono: 'bi-graph-up' }
        ];
      }
      default: {
        const p = this.proximo();
        return [
          { etiqueta: 'Mis solicitudes', valor: String(this.solicitudes().length), detalle: `${abiertas} en seguimiento`, icono: 'bi-list-check' },
          { etiqueta: 'Kg recuperados', valor: kg, detalle: `${completadas} servicio(s) completado(s)`, icono: 'bi-recycle' },
          { etiqueta: 'Próximo recojo', valor: p ? this.fechaCorta(p.fechaProgramada ?? p.fechaRecojo) : '—', detalle: p ? p.codigo : 'Sin recojos programados', icono: 'bi-calendar-event' },
          { etiqueta: 'Completadas', valor: String(completadas), detalle: 'Servicios cerrados', icono: 'bi-check2-circle' }
        ];
      }
    }
  });

  constructor() {
    const resumen$ = this.auth.tieneRol('ADMINISTRADOR') ? this.reporteService.resumen() : of(null);
    forkJoin({ solicitudes: this.solicitudService.listar(), resumen: resumen$ }).subscribe({
      next: ({ solicitudes, resumen }) => {
        this.solicitudes.set(solicitudes);
        this.resumen.set(resumen);
        this.cargando.set(false);
      },
      error: err => {
        this.error.set(mensajeError(err));
        this.cargando.set(false);
      }
    });
  }

  primerNombre(): string {
    return (this.usuario()?.nombre ?? '').split(' ')[0];
  }

  private fechaCorta(iso: string): string {
    return new Date(`${iso}T12:00:00`).toLocaleDateString('es-PE', { day: '2-digit', month: 'short' });
  }
}
