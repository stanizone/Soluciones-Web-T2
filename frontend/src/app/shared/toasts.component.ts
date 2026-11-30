import { Component, inject } from '@angular/core';
import { ToastService } from '../core/services/toast.service';

@Component({
  selector: 'app-toasts',
  template: `
    <div class="toast-container position-fixed bottom-0 end-0 p-3" aria-live="polite">
      @for (t of toastService.toasts(); track t.id) {
        <div class="toast show align-items-center border-0 text-bg-{{ t.tipo }}" [attr.role]="t.tipo === 'danger' ? 'alert' : 'status'">
          <div class="d-flex">
            <div class="toast-body">
              <strong class="d-block">{{ t.titulo }}</strong>
              @if (t.mensaje) { <span>{{ t.mensaje }}</span> }
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" aria-label="Cerrar" (click)="toastService.cerrar(t.id)"></button>
          </div>
        </div>
      }
    </div>`
})
export class ToastsComponent {
  readonly toastService = inject(ToastService);
}
