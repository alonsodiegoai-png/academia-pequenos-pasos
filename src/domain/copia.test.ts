import { describe, expect, it } from 'vitest';
import { exportarCopia, restaurarCopia, validarEstado } from './copia';
import { crearSemilla } from './semilla';
import type { EstadoDatos } from './tipos';

const semilla = () => crearSemilla();
const motivos = (s: unknown) => validarEstado(s).join('\n');
const conCopia = (cambiar: (s: EstadoDatos) => void) => {
  const s = semilla();
  cambiar(s);
  return s;
};

describe('copia JSON', () => {
  it('exporta y restaura todo', () => {
    const s = semilla();
    const r = restaurarCopia(exportarCopia(s, new Date(2026, 9, 1)));
    expect(r).toEqual({ ok: true, estado: s });
  });

  it('acepta los datos de ejemplo', () => {
    expect(validarEstado(semilla())).toEqual([]);
  });

  it('no restaura texto que no es JSON ni otro formato', () => {
    expect(restaurarCopia('{roto').ok).toBe(false);
    expect(restaurarCopia(JSON.stringify({ hola: 1 })).ok).toBe(false);
    expect(restaurarCopia(JSON.stringify({ app: 'pequenos-pasos', version: 2, datos: { version: 2 } })).ok).toBe(false);
  });

  it.each<[string, (s: EstadoDatos) => void, RegExp]>([
    ['fecha inválida', (s) => { s.inscripciones[0].creada = 'ayer'; }, /fecha/i],
    ['grupo inexistente', (s) => { s.inscripciones[0].grupoId = 'pintura'; }, /grupo/i],
    ['edad decimal', (s) => { s.inscripciones[0].alumno.edad = 8.5; }, /edad/i],
    ['edad fuera de rango', (s) => { s.inscripciones[0].alumno.edad = 3; }, /edad/i],
    ['código repetido', (s) => { s.inscripciones[1].codigo = 'I-0001'; }, /código.*repetido/i],
    ['código mal formado', (s) => { s.inscripciones[1].codigo = 'X-1'; }, /código/i],
    ['id de evento repetido', (s) => { s.eventos[1].id = s.eventos[0].id; }, /evento.*repetido/i],
    ['más plazas ocupadas que plazas', (s) => { s.inscripciones[8].estado = 'confirmada'; }, /plazas/i],
    ['espera con plazas libres', (s) => { s.inscripciones[0].estado = 'cancelada'; }, /espera/i],
    ['evento huérfano', (s) => { s.eventos[0].inscripcionId = 'nadie'; }, /huérfano/i],
    ['ajuste a un registro inexistente', (s) => {
      s.eventos.push({ id: 'ev-x', inscripcionId: 'ins-0016', fecha: '2026-10-01T10:00:00.000Z', tipo: 'ajuste', campo: 'alumno', anterior: 'Lucia Pérez', nuevo: 'Lucía Pérez', corrige: 'no-existe' });
    }, /ajuste/i],
    ['estado desconocido', (s) => { (s.inscripciones[0] as { estado: string }).estado = 'pausada'; }, /estado/i],
  ])('rechaza %s', (_n, cambiar, patron) => {
    const s = conCopia(cambiar);
    expect(motivos(s)).toMatch(patron);
    const r = restaurarCopia(exportarCopia(s, new Date()));
    expect(r.ok).toBe(false);
  });
});
