import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ROLES, Rol, Usuario } from '../../core/models/models';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { PASSWORD_PATTERN, aplicarErroresServidor, mensajeError } from '../../core/utils/validadores';
import { CampoErrorComponent } from '../../shared/campo-error.component';
import { CargandoComponent } from '../../shared/cargando.component';
import { RolPipe } from '../../shared/pipes';

// Gestión de usuarios con rol autorizado, edición y activación de cuentas. 
@Component({
  selector: 'app-usuarios',
  imports: [ReactiveFormsModule, DatePipe, CampoErrorComponent, CargandoComponent, RolPipe],
  templateUrl: './usuarios.component.html'
})
export class UsuariosComponent {
  private readonly fb = inject(FormBuilder);
  private readonly usuarioService = inject(UsuarioService);
  private readonly toast = inject(ToastService);
  readonly yo = inject(AuthService).usuario;

  readonly roles = ROLES;
  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);
  readonly usuarios = signal<Usuario[]>([]);
  readonly filtroRol = signal<Rol | ''>('');
  readonly formularioAbierto = signal(false);
  readonly editando = signal<Usuario | null>(null);
  readonly guardando = signal(false);

  readonly visibles = computed(() => {
    const rol = this.filtroRol();
    return rol ? this.usuarios().filter(u => u.rol === rol) : this.usuarios();
  });
  readonly activos = computed(() => this.usuarios().filter(u => u.activo).length);

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(120)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    password: ['', [Validators.required, Validators.pattern(PASSWORD_PATTERN)]],
    rol: ['' as Rol | '', Validators.required],
    activo: true
  });

  constructor() {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.usuarioService.listar().subscribe({
      next: lista => { this.usuarios.set(lista); this.cargando.set(false); },
      error: err => { this.error.set(mensajeError(err)); this.cargando.set(false); }
    });
  }

  nuevo(): void {
    this.editando.set(null);
    this.form.reset({ nombre: '', correo: '', password: '', rol: '', activo: true });
    this.form.controls.password.enable();
    this.formularioAbierto.set(true);
  }

  editar(u: Usuario): void {
    this.editando.set(u);
    this.form.reset({ nombre: u.nombre, correo: u.correo, password: '', rol: u.rol, activo: u.activo });
    this.form.controls.password.disable(); // la contraseña no se edita desde aquí
    this.formularioAbierto.set(true);
  }

  cerrar(): void {
    this.formularioAbierto.set(false);
    this.editando.set(null);
  }

  esYo(u: Usuario): boolean {
    return this.yo()?.id === u.id;
  }

  guardar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    const v = this.form.getRawValue();
    const rol = v.rol as Rol;
    const editando = this.editando();
    this.guardando.set(true);
    const peticion = editando
      ? this.usuarioService.actualizar(editando.id, { nombre: v.nombre.trim(), correo: v.correo.trim(), rol, activo: v.activo })
      : this.usuarioService.crear({ nombre: v.nombre.trim(), correo: v.correo.trim(), password: v.password, rol });
    peticion.subscribe({
      next: usuario => {
        this.guardando.set(false);
        this.usuarios.update(lista => editando ? lista.map(x => x.id === usuario.id ? usuario : x) : [...lista, usuario]
          .sort((a, b) => a.nombre.localeCompare(b.nombre)));
        this.toast.exito(editando ? 'Usuario actualizado' : 'Usuario creado', `${usuario.nombre} · ${new RolPipe().transform(usuario.rol)}`);
        this.cerrar();
      },
      error: (err: unknown) => {
        this.guardando.set(false);
        if (err instanceof HttpErrorResponse && err.status === 409) {
          const msg = mensajeError(err);
          if (msg.toLowerCase().includes('correo')) {
            this.form.controls.correo.setErrors({ servidor: msg });
            this.form.controls.correo.markAsTouched();
            return;
          }
        }
        aplicarErroresServidor(this.form, err);
        this.toast.error('No se pudo guardar', mensajeError(err));
      }
    });
  }

  alternarEstado(u: Usuario): void {
    this.usuarioService.cambiarEstado(u.id, !u.activo).subscribe({
      next: actualizado => {
        this.usuarios.update(lista => lista.map(x => x.id === actualizado.id ? actualizado : x));
        if (actualizado.activo) this.toast.exito('Cuenta activada', `${actualizado.nombre} puede volver a ingresar.`);
        else this.toast.aviso('Cuenta desactivada', `${actualizado.nombre} ya no podrá ingresar.`);
      },
      error: err => this.toast.error('No se pudo cambiar el estado', mensajeError(err))
    });
  }
}
