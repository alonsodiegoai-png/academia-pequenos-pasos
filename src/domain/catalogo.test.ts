import { describe, expect, it } from 'vitest';
import { CATALOGO, grupoPorId, tallerDeGrupo, formatoPrecio, etiquetaDias } from './catalogo';

describe('catálogo', () => {
  it('tiene 4 talleres y 8 grupos con las plazas del encargo', () => {
    expect(CATALOGO.version).toBe(2);
    expect(CATALOGO.talleres).toHaveLength(4);
    expect(CATALOGO.grupos).toHaveLength(8);
    const plazas = Object.fromEntries(CATALOGO.grupos.map((g) => [g.id, g.plazas]));
    expect(plazas).toEqual({
      'rob-lx': 10, 'rob-mj': 10, 'ing-lx': 12, 'ing-mj': 12,
      'tea-v': 12, 'tea-s': 12, 'aje-x': 8, 'aje-v': 8,
    });
  });

  it('lee plazo y umbral de la configuración', () => {
    expect(CATALOGO.plazo).toEqual({ desde: '2026-09-01', hasta: '2027-06-15' });
    expect(CATALOGO.umbralUltimasPlazas).toBe(3);
  });

  it('relaciona grupo y taller', () => {
    expect(tallerDeGrupo('rob-lx').nombre).toBe('Robótica con LEGO');
    expect(grupoPorId('nada')).toBeUndefined();
  });

  it('formatea precios y días en español', () => {
    expect(formatoPrecio(38)).toBe('38 €/mes');
    expect(etiquetaDias(grupoPorId('rob-lx')!)).toBe('Lunes y miércoles');
    expect(etiquetaDias(grupoPorId('tea-s')!)).toBe('Sábado');
  });
});
