// Migración desde «pequenos-pasos:v1» (formato plano, estado «espera»).
import { CATALOGO } from './catalogo';
import { validarEstado } from './copia';
import type { Contexto, EstadoDatos, Evento, Inscripcion } from './tipos';

export interface InscripcionV1 {
  id: string;
  codigo: string;
  grupo: string;
  alumno: string;
  edad: number;
  tutor: string;
  email: string;
  fotos: boolean;
  /** Vacío si no le recoge otra persona. */
  recoge: string;
  comentario: string;
  estado: 'confirmada' | 'espera' | 'cancelada';
  fecha: string;
}

export interface DatosV1 {
  version: 1;
  inscripciones: InscripcionV1[];
}

const ESTADO: Record<string, Inscripcion['estado']> = { confirmada: 'confirmada', espera: 'en_espera', cancelada: 'cancelada' };

export function migrarV1(v1: DatosV1, ctx: Contexto): { ok: true; estado: EstadoDatos } | { ok: false; motivos: string[] } {
  if (!v1 || v1.version !== 1 || !Array.isArray(v1.inscripciones))
    return { ok: false, motivos: ['Los datos v1 no tienen el formato esperado.'] };
  const fecha = ctx.ahora().toISOString();
  const inscripciones: Inscripcion[] = [];
  const eventos: Evento[] = [];
  for (const x of v1.inscripciones) {
    const estado = ESTADO[x?.estado];
    inscripciones.push({
      id: x.id, codigo: x.codigo, grupoId: x.grupo, estado, revision: 1, creada: x.fecha,
      alumno: { nombre: x.alumno, edad: x.edad }, tutor: { nombre: x.tutor, email: x.email },
      autorizaFotos: Boolean(x.fotos), recogeNombre: x.recoge?.trim() ? x.recoge.trim() : null,
      comentario: x.comentario ?? '',
    });
    eventos.push({ id: `mig-${x.id}`, inscripcionId: x.id, fecha, tipo: 'migrada', desde: 'v1', grupoId: x.grupo, estado });
  }
  const estado: EstadoDatos = { version: 2, versionCatalogo: CATALOGO.version, inscripciones, eventos, comandos: {} };
  const motivos = validarEstado(estado);
  return motivos.length ? { ok: false, motivos } : { ok: true, estado };
}
