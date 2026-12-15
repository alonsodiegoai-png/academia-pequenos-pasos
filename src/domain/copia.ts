// Copia JSON: se restaura entera o no se restaura. validarEstado también se usa al cargar.
import { CATALOGO, grupoPorId, nombreGrupo, tallerDeGrupo } from './catalogo';
import { confirmadas, listaEspera, plazasLibres } from './calculos';
import type { Catalogo, EstadoDatos } from './tipos';

const ESTADOS = ['confirmada', 'en_espera', 'cancelada'];
const TIPOS = ['creada', 'migrada', 'cambio_grupo', 'cancelada', 'promovida', 'ajuste'];
const CODIGO = /^I-\d{4}$/;

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const esTexto = (v: unknown): v is string => typeof v === 'string';
const fechaValida = (v: unknown) => esTexto(v) && /^\d{4}-\d{2}-\d{2}T/.test(v) && !Number.isNaN(Date.parse(v));

/** Lista de motivos (en español) por los que unos datos no son válidos. Vacía = válidos. */
export function validarEstado(d: unknown, c: Catalogo = CATALOGO): string[] {
  const m: string[] = [];
  if (!esObjeto(d)) return ['La copia no tiene el formato esperado.'];
  if (d.version !== 2) m.push('La versión de los datos no es la 2.');
  if (typeof d.versionCatalogo !== 'number') m.push('Falta la versión del catálogo.');
  if (!Array.isArray(d.inscripciones)) m.push('Falta la lista de inscripciones.');
  if (!Array.isArray(d.eventos)) m.push('Falta el historial de eventos.');
  if (!esObjeto(d.comandos)) m.push('Falta el registro de operaciones.');
  if (m.length) return m;

  const ins = d.inscripciones as unknown[];
  const evs = d.eventos as unknown[];
  const ids = new Set<string>();
  const codigos = new Set<string>();

  ins.forEach((x, k) => {
    const n = `Inscripción ${k + 1}`;
    if (!esObjeto(x) || !esObjeto(x.alumno) || !esObjeto(x.tutor)) { m.push(`${n}: estructura incompleta.`); return; }
    const etiqueta = esTexto(x.codigo) ? x.codigo : n;
    if (!esTexto(x.id) || !x.id) m.push(`${etiqueta}: falta el id.`);
    else if (ids.has(x.id)) m.push(`${etiqueta}: id repetido (${x.id}).`);
    else ids.add(x.id);
    if (!esTexto(x.codigo) || !CODIGO.test(x.codigo)) m.push(`${n}: código mal formado (${String(x.codigo)}).`);
    else if (codigos.has(x.codigo)) m.push(`${x.codigo}: código repetido.`);
    else codigos.add(x.codigo);
    if (!ESTADOS.includes(x.estado as string)) m.push(`${etiqueta}: estado desconocido (${String(x.estado)}).`);
    if (!Number.isInteger(x.revision) || (x.revision as number) < 1) m.push(`${etiqueta}: revisión no válida.`);
    if (!fechaValida(x.creada)) m.push(`${etiqueta}: fecha de creación no válida.`);
    if (!esTexto(x.alumno.nombre) || !x.alumno.nombre.trim()) m.push(`${etiqueta}: falta el nombre del alumno.`);
    if (!esTexto(x.tutor.nombre) || !esTexto(x.tutor.email)) m.push(`${etiqueta}: faltan los datos del tutor.`);
    if (typeof x.autorizaFotos !== 'boolean' || !esTexto(x.comentario) || !(x.recogeNombre === null || esTexto(x.recogeNombre)))
      m.push(`${etiqueta}: campos con tipo incorrecto.`);
    const edad = x.alumno.edad;
    if (!esTexto(x.grupoId) || !grupoPorId(x.grupoId, c)) m.push(`${etiqueta}: grupo inexistente (${String(x.grupoId)}).`);
    else if (!Number.isInteger(edad)) m.push(`${etiqueta}: la edad debe ser un número entero.`);
    else {
      const t = tallerDeGrupo(x.grupoId, c);
      if ((edad as number) < t.edadMin || (edad as number) > t.edadMax) m.push(`${etiqueta}: edad ${edad} fuera del rango de ${t.nombre}.`);
    }
  });

  const idsEvento = new Set<string>();
  const origen = new Set<string>();
  evs.forEach((e, k) => {
    if (!esObjeto(e) || !esTexto(e.id)) { m.push(`Evento ${k + 1}: estructura incompleta.`); return; }
    if (idsEvento.has(e.id)) m.push(`Evento ${e.id}: id de evento repetido.`);
    idsEvento.add(e.id);
    if (!TIPOS.includes(e.tipo as string)) m.push(`Evento ${e.id}: tipo desconocido.`);
    if (!fechaValida(e.fecha)) m.push(`Evento ${e.id}: fecha no válida.`);
    if (!esTexto(e.inscripcionId) || !ids.has(e.inscripcionId)) m.push(`Evento ${e.id}: huérfano (la inscripción a la que apunta no existe).`);
    if (e.tipo === 'creada' || e.tipo === 'migrada') origen.add(e.inscripcionId as string);
  });
  evs.forEach((e) => {
    if (esObjeto(e) && e.tipo === 'ajuste' && (!esTexto(e.corrige) || !idsEvento.has(e.corrige)))
      m.push(`Evento ${String(e.id)}: el ajuste apunta a un registro inexistente.`);
  });
  const codigoDe = new Map(ins.filter(esObjeto).map((x) => [x.id, x.codigo] as const));
  ids.forEach((id) => { if (!origen.has(id)) m.push(`${String(codigoDe.get(id) ?? id)}: no tiene evento de alta en el historial.`); });

  if (m.length) return m;
  // Coherencia de plazas: solo con la estructura ya validada.
  const s = d as unknown as EstadoDatos;
  for (const g of c.grupos) {
    const conf = confirmadas(s, g.id);
    if (conf > g.plazas) m.push(`${nombreGrupo(g.id, c)}: ${conf} inscripciones con plaza y solo hay ${g.plazas} plazas.`);
    else if (listaEspera(s, g.id).length && plazasLibres(s, g.id, c) > 0)
      m.push(`${nombreGrupo(g.id, c)}: hay familias en espera con plazas libres.`);
  }
  return m;
}

export function exportarCopia(s: EstadoDatos, ahora: Date): string {
  return JSON.stringify({ app: 'pequenos-pasos', version: 2, exportada: ahora.toISOString(), datos: s }, null, 2);
}

export type ResultadoRestaurar = { ok: true; estado: EstadoDatos } | { ok: false; motivos: string[] };

export function restaurarCopia(texto: string, c: Catalogo = CATALOGO): ResultadoRestaurar {
  let obj: unknown;
  try {
    obj = JSON.parse(texto);
  } catch {
    return { ok: false, motivos: ['El texto no es un JSON válido.'] };
  }
  if (!esObjeto(obj) || obj.app !== 'pequenos-pasos' || obj.version !== 2)
    return { ok: false, motivos: ['No es una copia de Pequeños Pasos (versión 2).'] };
  const motivos = validarEstado(obj.datos, c);
  return motivos.length ? { ok: false, motivos } : { ok: true, estado: obj.datos as EstadoDatos };
}
