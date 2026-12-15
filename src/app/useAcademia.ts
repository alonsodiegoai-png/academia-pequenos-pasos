import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CLAVE, adaptadorConFallo, adaptadorMemoria, adaptadorStorage, aplicarComando, cargar, leerGuardado,
  restablecerSemilla, restaurar, storageDisponible, type Adaptador,
} from '../domain/almacen';
import type { Comando, EstadoDatos } from '../domain/tipos';
import { crearContexto } from './contexto';

export type TipoAviso = 'sin_almacenamiento' | 'respaldo' | 'migracion' | 'otra_pestana';
export interface Aviso { id: TipoAviso; texto: string }

function iniciar() {
  const storage = storageDisponible(() => window.localStorage);
  const base: Adaptador = storage ? adaptadorStorage(storage) : adaptadorMemoria();
  return { base, sinAlmacenamiento: !storage };
}

export function useAcademia() {
  const [{ base, sinAlmacenamiento }] = useState(iniciar);
  const falloRef = useRef(false);
  const [falloSimulado, setFalloSimuladoEstado] = useState(false);
  const [fechaSimulada, setFechaSimulada] = useState<string | null>(null);
  const adaptador = useMemo(() => adaptadorConFallo(base, () => falloRef.current), [base]);
  const ctx = useMemo(() => crearContexto(fechaSimulada), [fechaSimulada]);

  const [inicial] = useState(() => cargar(base, crearContexto(null)));
  const [estado, setEstado] = useState<EstadoDatos>(inicial.estado);
  const [avisos, setAvisos] = useState<Aviso[]>(() => {
    const a: Aviso[] = [];
    if (sinAlmacenamiento)
      a.push({ id: 'sin_almacenamiento', texto: 'Este navegador no deja guardar datos aquí. Puedes usar la web con normalidad, pero los cambios se perderán al cerrar la página.' });
    if (inicial.origen === 'respaldo') a.push({ id: 'respaldo', texto: inicial.avisos[0] });
    if (inicial.origen === 'v1') a.push({ id: 'migracion', texto: inicial.avisos[0] });
    return a;
  });

  const cerrarAviso = useCallback((id: TipoAviso) => setAvisos((a) => a.filter((x) => x.id !== id)), []);

  // Otra pestaña ha guardado: recargamos lo guardado (si es válido) y lo decimos.
  useEffect(() => {
    if (sinAlmacenamiento) return;
    const alCambiar = (e: StorageEvent) => {
      if (e.key !== CLAVE) return;
      const nuevo = leerGuardado(base);
      if (!nuevo) return;
      setEstado(nuevo);
      setAvisos((a) => [...a.filter((x) => x.id !== 'otra_pestana'), { id: 'otra_pestana', texto: 'Los datos se han actualizado desde otra pestaña.' }]);
    };
    window.addEventListener('storage', alCambiar);
    return () => window.removeEventListener('storage', alCambiar);
  }, [base, sinAlmacenamiento]);

  const ejecutarComando = useCallback((comando: Comando) => {
    const r = aplicarComando(adaptador, estado, comando, ctx);
    setEstado(r.estado);
    if (r.resultado.ok) setAvisos((a) => a.filter((x) => x.id !== 'respaldo'));
    return r.resultado;
  }, [adaptador, estado, ctx]);

  const restaurarCopia = useCallback((texto: string) => {
    const r = restaurar(adaptador, texto);
    if (r.ok) setEstado(r.estado);
    return r;
  }, [adaptador]);

  const restablecer = useCallback(() => {
    const r = restablecerSemilla(adaptador);
    if (r.ok) setEstado(r.estado);
    return r;
  }, [adaptador]);

  const setFalloSimulado = useCallback((v: boolean) => { falloRef.current = v; setFalloSimuladoEstado(v); }, []);

  return {
    estado, ctx, avisos, cerrarAviso, sinAlmacenamiento,
    ejecutarComando, restaurarCopia, restablecer,
    falloSimulado, setFalloSimulado, fechaSimulada, setFechaSimulada,
  };
}

export type Academia = ReturnType<typeof useAcademia>;
