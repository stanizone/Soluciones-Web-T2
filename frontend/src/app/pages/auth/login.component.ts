import { Component, OnInit, inject, input, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import { mensajeError } from '../../core/utils/validadores';
import { CampoErrorComponent } from '../../shared/campo-error.component';
import { RolPipe } from '../../shared/pipes';

// Inicio de sesión: correo, contraseña, botón Ingresar y enlace para registrarse
@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink, CampoErrorComponent],
  templateUrl: './login.component.html',
  styleUrl: './auth.css'
})
export class LoginComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly toast = inject(ToastService);
  private readonly rolPipe = new RolPipe();

  // Query params: ?volver=/ruta y ?correo=... 
  readonly volver = input<string>();
  readonly correo = input<string>();

  readonly enviando = signal(false);
  readonly error = signal<string | null>(null);
  readonly verPassword = signal(false);

  readonly form = this.fb.nonNullable.group({
    correo: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  readonly demos = [
    { correo: 'celia@ecogo.pe', rol: 'Ciudadano' },
    { correo: 'juan@ecogo.pe', rol: 'Recolector' },
    { correo: 'maria@ecogo.pe', rol: 'Administrador' }
  ];

  ngOnInit(): void {
    const correo = this.correo();
    if (correo) this.form.controls.correo.setValue(correo);
  }

  usarDemo(correo: string): void {
    this.form.setValue({ correo, password: 'ecogo2026' });
    this.error.set(null);
  }

  ingresar(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.enviando.set(true);
    this.error.set(null);
    const { correo, password } = this.form.getRawValue();
    this.auth.login(correo.trim(), password).subscribe({
      next: res => {
        this.toast.exito('Sesión iniciada', `Bienvenido(a), ${res.usuario.nombre}. Panel de ${this.rolPipe.transform(res.usuario.rol).toLowerCase()}.`);
        const destino = this.volver();
        void this.router.navigateByUrl(destino && destino.startsWith('/') ? destino : '/dashboard');
      },
      error: err => {
        this.enviando.set(false);
        this.error.set(mensajeError(err));
      }
    });
  }
}
