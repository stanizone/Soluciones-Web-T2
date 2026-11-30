import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ActualizarEstadoRequest, AsignarSolicitudRequest, CrearSolicitudRequest, FiltrosSolicitud, Solicitud
} from '../models/models';

// Solicitudes de recojo (registro, consulta, asignación y actualización de estado)
@Injectable({ providedIn: 'root' })
export class SolicitudService {
  private readonly http = inject(HttpClient);
  private readonly url = `${environment.apiUrl}/solicitudes`;

  // El backend devuelve solo lo que corresponde al rol del token 
  listar(filtros: FiltrosSolicitud = {}): Observable<Solicitud[]> {
    let params = new HttpParams();
    for (const [clave, valor] of Object.entries(filtros)) {
      if (valor !== undefined && valor !== null && String(valor).trim() !== '') params = params.set(clave, String(valor).trim());
    }
    return this.http.get<Solicitud[]>(this.url, { params });
  }

  obtener(codigo: string): Observable<Solicitud> {
    return this.http.get<Solicitud>(`${this.url}/${encodeURIComponent(codigo)}`);
  }

  crear(datos: CrearSolicitudRequest): Observable<Solicitud> {
    return this.http.post<Solicitud>(this.url, datos);
  }

  asignar(codigo: string, datos: AsignarSolicitudRequest): Observable<Solicitud> {
    return this.http.put<Solicitud>(`${this.url}/${encodeURIComponent(codigo)}/asignar`, datos);
  }

  actualizarEstado(codigo: string, datos: ActualizarEstadoRequest): Observable<Solicitud> {
    return this.http.put<Solicitud>(`${this.url}/${encodeURIComponent(codigo)}/estado`, datos);
  }
}
