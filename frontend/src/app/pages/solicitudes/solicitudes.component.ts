import { Component, DestroyRef, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, startWith, switchMap, tap, catchError, of } from 'rxjs';
import { ESTADOS, EstadoSolicitud, FiltrosSolicitud, MATERIALES, Material, Solicitud } from '../../core/models/models';
import { AuthService } from '../../core/services/auth.service';
import { SolicitudService } from '../../core/services/solicitud.service';
import { mensajeError } from '../../core/utils/validadores';
import { CargandoComponent } from '../../shared/cargando.component';
import { EstadoBadgeComponent } from '../../shared/estado-badge.component';
import { EstadoPipe, MaterialPipe } from '../../shared/pipes';

// Buscador por código o material para seguimiento de solicitudes, También hay filtro por estado y lista con estado
// diferenciado por color. El administrador además filtra por material y fecha.
@Component({
  selector: 'app-solicitudes',
  imports: [ReactiveFormsModule, RouterLink, DatePipe, CargandoComponent, EstadoBadgeComponent, MaterialPipe, EstadoPipe],
  templateUrl: './solicitudes.component.html'
})
export class SolicitudesComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly solicitudService = inject(SolicitudService);
  private readonly destroyRef = inject(DestroyRef);

  readonly esAdmin = this.auth.tieneRol('ADMINISTRADOR');
  readonly esCiudadano = this.auth.tieneRol('CIUDADANO');
  readonly estados = ESTADOS;
  readonly materiales = MATERIALES;

  readonly cargando = signal(true);
  readonly error = signal<string | null>(null);
  readonly solicitudes = signal<Solicitud[]>([]);

  readonly filtros = this.fb.nonNullable.group({
    buscar: '',
    estado: '' as EstadoSolicitud | '',
    material: '' as Material | '',
    fechaDesde: '',
    fechaHasta: ''
  });

  constructor() {
    this.filtros.valueChanges.pipe(
      startWith(this.filtros.getRawValue()),
      debounceTime(250),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b)),
      tap(() => { this.cargando.set(true); this.error.set(null); }),
      switchMap(() => this.solicitudService.listar(this.filtrosActivos()).pipe(
        catchError(err => { this.error.set(mensajeError(err)); return of([] as Solicitud[]); }))),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe(lista => {
      this.solicitudes.set(lista);
      this.cargando.set(false);
    });
  }

  limpiar(): void {
    this.filtros.reset();
  }

  private filtrosActivos(): FiltrosSolicitud {
    const f = this.filtros.getRawValue();
    return this.esAdmin ? f : { buscar: f.buscar, estado: f.estado };
  }
}
