import { Component, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { Solicitud, Usuario } from '../../core/models/models';
import { SolicitudService } from '../../core/services/solicitud.service';
import { ToastService } from '../../core/services/toast.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { hoyIso } from '../../core/utils/fechas';
import { fechaNoPasada, mensajeError } from '../../core/utils/validadores';
import { CampoErrorComponent } from '../../shared/campo-error.component';
import { CargandoComponent } from '../../shared/cargando.component';
import { MaterialPipe } from '../../shared/pipes';

type FormAsignacion = FormGroup<{ recolectorId: FormControl<number | null>; fechaProgramada: FormControl<string> }>;


// Asignación de recolectores : solicitudes pendientes, botón «Asignar», lista de recolectores
// activos, fecha programada y confirmación de la asignación.
 
@Component({
  selector: 'app-asignaciones',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, CampoErrorComponent, CargandoComponent, MaterialPipe],
  templateUrl: './asignaciones.component.html'
})
export class AsignacionesComponent {
  private readonly fb = inject(FormBuilder);
  private readonly solicitudService = inject(SolicitudService);
  private readonly usuarioService = inject(UsuarioService);
  private readonly toast = inject(ToastService);

  readonly hoy = hoyIso();
  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);
  readonly pendientes = signal<Solicitud[]>([]);
  readonly recolectores = signal<Usuario[]>([]);
  readonly confirmando = signal<string | null>(null);
  readonly guardando = signal(false);
  private readonly formularios = new Map<string, FormAsignacion>();

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(null);
    forkJoin({
      pendientes: this.solicitudService.listar({ estado: 'PENDIENTE' }),
      recolectores: this.usuarioService.recolectoresActivos()
    }).subscribe({
      next: ({ pendientes, recolectores }) => {
        this.formularios.clear();
        this.pendientes.set([...pendientes].sort((a, b) => a.fechaRecojo.localeCompare(b.fechaRecojo)));
        this.recolectores.set(recolectores);
        this.cargando.set(false);
      },
      error: err => { this.error.set(mensajeError(err)); this.cargando.set(false); }
    });
  }

  form(s: Solicitud): FormAsignacion {
    let form = this.formularios.get(s.codigo);
    if (!form) {
      form = this.fb.group({
        recolectorId: this.fb.control<number | null>(null, Validators.required),
        fechaProgramada: this.fb.nonNullable.control(s.fechaRecojo < this.hoy ? this.hoy : s.fechaRecojo, [Validators.required, fechaNoPasada])
      });
      this.formularios.set(s.codigo, form);
    }
    return form;
  }

  nombreRecolector(id: number | null): string {
    return this.recolectores().find(r => r.id === Number(id))?.nombre ?? '';
  }

  // Al hacer click valida y pide confirmación. 
  pedirConfirmacion(s: Solicitud): void {
    const form = this.form(s);
    if (form.invalid) { form.markAllAsTouched(); return; }
    this.confirmando.set(s.codigo);
  }

  confirmar(s: Solicitud): void {
    const { recolectorId, fechaProgramada } = this.form(s).getRawValue();
    this.guardando.set(true);
    this.solicitudService.asignar(s.codigo, { recolectorId: Number(recolectorId), fechaProgramada }).subscribe({
      next: asignada => {
        this.guardando.set(false);
        this.confirmando.set(null);
        this.formularios.delete(s.codigo);
        this.pendientes.update(lista => lista.filter(x => x.codigo !== s.codigo));
        this.toast.exito('Servicio asignado', `${s.codigo} fue asignada a ${asignada.recolector?.nombre}. Ya es visible para el recolector.`);
      },
      error: err => {
        this.guardando.set(false);
        this.confirmando.set(null);
        this.toast.error('No se pudo asignar', mensajeError(err));
        this.cargar();
      }
    });
  }
}
