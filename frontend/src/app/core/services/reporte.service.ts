import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Resumen, Ubicacion } from '../models/models';


@Injectable({ providedIn: 'root' })
export class ReporteService {
  private readonly http = inject(HttpClient);
//Estadísticas
  resumen(): Observable<Resumen> {
    return this.http.get<Resumen>(`${environment.apiUrl}/reportes`);
  }
//Ubicaciones
  ubicaciones(): Observable<Ubicacion[]> {
    return this.http.get<Ubicacion[]>(`${environment.apiUrl}/ubicaciones`);
  }
}
