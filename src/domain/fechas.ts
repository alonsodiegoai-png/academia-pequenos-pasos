import { CATALOGO } from './catalogo';

const dos = (n: number) => String(n).padStart(2, '0');

/** Fecha local «AAAA-MM-DD» (no UTC). */
export const fechaLocal = (d: Date) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;

/** Ambos extremos incluidos; las cadenas AAAA-MM-DD se comparan en orden. */
export function dentroDePlazo(ahora: Date, plazo = CATALOGO.plazo): boolean {
  const hoy = fechaLocal(ahora);
  return hoy >= plazo.desde && hoy <= plazo.hasta;
}

/** «15/06/2027» */
export function fechaCorta(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

/** «15 de junio de 2027» */
export function fechaLarga(iso: string): string {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  return `${d} de ${MESES[m - 1]} de ${a}`;
}

/** Antes, durante o después del plazo (fecha local). */
export function momentoPlazo(ahora: Date, plazo = CATALOGO.plazo): 'antes' | 'abierto' | 'despues' {
  const hoy = fechaLocal(ahora);
  return hoy < plazo.desde ? 'antes' : hoy > plazo.hasta ? 'despues' : 'abierto';
}
