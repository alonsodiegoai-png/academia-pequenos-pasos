import type { Catalogo, Dia, Grupo, Taller } from './tipos';

// Único archivo de configuración: cambia aquí talleres, grupos, plazas, precios, plazo y umbral.
export const CATALOGO: Catalogo = {
  version: 2,
  plazo: { desde: '2026-09-01', hasta: '2027-06-15' },
  umbralUltimasPlazas: 3,
  talleres: [
    {
      id: 'robotica', nombre: 'Robótica con LEGO', color: 'robotica', edadMin: 8, edadMax: 12, precioMensual: 38,
      descripcion: 'Construyen y programan sus propios robots con piezas LEGO. Aprenden a probar, equivocarse y volver a intentarlo.',
    },
    {
      id: 'ingles', nombre: 'Inglés con juegos', color: 'ingles', edadMin: 6, edadMax: 9, precioMensual: 32,
      descripcion: 'Inglés hablado a base de juegos, canciones y pequeñas misiones en grupo. Sin deberes.',
    },
    {
      id: 'teatro', nombre: 'Teatro y expresión', color: 'teatro', edadMin: 6, edadMax: 12, precioMensual: 30,
      descripcion: 'Voz, cuerpo e improvisación para ganar confianza al hablar delante de otros. Una pequeña función a final de curso.',
    },
    {
      id: 'ajedrez', nombre: 'Ajedrez', color: 'ajedrez', edadMin: 7, edadMax: 12, precioMensual: 28,
      descripcion: 'Del movimiento de las piezas a las primeras partidas con reloj. Concentración y paciencia, jugando.',
    },
  ],
  grupos: [
    { id: 'rob-lx', tallerId: 'robotica', dias: ['lunes', 'miercoles'], inicio: '17:00', fin: '18:00', plazas: 10 },
    { id: 'rob-mj', tallerId: 'robotica', dias: ['martes', 'jueves'], inicio: '17:00', fin: '18:00', plazas: 10 },
    { id: 'ing-lx', tallerId: 'ingles', dias: ['lunes', 'miercoles'], inicio: '16:00', fin: '17:00', plazas: 12 },
    { id: 'ing-mj', tallerId: 'ingles', dias: ['martes', 'jueves'], inicio: '16:00', fin: '17:00', plazas: 12 },
    { id: 'tea-v', tallerId: 'teatro', dias: ['viernes'], inicio: '16:30', fin: '18:00', plazas: 12 },
    { id: 'tea-s', tallerId: 'teatro', dias: ['sabado'], inicio: '10:30', fin: '12:00', plazas: 12 },
    { id: 'aje-x', tallerId: 'ajedrez', dias: ['miercoles'], inicio: '17:30', fin: '18:30', plazas: 8 },
    { id: 'aje-v', tallerId: 'ajedrez', dias: ['viernes'], inicio: '17:30', fin: '18:30', plazas: 8 },
  ],
};

export const DIAS: Dia[] = ['lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'];
export const NOMBRE_DIA: Record<Dia, string> = {
  lunes: 'Lunes', martes: 'Martes', miercoles: 'Miércoles', jueves: 'Jueves', viernes: 'Viernes', sabado: 'Sábado',
};

export const grupoPorId = (id: string, c: Catalogo = CATALOGO): Grupo | undefined => c.grupos.find((g) => g.id === id);
export const tallerPorId = (id: string, c: Catalogo = CATALOGO): Taller | undefined => c.talleres.find((t) => t.id === id);

export function tallerDeGrupo(grupoId: string, c: Catalogo = CATALOGO): Taller {
  const g = grupoPorId(grupoId, c);
  const t = g && tallerPorId(g.tallerId, c);
  if (!t) throw new Error(`Grupo desconocido: ${grupoId}`);
  return t;
}

export const formatoPrecio = (euros: number) => `${euros} €/mes`;

export function etiquetaDias(g: Grupo): string {
  const n = g.dias.map((d) => NOMBRE_DIA[d]);
  return n.length === 1 ? n[0] : `${n.slice(0, -1).join(', ')} y ${n.at(-1)!.toLowerCase()}`;
}

/** «Robótica con LEGO · Lunes y miércoles, 17:00–18:00» */
export function nombreGrupo(grupoId: string, c: Catalogo = CATALOGO): string {
  const g = grupoPorId(grupoId, c);
  if (!g) return 'Grupo desconocido';
  return `${tallerDeGrupo(grupoId, c).nombre} · ${etiquetaDias(g)}, ${g.inicio}–${g.fin}`;
}
