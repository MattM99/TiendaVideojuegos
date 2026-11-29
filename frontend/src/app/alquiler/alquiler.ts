import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpResponse } from '@angular/common/http';
import { AlquilerModel, ValidarDisponibilidadResponse } from './alquiler.model';
import {
  AlquilerUpdateRequest,
  CrearAlquilerRequest,
  DetalleAlquilerCorreccionRequest,
} from './alquiler-request.model';
import { CerrarAlquilerRequest } from '../models/cerrar-alquiler-request.model';
import { Observable } from 'rxjs/internal/Observable';
import { environment } from '../../environments/environment';

export interface PageResponse<T> {
  content: T[];
  totalPages: number;
  totalElements: number;
  number: number;
  size: number;
}

@Injectable({
  providedIn: 'root',
})
export class Alquiler {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/api/alquileres`;

  alquileres = signal<AlquilerModel[]>([]);
  cargando = signal(false);

  page = signal(0);
  size = signal(5);

  totalPages = signal(0);
  totalElements = signal(0);

  cargarAlquileres(page: number = 0, size: number = 5, busqueda: string = '', tipoBusqueda: string = 'persona') {
    this.cargando.set(true);

    let url = `${this.apiUrl}/listaractivos?pagina=${page}&tamano=${size}&ordenarPor=fechaInicio&direccion=desc`;

    if (busqueda && busqueda.trim() !== '') {
      url += `&tipo=${tipoBusqueda}&valor=${busqueda}`;
    }

     return this.http.get<PageResponse<AlquilerModel>>(url);
  }

  getAll(
    page: number,
    size: number,
    sortBy: string,
    direction: string,
    incluirInactivos = false,
    estado?: 'EN_CURSO' | 'FINALIZADO',
    persona = ''
  ) {
    const endpoint = incluirInactivos
      ? 'administracion/obtenertodos'
      : 'listaractivos';

    return this.http.get<PageResponse<AlquilerModel>>(
      `${this.apiUrl}/${endpoint}`,
      {
        params: {
          pagina: page,
          tamano: size,
          ordenarPor: sortBy,
          direccion: direction,
          ...(estado ? { estado } : {}),
          ...(!incluirInactivos && persona.trim() ? { persona: persona.trim() } : {})
        }
      }
    );
  }

  obtenerAlquiler(id: string | number) {
    return this.http.get<AlquilerModel>(`${this.apiUrl}/${id}`);
  }

  crearAlquiler(request: CrearAlquilerRequest) {
    return this.http.post<AlquilerModel>(this.apiUrl, request);
  }

  validarDisponibilidad(request: CrearAlquilerRequest): Observable<ValidarDisponibilidadResponse> {
    return this.http.post<ValidarDisponibilidadResponse>(`${this.apiUrl}/validar`, request);
  }

  actualizarAlquiler(
    id: string | number,
    request: AlquilerUpdateRequest
  ): Observable<AlquilerModel> {
    return this.http.patch<AlquilerModel>(`${this.apiUrl}/${id}`, request);
  }

  corregirDetalle(
    alquilerId: number,
    detalleId: number,
    request: DetalleAlquilerCorreccionRequest
  ): Observable<HttpResponse<AlquilerModel>> {
    return this.http.patch<AlquilerModel>(
      `${this.apiUrl}/${alquilerId}/detalles/${detalleId}`,
      request,
      { observe: 'response' }
    );
  }

  eliminarAlquiler(id: string | number) {
    return this.http.delete<void>(`${this.apiUrl}/${id}`);
  }

  cerrarAlquiler(
    alquilerId: number,
    request: CerrarAlquilerRequest
  ): Observable<AlquilerModel> {
    return this.http.post<AlquilerModel>(
      `${this.apiUrl}/${alquilerId}/finalizar`,
      request
    );
  }
}

