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
