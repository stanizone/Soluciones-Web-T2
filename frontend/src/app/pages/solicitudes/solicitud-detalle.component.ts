import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { DatePipe, DecimalPipe, Location } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ESTADOS, Solicitud } from '../../core/models/models';
import { SolicitudService } from '../../core/services/solicitud.service';
import { mensajeError } from '../../core/utils/validadores';
import { CargandoComponent } from '../../shared/cargando.component';
import { EstadoBadgeComponent } from '../../shared/estado-badge.component';
import { EstadoPipe, MaterialPipe, RolPipe } from '../../shared/pipes';

// Detalle con recolector asignado,seguimiento e historial
@Component({
  selector: 'app-solicitud-detalle',
  imports: [RouterLink, DatePipe, DecimalPipe, CargandoComponent, EstadoBadgeComponent, MaterialPipe, EstadoPipe, RolPipe],
  templateUrl: './solicitud-detalle.component.html'
})
export class SolicitudDetalleComponent {
  private readonly solicitudService = inject(SolicitudService);
  private readonly location = inject(Location);

  readonly codigo = input.required<string>();

  readonly solicitud = signal<Solicitud | null>(null);
  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);
  readonly estados = ESTADOS;
  readonly indiceActual = computed(() => {
    const s = this.solicitud();
    return s ? this.estados.indexOf(s.estado) : -1;
  });

  constructor() {
    effect(() => {
      const codigo = this.codigo();
      this.cargando.set(true);
      this.error.set(null);
      this.solicitudService.obtener(codigo).subscribe({
        next: s => { this.solicitud.set(s); this.cargando.set(false); },
        error: err => { this.error.set(mensajeError(err)); this.cargando.set(false); }
      });
    });
  }

  volver(): void {
    this.location.back();
  }
}
