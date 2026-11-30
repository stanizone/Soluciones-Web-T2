export type Rol = 'CIUDADANO' | 'RECOLECTOR' | 'ADMINISTRADOR';
export type EstadoSolicitud = 'PENDIENTE' | 'ASIGNADA' | 'EN_CAMINO' | 'COMPLETADA';
export type Material = 'PAPEL' | 'CARTON' | 'PLASTICO' | 'VIDRIO';

export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  rol: Rol;
  activo: boolean;
  creadoEn?: string;
}

export interface LoginResponse {
  token: string;
  tipo: string;
  expiraEn: string;
  usuario: Usuario;
}

export interface UsuarioResumen {
  id: number;
  nombre: string;
  correo: string;
}

export interface HistorialItem {
  estadoAnterior?: EstadoSolicitud;
  estadoNuevo: EstadoSolicitud;
  usuario: string;
  rol: Rol;
  comentario?: string;
  fecha: string;
}

export interface Solicitud {
  id: number;
  codigo: string;
  material: Material;
  cantidadKg: number;
  direccion: string;
  fechaRecojo: string;
  observaciones?: string;
  estado: EstadoSolicitud;
  fechaProgramada?: string;
  cantidadRecogidaKg?: number;
  observacionesServicio?: string;
  solicitante: UsuarioResumen;
  recolector?: UsuarioResumen;
  historial?: HistorialItem[];
  creadoEn: string;
  actualizadoEn: string;
}

export interface CrearSolicitudRequest {
  material: Material;
  cantidadKg: number;
  direccion: string;
  fechaRecojo: string;
  observaciones?: string | null;
}

export interface AsignarSolicitudRequest {
  recolectorId: number;
  fechaProgramada: string;
}

export interface ActualizarEstadoRequest {
  estado: EstadoSolicitud;
  cantidadRecogidaKg?: number | null;
  observaciones?: string | null;
}

export interface FiltrosSolicitud {
  estado?: EstadoSolicitud | '';
  material?: Material | '';
  fechaDesde?: string;
  fechaHasta?: string;
  buscar?: string;
}

export interface Resumen {
  solicitudesTotales: number;
  pendientes: number;
  asignadas: number;
  enCamino: number;
  completadas: number;
  kgRecogidos: number;
  tasaCumplimiento: number;
  solicitudesPorMaterial: Record<Material, number>;
  kgPorMaterial: Record<Material, number>;
  recolectoresActivos: number;
}

export interface PuntoUbicacion {
  codigo: string;
  direccion: string;
  material: Material;
  estado: EstadoSolicitud;
  recolector?: string;
}

export interface Ubicacion {
  distrito: string;
  totalSolicitudes: number;
  activas: number;
  puntos: PuntoUbicacion[];
}

export interface CrearUsuarioRequest {
  nombre: string;
  correo: string;
  password: string;
  rol: Rol;
}

export interface ActualizarUsuarioRequest {
  nombre: string;
  correo: string;
  rol: Rol;
  activo: boolean;
}

export interface ApiError {
  status: number;
  message: string;
  fields?: Record<string, string>;
}

/* ---------- Catálogos para la interfaz ---------- */

export const ESTADOS: EstadoSolicitud[] = ['PENDIENTE', 'ASIGNADA', 'EN_CAMINO', 'COMPLETADA'];

export const ESTADO_LABEL: Record<EstadoSolicitud, string> = {
  PENDIENTE: 'Pendiente',
  ASIGNADA: 'Asignada',
  EN_CAMINO: 'En camino',
  COMPLETADA: 'Completada'
};

export const SIGUIENTE_ESTADO: Partial<Record<EstadoSolicitud, EstadoSolicitud>> = {
  ASIGNADA: 'EN_CAMINO',
  EN_CAMINO: 'COMPLETADA'
};

export const MATERIALES: Material[] = ['PAPEL', 'CARTON', 'PLASTICO', 'VIDRIO'];

export const MATERIAL_LABEL: Record<Material, string> = {
  PAPEL: 'Papel',
  CARTON: 'Cartón',
  PLASTICO: 'Plástico',
  VIDRIO: 'Vidrio'
};

export const MATERIAL_ICON: Record<Material, string> = {
  PAPEL: 'bi-file-earmark-text',
  CARTON: 'bi-box-seam',
  PLASTICO: 'bi-cup-straw',
  VIDRIO: 'bi-cup'
};

export const ROLES: Rol[] = ['CIUDADANO', 'RECOLECTOR', 'ADMINISTRADOR'];

export const ROL_LABEL: Record<Rol, string> = {
  CIUDADANO: 'Ciudadano',
  RECOLECTOR: 'Recolector',
  ADMINISTRADOR: 'Administrador'
};
