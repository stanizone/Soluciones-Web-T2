import { Component, computed, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { ESTADOS, ESTADO_LABEL, MATERIALES, MATERIAL_ICON, Resumen } from '../../core/models/models';
import { ReporteService } from '../../core/services/reporte.service';
import { mensajeError } from '../../core/utils/validadores';
import { CargandoComponent } from '../../shared/cargando.component';
import { MaterialPipe } from '../../shared/pipes';

// Estadísticas o reportes de materiales recolectados y solicitudes registradas.
@Component({
  selector: 'app-reportes',
  imports: [DecimalPipe, CargandoComponent, MaterialPipe],
  templateUrl: './reportes.component.html'
})
export class ReportesComponent {
  private readonly reporteService = inject(ReporteService);

  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);
  readonly resumen = signal<Resumen | null>(null);
  readonly iconos = MATERIAL_ICON;

  readonly porMaterial = computed(() => {
    const r = this.resumen();
    if (!r) return [];
    const max = Math.max(1, ...MATERIALES.map(m => Number(r.kgPorMaterial[m] ?? 0)));
    return MATERIALES.map(m => ({
      material: m,
      kg: Number(r.kgPorMaterial[m] ?? 0),
      solicitudes: r.solicitudesPorMaterial[m] ?? 0,
      pct: Math.round((Number(r.kgPorMaterial[m] ?? 0) / max) * 100)
    }));
  });

  readonly porEstado = computed(() => {
    const r = this.resumen();
    if (!r) return [];
    const valores = { PENDIENTE: r.pendientes, ASIGNADA: r.asignadas, EN_CAMINO: r.enCamino, COMPLETADA: r.completadas };
    return ESTADOS.map(e => ({
      estado: e, etiqueta: ESTADO_LABEL[e], total: valores[e],
      pct: r.solicitudesTotales ? Math.round((valores[e] / r.solicitudesTotales) * 100) : 0
    }));
  });

  readonly promedio = computed(() => {
    const r = this.resumen();
    return r && r.completadas ? Number(r.kgRecogidos) / r.completadas : 0;
  });

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.reporteService.resumen().subscribe({
      next: r => { this.resumen.set(r); this.cargando.set(false); },
      error: err => { this.error.set(mensajeError(err)); this.cargando.set(false); }
    });
  }

  imprimir(): void {
    window.print();
  }
}
