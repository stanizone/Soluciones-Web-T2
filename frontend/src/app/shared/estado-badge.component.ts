import { Component, input } from '@angular/core';
import { ESTADO_LABEL, EstadoSolicitud } from '../core/models/models';

// El estado se distingue por color y también por texto
@Component({
  selector: 'app-estado-badge',
  template: `<span class="badge rounded-pill estado estado-{{ estado().toLowerCase() }}">
    <i class="bi {{ icono[estado()] }} me-1" aria-hidden="true"></i>{{ etiqueta[estado()] }}</span>`
})
export class EstadoBadgeComponent {
  readonly estado = input.required<EstadoSolicitud>();
  readonly etiqueta = ESTADO_LABEL;
  readonly icono: Record<EstadoSolicitud, string> = {
    PENDIENTE: 'bi-hourglass-split',
    ASIGNADA: 'bi-person-check',
    EN_CAMINO: 'bi-truck',
    COMPLETADA: 'bi-check-circle'
  };
}
