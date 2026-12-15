// Persistencia con adaptadores intercambiables (localStorage, memoria y uno que falla a propósito).
// Regla del encargo: nunca se usa removeItem ni clear; solo getItem y setItem.
import { validarEstado, restaurarCopia } from './copia';
import { ejecutar } from './ejecutar';
import { migrarV1, type DatosV1 } from './migracion';
import { crearSemilla } from './semilla';
import type { Comando, Contexto, EstadoDatos, Resultado } from './tipos';

export const CLAVE = 'pequenos-pasos:v2';
export const CLAVE_RESPALDO = 'pequenos-pasos:v2:respaldo';
export const CLAVE_V1 = 'pequenos-pasos:v1';
export const CLAVE_PRUEBA = 'pequenos-pasos:prueba';

export interface Adaptador {
  tipo: 'local' | 'memoria';
  leer(clave: string): string | null;
  /** Lanza si no se puede guardar. */
  escribir(clave: string, valor: string): void;
}

export function adaptadorMemoria(inicial: Record<string, string> = {}): Adaptador {
  const m = new Map(Object.entries(inicial));
  return { tipo: 'memoria', leer: (k) => m.get(k) ?? null, escribir: (k, v) => { m.set(k, v); } };
}

export function adaptadorStorage(storage: Pick<Storage, 'getItem' | 'setItem'>): Adaptador {
  return { tipo: 'local', leer: (k) => storage.getItem(k), escribir: (k, v) => storage.setItem(k, v) };
}

/** Envuelve otro adaptador y falla al escribir mientras `fallar()` sea verdadero. */
export function adaptadorConFallo(base: Adaptador, fallar: () => boolean): Adaptador {
  return {
    tipo: base.tipo,
    leer: (k) => base.leer(k),
    escribir: (k, v) => {
      if (fallar()) throw new Error('Fallo de guardado simulado');
      base.escribir(k, v);
    },
  };
}

/**
 * Comprueba de verdad que el almacenamiento funciona: escribe un valor único en una clave propia y lo vuelve a leer.
 * La clave de prueba se sobrescribe en cada comprobación (nunca se borra).
 */
export function storageDisponible(obtener: () => Storage): Storage | null {
  try {
    const s = obtener();
    const valor = `ok-${Date.now()}-${Math.random()}`;
    s.setItem(CLAVE_PRUEBA, valor);
    return s.getItem(CLAVE_PRUEBA) === valor ? s : null;
  } catch {
    return null;
  }
}

export type OrigenCarga = 'v2' | 'v1' | 'semilla' | 'respaldo';
export interface Carga {
  estado: EstadoDatos;
  origen: OrigenCarga;
  avisos: string[];
}

/** Escribe y devuelve null si ha ido bien, o el mensaje que debe ver la familia. */
function intentarEscribir(a: Adaptador, clave: string, valor: string): string | null {
  try {
    a.escribir(clave, valor);
    return null;
  } catch (e) {
    return e instanceof Error && e.name === 'QuotaExceededError' ? MENSAJE_ALMACEN_LLENO : MENSAJE_FALLO_GUARDADO;
  }
}

/** Devuelve los datos v2 guardados si son válidos; null si no hay o están dañados. */
export function leerGuardado(a: Adaptador): EstadoDatos | null {
  const texto = a.leer(CLAVE);
  if (texto === null) return null;
  try {
    const d = JSON.parse(texto);
    return validarEstado(d).length ? null : (d as EstadoDatos);
  } catch {
    return null;
  }
}

const AVISO_RESPALDO =
  'No hemos podido leer tus datos guardados. Hemos apartado una copia por si se pueden recuperar y te enseñamos los datos de ejemplo. Si haces un cambio, partirás de estos datos.';

export function cargar(a: Adaptador, ctx: Contexto): Carga {
  const texto = a.leer(CLAVE);
  if (texto !== null) {
    const estado = leerGuardado(a);
    if (estado) return { estado, origen: 'v2', avisos: [] };
    // Copia literal del texto dañado; la clave principal no se toca hasta la siguiente acción.
    intentarEscribir(a, CLAVE_RESPALDO, texto);
    return { estado: crearSemilla(), origen: 'respaldo', avisos: [AVISO_RESPALDO] };
  }

  const textoV1 = a.leer(CLAVE_V1);
  if (textoV1 !== null) {
    let r: ReturnType<typeof migrarV1>;
    try {
      r = migrarV1(JSON.parse(textoV1) as DatosV1, ctx);
    } catch {
      r = { ok: false, motivos: ['JSON no válido'] };
    }
    if (r.ok) {
      intentarEscribir(a, CLAVE, JSON.stringify(r.estado));
      return { estado: r.estado, origen: 'v1', avisos: ['Hemos pasado tus inscripciones al formato nuevo. Se conservan los códigos.'] };
    }
    intentarEscribir(a, CLAVE_RESPALDO, textoV1);
    return { estado: crearSemilla(), origen: 'respaldo', avisos: [AVISO_RESPALDO] };
  }

  const semilla = crearSemilla();
  intentarEscribir(a, CLAVE, JSON.stringify(semilla));
  return { estado: semilla, origen: 'semilla', avisos: [] };
}

export interface Aplicacion {
  resultado: Resultado;
  /** Lo que debe mostrar la interfaz: el estado nuevo, o el de partida si hubo rechazo o fallo. */
  estado: EstadoDatos;
}

export const MENSAJE_FALLO_GUARDADO =
  'No hemos podido guardar. No se ha cambiado nada y tus datos siguen aquí: inténtalo otra vez.';
export const MENSAJE_ALMACEN_LLENO =
  'El navegador no tiene espacio para guardar. No se ha cambiado nada: descarga una copia de los datos y libera espacio.';

/** Relee lo guardado, ejecuta y escribe. Si la escritura falla, devuelve el estado de partida. */
export function aplicarComando(a: Adaptador, mostrado: EstadoDatos, comando: Comando, ctx: Contexto): Aplicacion {
  const base = leerGuardado(a) ?? mostrado;
  const resultado = ejecutar(base, comando, ctx);
  if (!resultado.ok) return { resultado, estado: base };
  if (resultado.repetido) return { resultado, estado: resultado.estado };
  const fallo = intentarEscribir(a, CLAVE, JSON.stringify(resultado.estado));
  if (fallo) return { resultado: { ok: false, codigo: 'guardado_fallido', mensaje: fallo }, estado: base };
  return { resultado, estado: resultado.estado };
}

export function restaurar(a: Adaptador, texto: string): { ok: true; estado: EstadoDatos } | { ok: false; motivos: string[] } {
  const r = restaurarCopia(texto);
  if (!r.ok) return r;
  const fallo = intentarEscribir(a, CLAVE, JSON.stringify(r.estado));
  if (fallo) return { ok: false, motivos: [fallo] };
  return r;
}

export function restablecerSemilla(a: Adaptador): { ok: true; estado: EstadoDatos } | { ok: false; motivos: string[] } {
  const s = crearSemilla();
  const fallo = intentarEscribir(a, CLAVE, JSON.stringify(s));
  return fallo ? { ok: false, motivos: [fallo] } : { ok: true, estado: s };
}
