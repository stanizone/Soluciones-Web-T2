import { Component, input } from '@angular/core';

@Component({
  selector: 'app-cargando',
  template: `<div class="text-center text-secondary py-5" role="status">
    <div class="spinner-border spinner-border-sm text-success me-2" aria-hidden="true"></div>{{ texto() }}</div>`
})
export class CargandoComponent {
  readonly texto = input('Cargando...');
}
