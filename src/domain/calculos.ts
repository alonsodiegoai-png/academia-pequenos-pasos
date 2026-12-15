// Todo lo calculado sale de las inscripciones guardadas: no hay contadores persistidos.
import { CATALOGO, grupoPorId } from './catalogo';
import type { EstadoDatos, Inscripcion } from './tipos';

export type EstadoPlazas = 'libre' | 'ultimas' | 'completo';

export function siguienteCodigo(s: EstadoDatos): string {
  const max = s.inscripciones.reduce((m, i) => Math.max(m, Number(i.codigo.slice(2)) || 0), 0);
  return `I-${String(max + 1).padStart(4, '0')}`;
}

export const delGrupo = (s: EstadoDatos, grupoId: string) => s.inscripciones.filter((i) => i.grupoId === grupoId);

export const confirmadas = (s: EstadoDatos, grupoId: string) =>
  delGrupo(s, grupoId).filter((i) => i.estado === 'confirmada').length;

export function plazasLibres(s: EstadoDatos, grupoId: string, c = CATALOGO): number {
  const g = grupoPorId(grupoId, c);
  return g ? Math.max(0, g.plazas - confirmadas(s, grupoId)) : 0;
}

/** Orden de llegada: fecha de creación y, a igualdad, código. */
const porLlegada = (a: Inscripcion, b: Inscripcion) =>
  a.creada.localeCompare(b.creada) || a.codigo.localeCompare(b.codigo);

export const listaEspera = (s: EstadoDatos, grupoId: string) =>
  delGrupo(s, grupoId).filter((i) => i.estado === 'en_espera').sort(porLlegada);

/** Puesto (1, 2…) o null si no está en espera. */
export function puestoEspera(s: EstadoDatos, inscripcionId: string): number | null {
  const i = s.inscripciones.find((x) => x.id === inscripcionId);
  if (!i || i.estado !== 'en_espera') return null;
  return listaEspera(s, i.grupoId).findIndex((x) => x.id === inscripcionId) + 1;
}

export function estadoPlazas(
  s: EstadoDatos, grupoId: string, config: { umbralUltimasPlazas: number } = CATALOGO,
): EstadoPlazas {
  const libres = plazasLibres(s, grupoId);
  if (libres <= 0) return 'completo';
  return libres <= config.umbralUltimasPlazas ? 'ultimas' : 'libre';
}

export interface ResumenGrupo {
  grupoId: string;
  plazas: number;
  /** null = «Sin datos» (el grupo no tiene ninguna inscripción guardada). */
  confirmadas: number | null;
  enEspera: number | null;
  canceladas: number | null;
  total: number | null;
  libres: number;
}

export function resumenGrupo(s: EstadoDatos, grupoId: string, c = CATALOGO): ResumenGrupo {
  const g = grupoPorId(grupoId, c)!;
  const ins = delGrupo(s, grupoId);
  const contar = (e: Inscripcion['estado']) => (ins.length ? ins.filter((i) => i.estado === e).length : null);
  return {
    grupoId, plazas: g.plazas,
    confirmadas: contar('confirmada'), enEspera: contar('en_espera'), canceladas: contar('cancelada'),
    total: ins.length || null,
    libres: plazasLibres(s, grupoId, c),
  };
}

export const resumenes = (s: EstadoDatos, c = CATALOGO) => c.grupos.map((g) => resumenGrupo(s, g.id, c));

export function conciliacion(s: EstadoDatos, c = CATALOGO) {
  const r = resumenes(s, c);
  const suma = (k: 'total' | 'confirmadas' | 'enEspera' | 'canceladas') => r.reduce((n, x) => n + (x[k] ?? 0), 0);
  const sumaGrupos = suma('total');
  const conf = suma('confirmadas'), esp = suma('enEspera'), canc = suma('canceladas');
  return {
    inscripciones: s.inscripciones.length,
    sumaGrupos,
    confirmadas: conf,
    enEspera: esp,
    canceladas: canc,
    cuadra: sumaGrupos === s.inscripciones.length && conf + esp + canc === sumaGrupos,
  };
}
