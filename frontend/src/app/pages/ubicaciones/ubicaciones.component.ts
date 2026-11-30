import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Ubicacion } from '../../core/models/models';
import { AuthService } from '../../core/services/auth.service';
import { ReporteService } from '../../core/services/reporte.service';
import { mensajeError } from '../../core/utils/validadores';
import { CargandoComponent } from '../../shared/cargando.component';
import { EstadoBadgeComponent } from '../../shared/estado-badge.component';
import { MaterialPipe } from '../../shared/pipes';

// Direcciones registradas para los servicios, agrupadas por distrito.
// La geolocalización en mapa queda fuera del alcance inicial (sin servicios externos de geolocalización).

@Component({
  selector: 'app-ubicaciones',
  imports: [RouterLink, CargandoComponent, EstadoBadgeComponent, MaterialPipe],
  templateUrl: './ubicaciones.component.html'
})
export class UbicacionesComponent {
  private readonly reporteService = inject(ReporteService);
  readonly esRecolector = inject(AuthService).tieneRol('RECOLECTOR');

  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);
  readonly ubicaciones = signal<Ubicacion[]>([]);
  readonly totalPuntos = computed(() => this.ubicaciones().reduce((t, u) => t + u.totalSolicitudes, 0));

  constructor() {
    this.reporteService.ubicaciones().subscribe({
      next: lista => { this.ubicaciones.set(lista); this.cargando.set(false); },
      error: err => { this.error.set(mensajeError(err)); this.cargando.set(false); }
    });
  }
}
