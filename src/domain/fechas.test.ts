import { describe, expect, it } from 'vitest';
import { fechaLocal, dentroDePlazo } from './fechas';

describe('plazo con fecha local', () => {
  it('usa la fecha local, no UTC', () => {
    // 23:30 hora local del 15 de junio: en UTC+2 sería día 15 igualmente, pero
    // construimos la fecha con componentes locales para no depender de la zona.
    const tarde = new Date(2027, 5, 15, 23, 30);
    expect(fechaLocal(tarde)).toBe('2027-06-15');
    expect(fechaLocal(new Date(2027, 0, 5, 0, 5))).toBe('2027-01-05');
  });

  it('incluye ambos extremos', () => {
    expect(dentroDePlazo(new Date(2026, 8, 1, 0, 0))).toBe(true);
    expect(dentroDePlazo(new Date(2027, 5, 15, 23, 59))).toBe(true);
    expect(dentroDePlazo(new Date(2027, 5, 16, 0, 0))).toBe(false);
    expect(dentroDePlazo(new Date(2026, 7, 31, 23, 59))).toBe(false);
  });
});

import { fechaLarga, momentoPlazo } from './fechas';
describe('textos de plazo', () => {
  it('escribe la fecha larga y distingue antes y después', () => {
    expect(fechaLarga('2027-06-15')).toBe('15 de junio de 2027');
    expect(momentoPlazo(new Date(2026, 7, 31))).toBe('antes');
    expect(momentoPlazo(new Date(2027, 5, 15))).toBe('abierto');
    expect(momentoPlazo(new Date(2027, 5, 16))).toBe('despues');
  });
});
