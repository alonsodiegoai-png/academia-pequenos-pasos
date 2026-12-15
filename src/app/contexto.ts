import type { Contexto } from '../domain/tipos';

/** Id único; crypto.randomUUID solo existe en contextos seguros, así que hay plan B. */
export function nuevoId(): string {
  try {
    if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  } catch { /* sigue con el plan B */ }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Reloj real o, en el modo revisor, una fecha simulada «AAAA-MM-DD» a mediodía local. */
export function crearContexto(fechaSimulada: string | null): Contexto {
  return {
    ahora: () => {
      if (!fechaSimulada) return new Date();
      const [a, m, d] = fechaSimulada.split('-').map(Number);
      return new Date(a, m - 1, d, 12, 0);
    },
    nuevoId,
  };
}
