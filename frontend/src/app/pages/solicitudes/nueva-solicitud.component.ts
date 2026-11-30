import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MATERIALES, Material, Solicitud } from '../../core/models/models';
import { SolicitudService } from '../../core/services/solicitud.service';
import { ToastService } from '../../core/services/toast.service';
import { hoyIso } from '../../core/utils/fechas';
import { aplicarErroresServidor, fechaNoPasada, mensajeError } from '../../core/utils/validadores';
import { CampoErrorComponent } from '../../shared/campo-error.component';
import { MaterialPipe } from '../../shared/pipes';

// Registro de solicitud de recojo (material, cantidad, dirección, fecha y observaciones)
// el botón de Enviar queda deshabilitado hasta que los campos obligatorios son válidos; al guardar se muestra el código.

@Component({
  selector: 'app-nueva-solicitud',
  imports: [ReactiveFormsModule, RouterLink, CampoErrorComponent, MaterialPipe],
  templateUrl: './nueva-solicitud.component.html'
})
export class NuevaSolicitudComponent {
  private readonly fb = inject(FormBuilder);
  private readonly solicitudService = inject(SolicitudService);
  private readonly toast = inject(ToastService);

  readonly materiales = MATERIALES;
  readonly hoy = hoyIso();
  readonly enviando = signal(false);
  readonly error = signal<string | null>(null);
  readonly creada = signal<Solicitud | null>(null);

  readonly form = this.fb.group({
    material: this.fb.control<Material | null>(null, Validators.required),
    cantidadKg: this.fb.control<number | null>(null, [Validators.required, Validators.min(0.1), Validators.max(5000)]),
    direccion: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(240)]],
    fechaRecojo: [this.hoy, [Validators.required, fechaNoPasada]],
    observaciones: ['', Validators.maxLength(600)]
  });

  enviar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    this.enviando.set(true);
    this.error.set(null);
    this.solicitudService.crear({
      material: v.material!,
      cantidadKg: Number(v.cantidadKg),
      direccion: (v.direccion ?? '').trim(),
      fechaRecojo: v.fechaRecojo!,
      observaciones: v.observaciones?.trim() || null
    }).subscribe({
      next: solicitud => {
        this.enviando.set(false);
        this.creada.set(solicitud);
        this.form.reset({ material: null, cantidadKg: null, direccion: '', fechaRecojo: this.hoy, observaciones: '' });
        this.toast.exito('Solicitud registrada', `Tu código de confirmación es ${solicitud.codigo}.`);
      },
      error: err => {
        this.enviando.set(false);
        aplicarErroresServidor(this.form, err);
        this.error.set(mensajeError(err));
      }
    });
  }
}
