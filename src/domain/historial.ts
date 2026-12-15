// El historial solo se añade: las correcciones son eventos «ajuste» enlazados.
import type { EstadoDatos, Evento } from './tipos';

export const historial = (s: EstadoDatos, inscripcionId: string): Evento[] =>
  s.eventos.filter((e) => e.inscripcionId === inscripcionId);

export function nombresVigentes(s: EstadoDatos, inscripcionId: string) {
  const i = s.inscripciones.find((x) => x.id === inscripcionId);
  if (!i) throw new Error(`Inscripción desconocida: ${inscripcionId}`);
  const n = { alumno: i.alumno.nombre, tutor: i.tutor.nombre };
  for (const e of historial(s, inscripcionId)) if (e.tipo === 'ajuste') n[e.campo] = e.nuevo;
  return n;
}

/** El registro que corrige un nuevo ajuste: el último ajuste de ese campo o, si no hay, el evento de origen. */
export function registroACorregir(s: EstadoDatos, inscripcionId: string, campo: 'alumno' | 'tutor'): string | null {
  const h = historial(s, inscripcionId);
  const ajuste = [...h].reverse().find((e) => e.tipo === 'ajuste' && e.campo === campo);
  const origen = h.find((e) => e.tipo === 'creada' || e.tipo === 'migrada');
  return (ajuste ?? origen)?.id ?? null;
}
