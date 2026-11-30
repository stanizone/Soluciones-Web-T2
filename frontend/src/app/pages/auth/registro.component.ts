import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { PASSWORD_PATTERN, aplicarErroresServidor, coinciden, mensajeError } from '../../core/utils/validadores';
import { CampoErrorComponent } from '../../shared/campo-error.component';

// Formulario de registro de usuario: nombre, correo y contraseña.
// El registro siempre crea un ciudadano; los demás roles los asigna el administrador.
@Component({
  selector: 'app-registro',
  imports: [ReactiveFormsModule, RouterLink, CampoErrorComponent],
  templateUrl: './registro.component.html',
  styleUrl: './auth.css'
})
export class RegistroComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);

  readonly enviando = signal(false);
  readonly error = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    nombre: ['', [Validators.required, Validators.maxLength(120)]],
    correo: ['', [Validators.required, Validators.email, Validators.maxLength(160)]],
    password: ['', [Validators.required, Validators.pattern(PASSWORD_PATTERN)]],
    confirmar: ['', Validators.required]
  }, { validators: coinciden('password', 'confirmar') });

  registrar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.enviando.set(true);
    this.error.set(null);
    const { nombre, correo, password } = this.form.getRawValue();
    this.auth.registrar({ nombre: nombre.trim(), correo: correo.trim(), password }).subscribe({
      next: usuario => {
        this.toast.exito('Cuenta creada', 'Ya puedes iniciar sesión con tu correo y contraseña.');
        void this.router.navigate(['/login'], { queryParams: { correo: usuario.correo } });
      },
      error: (err: unknown) => {
        this.enviando.set(false);
        if (err instanceof HttpErrorResponse && err.status === 409) {
          this.form.controls.correo.setErrors({ servidor: 'Ya existe una cuenta registrada con ese correo.' });
          this.form.controls.correo.markAsTouched();
          return;
        }
        aplicarErroresServidor(this.form, err);
        this.error.set(mensajeError(err));
      }
    });
  }
}
