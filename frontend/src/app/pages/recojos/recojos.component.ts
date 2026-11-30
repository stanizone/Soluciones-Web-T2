import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe, DecimalPipe } from '@angular/common';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { EstadoSolicitud, SIGUIENTE_ESTADO, Solicitud } from '../../core/models/models';
import { SolicitudService } from '../../core/services/solicitud.service';
import { ToastService } from '../../core/services/toast.service';
import { aplicarErroresServidor, mensajeError } from '../../core/utils/validadores';
import { CampoErrorComponent } from '../../shared/campo-error.component';
import { CargandoComponent } from '../../shared/cargando.component';
import { EstadoBadgeComponent } from '../../shared/estado-badge.component';
import { EstadoPipe, MaterialPipe } from '../../shared/pipes';

type FormServicio = FormGroup<{
  estado: FormControl<EstadoSolicitud>;
  cantidadRecogidaKg: FormControl<number | null>;
  observaciones: FormControl<string>;
}>;

// Recojos asignados y actualización del servicio
// estado del servicio, cantidad recogida, observaciones y botón "Guardar estado".
@Component({
  selector: 'app-recojos',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, DecimalPipe, CampoErrorComponent, CargandoComponent, EstadoBadgeComponent, MaterialPipe, EstadoPipe],
  templateUrl: './recojos.component.html'
})
export class RecojosComponent {
  private readonly fb = inject(FormBuilder);
  private readonly solicitudService = inject(SolicitudService);
  private readonly toast = inject(ToastService);

  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);
  readonly solicitudes = signal<Solicitud[]>([]);
  readonly guardando = signal<string | null>(null);
  readonly siguiente = SIGUIENTE_ESTADO;
  private readonly formularios = new Map<string, FormServicio>();

  readonly abiertas = computed(() => this.solicitudes()
    .filter(s => s.estado !== 'COMPLETADA')
    .sort((a, b) => (a.fechaProgramada ?? '').localeCompare(b.fechaProgramada ?? '')));
  readonly completadas = computed(() => this.solicitudes().filter(s => s.estado === 'COMPLETADA'));

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.solicitudService.listar().subscribe({
      next: lista => {
        this.formularios.clear();
        this.solicitudes.set(lista);
        this.cargando.set(false);
      },
      error: err => { this.error.set(mensajeError(err)); this.cargando.set(false); }
    });
  }

  // Un formulario por servicio, si se marca como completada, se debe llenar la cantidad recogida.
  form(s: Solicitud): FormServicio {
    let form = this.formularios.get(s.codigo);
    if (!form) {
      form = this.fb.group({
        estado: this.fb.nonNullable.control<EstadoSolicitud>(s.estado),
        cantidadRecogidaKg: this.fb.control<number | null>(null, [Validators.min(0)]),
        observaciones: this.fb.nonNullable.control('', Validators.maxLength(600))
      });
      const kg = form.controls.cantidadRecogidaKg;
      form.controls.estado.valueChanges.subscribe(estado => {
        kg.setValidators(estado === 'COMPLETADA' ? [Validators.required, Validators.min(0)] : [Validators.min(0)]);
        kg.updateValueAndValidity();
        if (estado === 'COMPLETADA') kg.markAsTouched();
      });
      this.formularios.set(s.codigo, form);
    }
    return form;
  }

  guardar(s: Solicitud): void {
    const form = this.form(s);
    const { estado, cantidadRecogidaKg, observaciones } = form.getRawValue();
    if (estado === s.estado) {
      this.toast.aviso('Sin cambios', 'Selecciona el siguiente estado para actualizar el servicio.');
      return;
    }
    if (form.invalid) { form.markAllAsTouched(); return; }
    this.guardando.set(s.codigo);
    this.solicitudService.actualizarEstado(s.codigo, {
      estado,
      cantidadRecogidaKg: estado === 'COMPLETADA' ? Number(cantidadRecogidaKg) : null,
      observaciones: observaciones.trim() || null
    }).subscribe({
      next: actualizada => {
        this.guardando.set(null);
        this.formularios.delete(s.codigo);
        this.solicitudes.update(lista => lista.map(x => x.codigo === actualizada.codigo ? actualizada : x));
        this.toast.exito('Estado actualizado', `${s.codigo} ahora está ${actualizada.estado === 'COMPLETADA' ? 'completada' : 'en camino'}.`);
      },
      error: err => {
        this.guardando.set(null);
        aplicarErroresServidor(form, err);
        this.toast.error('No se pudo actualizar', mensajeError(err));
      }
    });
  }
}
