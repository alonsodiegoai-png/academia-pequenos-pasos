import { describe, expect, it } from 'vitest';
import { ejecutarCasosGuiados } from './casos';

describe('casos guiados del modo revisor', () => {
  const casos = ejecutarCasosGuiados();

  it('son los siete del encargo, en orden', () => {
    expect(casos.map((c) => c.id)).toEqual([
      'lista_espera', 'cambio_completo', 'doble_confirmacion', 'fallo_guardado', 'ultimo_dia', 'dni_sin_codigo', 'copia_invalida',
    ]);
  });

  it('todos dan el resultado esperado', () => {
    for (const c of casos) expect({ id: c.id, observado: c.observado }).toEqual({ id: c.id, observado: c.esperado });
    expect(casos.every((c) => c.correcto)).toBe(true);
  });

  it('no dependen de ningún dato externo: dos ejecuciones dan lo mismo', () => {
    expect(ejecutarCasosGuiados()).toEqual(casos);
  });
});
