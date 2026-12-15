// Utilidades solo para pruebas: reloj fijo e ids deterministas.
import type { Borrador, Contexto, DatosInscripcion } from './tipos';
import { datosVacios } from './validacion';
import { CATALOGO } from './catalogo';

export function ctxFijo(fecha = new Date(2026, 9, 1, 10, 0)): Contexto & { fijar(d: Date): void } {
  let ahora = fecha;
  let n = 0;
  return {
    ahora: () => ahora,
    nuevoId: () => `id-${String(++n).padStart(4, '0')}`,
    fijar: (d: Date) => { ahora = d; },
  };
}

export function borrador(datos: Partial<DatosInscripcion> = {}, versionCatalogo = CATALOGO.version): Borrador {
  return {
    idTemporal: 'tmp-1',
    versionCatalogo,
    actualizado: '2026-10-01T08:00:00.000Z',
    datos: {
      ...datosVacios(),
      grupoId: 'rob-mj', alumnoNombre: 'Hugo Sanz', edad: '10', tutorNombre: 'Irene Sanz',
      email: 'irene.sanz@example.com', sinDatosSalud: true,
      ...datos,
    },
  };
}

export function congelar<T>(o: T): T {
  if (o && typeof o === 'object') {
    Object.values(o).forEach(congelar);
    Object.freeze(o);
  }
  return o;
}
