import { describe, expect, it } from 'vitest';
import {
  CLAVE, CLAVE_RESPALDO, CLAVE_V1, adaptadorConFallo, adaptadorMemoria, adaptadorStorage, aplicarComando,
  cargar, restablecerSemilla, restaurar, storageDisponible,
} from './almacen';
import { crearSemilla } from './semilla';
import { exportarCopia } from './copia';
import { borrador, ctxFijo } from './prueba-utiles';
import type { DatosV1 } from './migracion';

/** Storage falso que falla si alguien intenta borrar. */
function storageFalso() {
  const m = new Map<string, string>();
  return {
    m,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => { m.set(k, String(v)); },
    removeItem: () => { throw new Error('removeItem prohibido'); },
    clear: () => { throw new Error('clear prohibido'); },
  };
}

describe('carga', () => {
  it('la primera vez guarda y muestra los datos de ejemplo', () => {
    const a = adaptadorMemoria();
    const c = cargar(a, ctxFijo());
    expect(c.origen).toBe('semilla');
    expect(c.estado).toEqual(crearSemilla());
    expect(JSON.parse(a.leer(CLAVE)!)).toEqual(crearSemilla());
  });

  it('lee unos datos v2 válidos', () => {
    const a = adaptadorMemoria({ [CLAVE]: JSON.stringify(crearSemilla()) });
    expect(cargar(a, ctxFijo()).origen).toBe('v2');
  });

  it.each([['texto roto', '{"version":2,'], ['incoherente', JSON.stringify({ ...crearSemilla(), eventos: [] })]])(
    'con datos corruptos (%s) copia el texto tal cual al respaldo y no toca la clave principal', (_n, texto) => {
      const a = adaptadorMemoria({ [CLAVE]: texto });
      const c = cargar(a, ctxFijo());
      expect(c.origen).toBe('respaldo');
      expect(c.avisos.join(' ')).toMatch(/apartado una copia/);
      expect(c.estado).toEqual(crearSemilla());
      expect(a.leer(CLAVE_RESPALDO)).toBe(texto);
      expect(a.leer(CLAVE)).toBe(texto);
    });

  it('migra desde v1 sin tocar la clave v1', () => {
    const v1: DatosV1 = { version: 1, inscripciones: [{ id: 'x1', codigo: 'I-0004', grupo: 'tea-v', alumno: 'Iria Rey', edad: 7, tutor: 'Ana Rey', email: 'ana.rey@example.com', fotos: true, recoge: '', comentario: '', estado: 'confirmada', fecha: '2026-09-05T10:00:00.000Z' }] };
    const texto = JSON.stringify(v1);
    const a = adaptadorMemoria({ [CLAVE_V1]: texto });
    const c = cargar(a, ctxFijo());
    expect(c.origen).toBe('v1');
    expect(c.estado.eventos[0].tipo).toBe('migrada');
    expect(JSON.parse(a.leer(CLAVE)!).inscripciones[0].codigo).toBe('I-0004');
    expect(a.leer(CLAVE_V1)).toBe(texto);
  });
});

describe('aplicar comandos', () => {
  it('relee lo guardado antes de aplicar: dos pestañas no se pisan', () => {
    const a = adaptadorMemoria();
    const ctx = ctxFijo();
    const pestanaA = cargar(a, ctx).estado;
    const pestanaB = cargar(a, ctx).estado;
    const r1 = aplicarComando(a, pestanaA, { tipo: 'confirmar', id: 'a', borrador: borrador() }, ctx);
    const r2 = aplicarComando(a, pestanaB, { tipo: 'confirmar', id: 'b', borrador: borrador({ alumnoNombre: 'Otra Persona' }) }, ctx);
    expect(r1.resultado.ok && r1.resultado.efecto.codigo).toBe('I-0020');
    expect(r2.resultado.ok && r2.resultado.efecto.codigo).toBe('I-0021');
    expect(JSON.parse(a.leer(CLAVE)!).inscripciones).toHaveLength(21);
  });

  it('si el guardado falla devuelve el estado de partida y no guarda nada; reintentar funciona una sola vez', () => {
    const base = adaptadorMemoria();
    let fallar = true;
    const a = adaptadorConFallo(base, () => fallar);
    const ctx = ctxFijo();
    const inicial = cargar(base, ctx).estado;
    const guardado = base.leer(CLAVE);
    const cmd = { tipo: 'confirmar' as const, id: 'r', borrador: borrador() };
    const r = aplicarComando(a, inicial, cmd, ctx);
    expect(r.resultado.ok).toBe(false);
    expect(!r.resultado.ok && r.resultado.codigo).toBe('guardado_fallido');
    expect(r.estado).toEqual(inicial);
    expect(base.leer(CLAVE)).toBe(guardado);
    fallar = false;
    const r2 = aplicarComando(a, inicial, cmd, ctx);
    const r3 = aplicarComando(a, r2.estado, cmd, ctx);
    expect(r2.resultado.ok && r2.resultado.efecto.codigo).toBe('I-0020');
    expect(r3.resultado.ok && r3.resultado.repetido).toBe(true);
    expect(JSON.parse(base.leer(CLAVE)!).inscripciones).toHaveLength(20);
  });

  it('con datos corruptos guardados, la siguiente acción parte de lo mostrado y ya escribe la clave principal', () => {
    const a = adaptadorMemoria({ [CLAVE]: 'basura' });
    const ctx = ctxFijo();
    const c = cargar(a, ctx);
    const r = aplicarComando(a, c.estado, { tipo: 'confirmar', id: 'a', borrador: borrador() }, ctx);
    expect(r.resultado.ok).toBe(true);
    expect(JSON.parse(a.leer(CLAVE)!).inscripciones).toHaveLength(20);
    expect(a.leer(CLAVE_RESPALDO)).toBe('basura');
  });
});

