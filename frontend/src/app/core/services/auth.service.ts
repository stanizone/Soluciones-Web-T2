import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginResponse, Rol, Usuario } from '../models/models';

const TOKEN_KEY = 'ecogo.token';
const USER_KEY = 'ecogo.usuario';
const EXP_KEY = 'ecogo.expira';

// Inicio y cierre de sesión  
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly url = `${environment.apiUrl}/auth`;

  private readonly _usuario = signal<Usuario | null>(this.leerUsuario());
  readonly usuario = this._usuario.asReadonly();
  readonly autenticado = computed(() => this._usuario() !== null);
  readonly rol = computed(() => this._usuario()?.rol ?? null);

  get token(): string | null {
    return this.sesionVigente() ? localStorage.getItem(TOKEN_KEY) : null;
  }

  login(correo: string, password: string): Observable<LoginResponse> {
    return this.http.post<LoginResponse>(`${this.url}/login`, { correo, password }).pipe(
      tap(res => {
        localStorage.setItem(TOKEN_KEY, res.token);
        localStorage.setItem(EXP_KEY, res.expiraEn);
        localStorage.setItem(USER_KEY, JSON.stringify(res.usuario));
        this._usuario.set(res.usuario);
      })
    );
  }

// registro de ciudadanos
  registrar(datos: { nombre: string; correo: string; password: string }): Observable<Usuario> {
    return this.http.post<Usuario>(`${this.url}/registro`, datos);
  }

  // Al cerrar cesión, se descarta el token
  logout(): void {
    if (this.token) this.http.post<void>(`${this.url}/logout`, {}).subscribe({ error: () => undefined });
    this.limpiar();
    void this.router.navigate(['/login']);
  }

  limpiar(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(EXP_KEY);
    localStorage.removeItem(USER_KEY);
    this._usuario.set(null);
  }

  tieneRol(...roles: Rol[]): boolean {
    const rol = this.rol();
    return rol !== null && roles.includes(rol);
  }

  private sesionVigente(): boolean {
    const exp = localStorage.getItem(EXP_KEY);
    return !!exp && new Date(exp).getTime() > Date.now();
  }

  private leerUsuario(): Usuario | null {
    try {
      if (!this.sesionVigente()) return null;
      const raw = localStorage.getItem(USER_KEY);
      return raw ? (JSON.parse(raw) as Usuario) : null;
    } catch {
      return null;
    }
  }
}
