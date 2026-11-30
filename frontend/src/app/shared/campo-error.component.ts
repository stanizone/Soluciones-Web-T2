import { Component, input } from '@angular/core';
import { AbstractControl } from '@angular/forms';
import { mensajeCampo } from '../core/utils/validadores';

// Error de validación junto al campo afectado (retroalimentación inmediata)
@Component({
  selector: 'app-campo-error',
  template: `@if (mensaje(); as m) { <div class="invalid-feedback d-block">{{ m }}</div> }`
})
export class CampoErrorComponent {
  readonly control = input<AbstractControl | null>(null);
  readonly etiqueta = input('Este campo');
  mensaje(): string | null {
    return mensajeCampo(this.control(), this.etiqueta());
  }
}