describe('copias y restablecer', () => {
  it('restaura una copia válida y no escribe nada con una inválida', () => {
    const a = adaptadorMemoria();
    const ctx = ctxFijo();
    cargar(a, ctx);
    const antes = a.leer(CLAVE);
    const mala = restaurar(a, '{"app":"pequenos-pasos","version":2,"datos":{}}');
    expect(mala.ok).toBe(false);
    expect(a.leer(CLAVE)).toBe(antes);
    const s = { ...crearSemilla(), inscripciones: crearSemilla().inscripciones.slice(0, 15), eventos: crearSemilla().eventos.slice(0, 15) };
    expect(restaurar(a, exportarCopia(s, new Date())).ok).toBe(true);
    expect(JSON.parse(a.leer(CLAVE)!).inscripciones).toHaveLength(15);
  });

  it('una copia válida que no se puede guardar no cambia nada', () => {
    const base = adaptadorMemoria();
    cargar(base, ctxFijo());
    const antes = base.leer(CLAVE);
    const r = restaurar(adaptadorConFallo(base, () => true), exportarCopia(crearSemilla(), new Date()));
    expect(r.ok).toBe(false);
    expect(base.leer(CLAVE)).toBe(antes);
  });

  it('restablecer vuelve a los datos de ejemplo', () => {
    const a = adaptadorMemoria({ [CLAVE]: JSON.stringify({ ...crearSemilla(), inscripciones: [] }) });
    expect(restablecerSemilla(a).ok).toBe(true);
    expect(JSON.parse(a.leer(CLAVE)!)).toEqual(crearSemilla());
  });
});

describe('detección de almacenamiento', () => {
  it('lee de verdad: acepta un storage que funciona', () => {
    const s = storageFalso();
    expect(storageDisponible(() => s as unknown as Storage)).toBe(s);
  });
  it('rechaza un storage que lanza al acceder o que no devuelve lo escrito', () => {
    expect(storageDisponible(() => { throw new DOMException('denegado', 'SecurityError'); })).toBeNull();
    const mudo = { getItem: () => null, setItem: () => {} };
    expect(storageDisponible(() => mudo as unknown as Storage)).toBeNull();
    const lleno = { getItem: () => null, setItem: () => { throw new DOMException('lleno', 'QuotaExceededError'); } };
    expect(storageDisponible(() => lleno as unknown as Storage)).toBeNull();
  });
  it('el adaptador de localStorage nunca usa removeItem ni clear', () => {
    const s = storageFalso();
    const a = adaptadorStorage(s as unknown as Storage);
    const ctx = ctxFijo();
    const c = cargar(a, ctx);
    aplicarComando(a, c.estado, { tipo: 'confirmar', id: 'a', borrador: borrador() }, ctx);
    restablecerSemilla(a);
    expect(s.m.get(CLAVE)).toBeTruthy();
  });
});

import { MENSAJE_ALMACEN_LLENO } from './almacen';
describe('almacenamiento lleno', () => {
  it('explica que falta espacio y no cambia nada', () => {
    const base = adaptadorMemoria();
    const estado = crearSemilla();
    base.escribir(CLAVE, JSON.stringify(estado));
    const lleno = { ...base, escribir: () => { throw new DOMException('lleno', 'QuotaExceededError'); } };
    const r = aplicarComando(lleno, estado, { tipo: 'confirmar', id: 'q1', borrador: borrador({ grupoId: 'rob-mj' }) }, ctxFijo());
    expect(r.resultado.ok).toBe(false);
    if (!r.resultado.ok) expect(r.resultado.mensaje).toBe(MENSAJE_ALMACEN_LLENO);
    expect(base.leer(CLAVE)).toBe(JSON.stringify(estado));
  });
});
