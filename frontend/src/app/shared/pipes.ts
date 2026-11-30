import { Pipe, PipeTransform } from '@angular/core';
import { ESTADO_LABEL, EstadoSolicitud, MATERIAL_LABEL, Material, ROL_LABEL, Rol } from '../core/models/models';

@Pipe({ name: 'material' })
export class MaterialPipe implements PipeTransform {
  transform(value: Material | string | null | undefined): string {
    return value ? (MATERIAL_LABEL[value as Material] ?? value) : '';
  }
}

@Pipe({ name: 'estado' })
export class EstadoPipe implements PipeTransform {
  transform(value: EstadoSolicitud | string | null | undefined): string {
    return value ? (ESTADO_LABEL[value as EstadoSolicitud] ?? value) : '';
  }
}

@Pipe({ name: 'rol' })
export class RolPipe implements PipeTransform {
  transform(value: Rol | string | null | undefined): string {
    return value ? (ROL_LABEL[value as Rol] ?? value) : '';
  }
}
