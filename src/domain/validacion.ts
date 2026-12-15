import { CATALOGO, grupoPorId, tallerDeGrupo } from './catalogo';
import type { DatosInscripcion, ErroresDatos } from './tipos';

export const MAX_COMENTARIO = 300;

// DNI: 8 cifras (con puntos o espacios opcionales) y letra. NIE: X/Y/Z, 7 cifras y letra.
// Los límites evitan que un teléfono como 612345678 cuente como DNI.
const DNI = /(?<![\p{L}\p{N}])\d{2}[.\s]?\d{3}[.\s]?\d{3}[\s-]?[a-z](?![\p{L}\p{N}])/iu;
const NIE = /(?<![\p{L}\p{N}])[xyz][\s-]?\d{7}[\s-]?[a-z](?![\p{L}\p{N}])/iu;

export const contieneDocumento = (texto: string) => DNI.test(texto) || NIE.test(texto);

/** Quita cualquier DNI o NIE de un texto y deja el resto intacto. */
export const quitarDocumentos = (texto: string) =>
  texto.replace(new RegExp(DNI.source, 'giu'), '').replace(new RegExp(NIE.source, 'giu'), '');

export const MENSAJE_DOCUMENTO =
  'Quita el DNI o NIE del comentario: no lo necesitamos y aquí no debe guardarse.';
export const MENSAJE_DOCUMENTO_QUITADO =
  'Hemos quitado un DNI o NIE del comentario: no lo necesitamos y aquí no debe guardarse.';

export const normalizarNombre = (s: string) => s.replace(/\s+/g, '').toLowerCase();

export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function datosVacios(): DatosInscripcion {
  return {
    grupoId: '', alumnoNombre: '', edad: '', tutorNombre: '', email: '',
    autorizaFotos: false, recogeOtra: false, recogeNombre: '', comentario: '', sinDatosSalud: false,
  };
}

export function validarEdad(edad: string, grupoId: string, c = CATALOGO): string | null {
  const t = edad.trim();
  if (t === '') return 'Escribe la edad.';
  if (!/^\d+$/.test(t)) return 'Escribe la edad en años, con un número entero (por ejemplo, 9).';
  const g = grupoPorId(grupoId, c);
  if (!g) return null;
  const taller = tallerDeGrupo(grupoId, c);
  const n = Number(t);
  if (n < taller.edadMin || n > taller.edadMax)
    return `${taller.nombre} es de ${taller.edadMin} a ${taller.edadMax} años.`;
  return null;
}

export function validarComentario(texto: string): string | null {
  if (texto.length > MAX_COMENTARIO) return `El comentario admite ${MAX_COMENTARIO} caracteres como máximo.`;
  if (contieneDocumento(texto)) return MENSAJE_DOCUMENTO;
  return null;
}

export function validarDatos(d: DatosInscripcion, c = CATALOGO): ErroresDatos {
  const e: ErroresDatos = {};
  if (!grupoPorId(d.grupoId, c)) e.grupoId = 'Elige un grupo.';
  if (!d.alumnoNombre.trim()) e.alumnoNombre = 'Escribe el nombre del niño o la niña.';
  const edad = validarEdad(d.edad, d.grupoId, c);
  if (edad) e.edad = edad;
  if (!d.tutorNombre.trim()) e.tutorNombre = 'Escribe tu nombre.';
  if (!d.email.trim()) e.email = 'Escribe tu email.';
  else if (!EMAIL.test(d.email.trim())) e.email = 'Revisa el email: debe tener la forma nombre@dominio.es.';
  if (d.recogeOtra && !d.recogeNombre.trim()) e.recogeNombre = 'Escribe el nombre de quien le recogerá.';
  const com = validarComentario(d.comentario);
  if (com) e.comentario = com;
  if (!d.sinDatosSalud) e.sinDatosSalud = 'Marca esta casilla para confirmar que no has incluido datos de salud.';
  return e;
}
