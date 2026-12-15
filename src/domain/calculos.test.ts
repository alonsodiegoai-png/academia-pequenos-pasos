import { describe, expect, it } from 'vitest';
import { crearSemilla } from './semilla';
import { conciliacion, estadoPlazas, puestoEspera, resumenGrupo, resumenes } from './calculos';
import type { EstadoDatos } from './tipos';

describe('cálculos derivados', () => {
  const s = crearSemilla();

  it('dan el puesto de espera', () => {
    const i9 = s.inscripciones.find((i) => i.codigo === 'I-0009')!;
    expect(puestoEspera(s, i9.id)).toBe(1);
  });

  it('usan el umbral de la configuración', () => {
    const otro = { ...s, inscripciones: s.inscripciones.filter((i) => i.codigo !== 'I-0011') };
    expect(estadoPlazas(otro, 'aje-v')).toBe('libre');
    expect(estadoPlazas(otro, 'aje-v', { umbralUltimasPlazas: 4 })).toBe('ultimas');
  });

  it('resumen por grupo cuadra con lo guardado', () => {
    expect(resumenGrupo(s, 'aje-x')).toEqual({
      grupoId: 'aje-x', plazas: 8, confirmadas: 8, enEspera: 2, canceladas: 0, total: 10, libres: 0,
    });
    expect(resumenGrupo(s, 'ing-mj')).toMatchObject({ confirmadas: 0, canceladas: 1, total: 1, libres: 12 });
  });

  it('un grupo sin datos da null («Sin datos»), nunca 0', () => {
    expect(resumenGrupo(s, 'ing-lx')).toEqual({
      grupoId: 'ing-lx', plazas: 12, confirmadas: null, enEspera: null, canceladas: null, total: null, libres: 12,
    });
  });

  it('la conciliación suma lo mismo por grupos y en total', () => {
    const c = conciliacion(s);
    expect(c).toEqual({ inscripciones: 19, sumaGrupos: 19, confirmadas: 16, enEspera: 2, canceladas: 1, cuadra: true });
    const vacio: EstadoDatos = { ...s, inscripciones: [], eventos: [] };
    expect(conciliacion(vacio).cuadra).toBe(true);
    expect(resumenes(vacio).every((r) => r.total === null)).toBe(true);
  });
});
