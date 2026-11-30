import { AbstractControl, FormGroup, ValidationErrors, ValidatorFn } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { ApiError } from '../models/models';
import { hoyIso } from './fechas';

// Misma política de contraseña que el backend
export const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,72}$/;

// La fecha no puede ser anterior a hoy en los formularios
export const fechaNoPasada: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const valor = control.value as string | null;
  return valor && valor < hoyIso() ? { fechaPasada: true } : null;
};

// Valida que el campo de validar contraseña coincida.
export function coinciden(campo: string, confirmacion: string): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const a = group.get(campo)?.value;
    const b = group.get(confirmacion)?.value;
    return a && b && a !== b ? { noCoinciden: true } : null;
  };
}

// Mensaje para cualquier error HTTP. 
export function mensajeError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'No se pudo conectar con el servidor. Verifica que el backend esté en ejecución.';
    const body = error.error as ApiError | null;
    if (body?.message) return body.message;
    return `Error ${error.status} al procesar la solicitud.`;
  }
  return 'Ocurrió un error inesperado.';
}

// Copia los errores por campo que devuelve la API (HTTP 400) a los controles del formulario
export function aplicarErroresServidor(form: FormGroup, error: unknown, alias: Record<string, string> = {}): void {
  if (!(error instanceof HttpErrorResponse)) return;
  const fields = (error.error as ApiError | null)?.fields ?? {};
  for (const [campo, mensaje] of Object.entries(fields)) {
    const control = form.get(alias[campo] ?? campo);
    if (control) {
      control.setErrors({ ...(control.errors ?? {}), servidor: mensaje });
      control.markAsTouched();
    }
  }
}

/** Primer mensaje de error de un control, en español. */
export function mensajeCampo(control: AbstractControl | null, etiqueta = 'Este campo'): string | null {
  if (!control || !control.errors || !(control.touched || control.dirty)) return null;
  const e = control.errors;
  if (e['servidor']) return e['servidor'];
  if (e['required']) return `${etiqueta} es obligatorio.`;
  if (e['email']) return 'Ingresa un correo válido.';
  if (e['min']) return `Debe ser mayor o igual a ${e['min'].min}.`;
  if (e['max']) return `Debe ser menor o igual a ${e['max'].max}.`;
  if (e['minlength']) return `Escribe al menos ${e['minlength'].requiredLength} caracteres.`;
  if (e['maxlength']) return `Máximo ${e['maxlength'].requiredLength} caracteres.`;
  if (e['pattern']) return 'Mínimo 8 caracteres, con letras y números.';
  if (e['fechaPasada']) return 'La fecha no puede ser anterior a hoy.';
  if (e['positivo']) return 'La cantidad debe ser mayor que cero.';
  return 'Valor inválido.';
}

export function tocarTodo(form: FormGroup): void {
  form.markAllAsTouched();
}
