import { Injectable, signal } from '@angular/core';

export type TipoToast = 'success' | 'danger' | 'warning' | 'info';

export interface Toast {
  id: number;
  tipo: TipoToast;
  titulo: string;
  mensaje: string;
}

// Mensajes de confirmación, advertencia y error
@Injectable({ providedIn: 'root' })
export class ToastService {
  private siguienteId = 1;
  readonly toasts = signal<Toast[]>([]);

  exito(titulo: string, mensaje = ''): void { this.mostrar('success', titulo, mensaje); }
  error(titulo: string, mensaje = ''): void { this.mostrar('danger', titulo, mensaje, 6000); }
  aviso(titulo: string, mensaje = ''): void { this.mostrar('warning', titulo, mensaje); }

  cerrar(id: number): void {
    this.toasts.update(lista => lista.filter(t => t.id !== id));
  }

  private mostrar(tipo: TipoToast, titulo: string, mensaje: string, duracion = 4000): void {
    const toast: Toast = { id: this.siguienteId++, tipo, titulo, mensaje };
    this.toasts.update(lista => [...lista, toast]);
    setTimeout(() => this.cerrar(toast.id), duracion);
  }
}
