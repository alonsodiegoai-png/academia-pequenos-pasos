import { describe, expect, it } from 'vitest';
import { migrarV1, type DatosV1, type InscripcionV1 } from './migracion';
import { validarEstado } from './copia';
import { listaEspera, siguienteCodigo } from './calculos';
import { ctxFijo } from './prueba-utiles';

const fila = (n: number, extra: Partial<InscripcionV1> = {}): InscripcionV1 => ({
  id: `v1-${n}`, codigo: `I-${String(n).padStart(4, '0')}`, grupo: 'aje-x', alumno: `Alumno ${n}`, edad: 9,
  tutor: `Tutor ${n}`, email: `t${n}@example.com`, fotos: false, recoge: '', comentario: '', estado: 'confirmada',
  fecha: `2026-09-${String(n).padStart(2, '0')}T10:00:00.000Z`, ...extra,
});

// Ajedrez del miércoles completo (8), dos en «espera» y una cancelada en Teatro.
const v1 = (): DatosV1 => ({
  version: 1,
  inscripciones: [
    ...Array.from({ length: 8 }, (_, k) => fila(k + 1)),
    fila(9, { estado: 'espera', recoge: 'Abuelo Juan' }),
    fila(10, { estado: 'espera' }),
    fila(12, { grupo: 'tea-s', estado: 'cancelada' }),
  ],
});

describe('migración v1 → v2', () => {
  it('conserva ids y códigos, traduce «espera» y añade un evento «migrada» por inscripción', () => {
    const r = migrarV1(v1(), ctxFijo());
    if (!r.ok) throw new Error(r.motivos.join('\n'));
    const s = r.estado;
    expect(s.inscripciones.map((i) => i.id)).toEqual(v1().inscripciones.map((i) => i.id));
    expect(s.inscripciones.map((i) => i.codigo)).toEqual(v1().inscripciones.map((i) => i.codigo));
    expect(s.inscripciones.find((i) => i.id === 'v1-9')).toMatchObject({ estado: 'en_espera', recogeNombre: 'Abuelo Juan' });
    expect(s.inscripciones.find((i) => i.id === 'v1-1')!.recogeNombre).toBeNull();
    expect(s.eventos).toHaveLength(11);
    expect(s.eventos.every((e) => e.tipo === 'migrada')).toBe(true);
    expect(validarEstado(s)).toEqual([]);
  });

  it('mantiene el orden de espera y continúa la numeración', () => {
    const r = migrarV1(v1(), ctxFijo());
    if (!r.ok) throw new Error();
    expect(listaEspera(r.estado, 'aje-x').map((i) => i.codigo)).toEqual(['I-0009', 'I-0010']);
    expect(siguienteCodigo(r.estado)).toBe('I-0013');
  });

  it('rechaza un v1 roto o incoherente, sin migrar nada a medias', () => {
    expect(migrarV1({ version: 1 } as unknown as DatosV1, ctxFijo()).ok).toBe(false);
    const malo = v1();
    malo.inscripciones[0].grupo = 'nada';
    const r = migrarV1(malo, ctxFijo());
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.motivos.join(' ')).toMatch(/grupo/i);
  });
});
