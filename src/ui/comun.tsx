import type { ReactNode } from 'react';
import { CATALOGO, grupoPorId, tallerDeGrupo } from '../domain/catalogo';
import { estadoPlazas, listaEspera, plazasLibres, type EstadoPlazas } from '../domain/calculos';
import type { EstadoDatos } from '../domain/tipos';
import { IconoAlerta } from './Iconos';

/** Texto del estado de plazas de un grupo, con el umbral de la configuración. */
export function textoPlazas(s: EstadoDatos, grupoId: string): string {
  const libres = plazasLibres(s, grupoId);
  const est = estadoPlazas(s, grupoId, CATALOGO);
  if (est === 'completo') {
    const espera = listaEspera(s, grupoId).length;
    return espera ? `Completo · ${espera} en espera` : 'Completo';
  }
  if (est === 'ultimas') return libres === 1 ? 'Última plaza' : `Últimas ${libres} plazas`;
  return `${libres} plazas libres`;
}

/** Nombre del taller subrayado con su fluorescente; el trazo dice el estado de plazas. */
export function Rotulo({ grupoId, tallerId, plazas, children, className = '' }: {
  grupoId?: string; tallerId?: string; plazas?: EstadoPlazas; children: ReactNode; className?: string;
}) {
  const taller = tallerId ?? (grupoId ? tallerDeGrupo(grupoId).id : '');
  return <span data-taller={taller} data-plazas={plazas ?? 'libre'} className={`rotulo ${className}`}>{children}</span>;
}

export function datosGrupo(s: EstadoDatos, grupoId: string) {
  const g = grupoPorId(grupoId)!;
  return { grupo: g, taller: tallerDeGrupo(grupoId), estado: estadoPlazas(s, grupoId), texto: textoPlazas(s, grupoId) };
}

export function ErrorCampo({ id, children }: { id: string; children: ReactNode }) {
  return (
    <p id={id} className="error-campo">
      <IconoAlerta className="mt-0.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}

export function Seccion({ id, titulo, children, entradilla }: { id: string; titulo: string; children: ReactNode; entradilla?: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-titulo`} className="border-t-[3px] border-tinta py-10 sm:py-14">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <h2 id={`${id}-titulo`} className="text-[1.75rem] font-bold leading-tight sm:text-[2rem]">{titulo}</h2>
        {entradilla && <div className="mt-2 max-w-[65ch] text-tinta-suave">{entradilla}</div>}
        <div className="mt-6">{children}</div>
      </div>
    </section>
  );
}
