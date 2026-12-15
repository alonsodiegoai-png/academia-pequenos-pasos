// ejecutar(estado, comando, ctx): nunca modifica el estado de entrada.
// Devuelve un estado nuevo completo con su efecto, o un rechazo con código y mensaje.
import { CATALOGO, grupoPorId, tallerDeGrupo } from './catalogo';
import { listaEspera, plazasLibres, puestoEspera, siguienteCodigo } from './calculos';
import { dentroDePlazo, fechaCorta } from './fechas';
import { nombresVigentes, registroACorregir } from './historial';
import { MENSAJE_DOCUMENTO, contieneDocumento, normalizarNombre, validarDatos } from './validacion';
import type {
  Catalogo, CodigoRechazo, Comando, Contexto, EfectoComando, ErroresDatos, EstadoDatos, Evento, Inscripcion, Resultado,
} from './tipos';

type Rechazo = Extract<Resultado, { ok: false }>;
type Aplicado = { estado: EstadoDatos; efecto: EfectoComando };

const rechazo = (codigo: CodigoRechazo, mensaje: string, extra: Partial<Rechazo> = {}): Rechazo =>
  ({ ok: false, codigo, mensaje, ...extra });

/** JSON con claves ordenadas: la misma información da siempre la misma huella. */
export function huella(valor: unknown): string {
  return JSON.stringify(valor, (_k, v) =>
    v && typeof v === 'object' && !Array.isArray(v)
      ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, (v as Record<string, unknown>)[k]]))
      : v);
}

export function ejecutar(estado: EstadoDatos, comando: Comando, ctx: Contexto, c: Catalogo = CATALOGO): Resultado {
  const { id, ...datos } = comando;
  const h = huella(datos);
  const previo = estado.comandos[id];
  if (previo) {
    if (previo.huella === h) return { ok: true, estado, efecto: previo.efecto, repetido: true };
    return rechazo('id_reutilizado', 'Esta operación ya se usó con otros datos. Vuelve a empezar para enviarla de nuevo.');
  }
  const r = aplicar(estado, comando, ctx, c);
  if ('ok' in r) return r;
  return {
    ok: true,
    estado: { ...r.estado, comandos: { ...estado.comandos, [id]: { huella: h, efecto: r.efecto } } },
    efecto: r.efecto,
    repetido: false,
  };
}

function aplicar(s: EstadoDatos, cmd: Comando, ctx: Contexto, c: Catalogo): Aplicado | Rechazo {
  switch (cmd.tipo) {
    case 'confirmar': return confirmar(s, cmd, ctx, c);
    case 'cancelar': return cancelar(s, cmd, ctx);
    case 'cambiar_grupo': return cambiarGrupo(s, cmd, ctx, c);
    case 'ajustar': return ajustar(s, cmd, ctx);
  }
}

const mensajePlazo = (c: Catalogo) =>
  `El plazo de inscripción es del ${fechaCorta(c.plazo.desde)} al ${fechaCorta(c.plazo.hasta)}.`;

function esDuplicado(s: EstadoDatos, grupoId: string, email: string, alumno: string, excepto?: string) {
  const e = email.trim().toLowerCase();
  const a = normalizarNombre(alumno);
  return s.inscripciones.some((i) =>
    i.id !== excepto && i.grupoId === grupoId && i.estado !== 'cancelada' &&
    i.tutor.email.trim().toLowerCase() === e && normalizarNombre(nombresVigentes(s, i.id).alumno) === a);
}

const MENSAJE_DUPLICADO = 'Este niño o niña ya tiene una inscripción en ese grupo con este email.';

function confirmar(s: EstadoDatos, cmd: Extract<Comando, { tipo: 'confirmar' }>, ctx: Contexto, c: Catalogo): Aplicado | Rechazo {
  const { borrador } = cmd;
  if (borrador.versionCatalogo !== c.version)
    return rechazo('catalogo_desactualizado', 'Los horarios han cambiado desde que empezaste. Revisa el grupo y vuelve a confirmar.');
  const d = borrador.datos;
  // El comentario se comprueba otra vez antes de guardar, aunque la interfaz ya lo bloquee.
  if (contieneDocumento(d.comentario))
    return rechazo('documento_en_comentario', MENSAJE_DOCUMENTO, { errores: { comentario: MENSAJE_DOCUMENTO } });
  const errores: ErroresDatos = validarDatos(d, c);
  if (Object.keys(errores).length) return rechazo('datos_invalidos', 'Revisa los datos marcados.', { errores });
  if (!dentroDePlazo(ctx.ahora(), c.plazo)) return rechazo('fuera_de_plazo', mensajePlazo(c));
  if (esDuplicado(s, d.grupoId, d.email, d.alumnoNombre)) return rechazo('duplicado', MENSAJE_DUPLICADO);

  const fecha = ctx.ahora().toISOString();
  const estado = plazasLibres(s, d.grupoId, c) > 0 ? 'confirmada' : 'en_espera';
  const ins: Inscripcion = {
    id: ctx.nuevoId(), codigo: siguienteCodigo(s), grupoId: d.grupoId, estado, revision: 1, creada: fecha,
    alumno: { nombre: d.alumnoNombre.trim(), edad: Number(d.edad) },
    tutor: { nombre: d.tutorNombre.trim(), email: d.email.trim() },
    autorizaFotos: d.autorizaFotos,
    recogeNombre: d.recogeOtra ? d.recogeNombre.trim() : null,
    comentario: d.comentario.trim(),
  };
  const ev: Evento = { id: ctx.nuevoId(), inscripcionId: ins.id, fecha, comandoId: cmd.id, tipo: 'creada', grupoId: ins.grupoId, estado };
  const nuevo = { ...s, inscripciones: [...s.inscripciones, ins], eventos: [...s.eventos, ev] };
  return {
    estado: nuevo,
    efecto: {
      tipo: 'confirmar', inscripcionId: ins.id, codigo: ins.codigo, estado, grupoId: ins.grupoId,
      ...(estado === 'en_espera' ? { puestoEspera: puestoEspera(nuevo, ins.id)! } : {}),
    },
  };
}

/** Busca la inscripción y comprueba la revisión que se mostró. */
function cargar(s: EstadoDatos, inscripcionId: string, revision: number): Inscripcion | Rechazo {
  const i = s.inscripciones.find((x) => x.id === inscripcionId);
  if (!i) return rechazo('inscripcion_inexistente', 'No encontramos esa inscripción.');
  if (i.revision !== revision)
    return rechazo('revision_desactualizada',
      `Esta inscripción ha cambiado mientras la mirabas (ahora va por la revisión ${i.revision}). Vuelve a cargarla y repite el cambio.`,
      { revisionActual: i.revision });
  return i;
}

const reemplazar = (s: EstadoDatos, cambios: Inscripcion[]) => {
  const m = new Map(cambios.map((i) => [i.id, i]));
  return s.inscripciones.map((i) => m.get(i.id) ?? i);
};

/** Si queda una plaza libre en el grupo, el primero en espera pasa a tenerla. */
function promover(s: EstadoDatos, grupoId: string, ctx: Contexto, comandoId: string): { estado: EstadoDatos; promovida?: string } {
  const primero = listaEspera(s, grupoId)[0];
  if (!primero || plazasLibres(s, grupoId) <= 0) return { estado: s };
  const p = { ...primero, estado: 'confirmada' as const, revision: primero.revision + 1 };
  const ev: Evento = { id: ctx.nuevoId(), inscripcionId: p.id, fecha: ctx.ahora().toISOString(), comandoId, tipo: 'promovida', grupoId };
  return { estado: { ...s, inscripciones: reemplazar(s, [p]), eventos: [...s.eventos, ev] }, promovida: p.id };
}

function cancelar(s: EstadoDatos, cmd: Extract<Comando, { tipo: 'cancelar' }>, ctx: Contexto): Aplicado | Rechazo {
  const i = cargar(s, cmd.inscripcionId, cmd.revision);
  if ('ok' in i) return i;
  if (i.estado === 'cancelada') return rechazo('ya_cancelada', 'Esta inscripción ya estaba cancelada.');
  const cancelada = { ...i, estado: 'cancelada' as const, revision: i.revision + 1 };
  const ev: Evento = {
    id: ctx.nuevoId(), inscripcionId: i.id, fecha: ctx.ahora().toISOString(), comandoId: cmd.id,
    tipo: 'cancelada', estadoPrevio: i.estado,
  };
  let nuevo: EstadoDatos = { ...s, inscripciones: reemplazar(s, [cancelada]), eventos: [...s.eventos, ev] };
  let promovida: string | undefined;
  if (i.estado === 'confirmada') ({ estado: nuevo, promovida } = promover(nuevo, i.grupoId, ctx, cmd.id));
  return {
    estado: nuevo,
    efecto: { tipo: 'cancelar', inscripcionId: i.id, codigo: i.codigo, estado: 'cancelada', grupoId: i.grupoId, ...(promovida ? { promovida } : {}) },
  };
}

function cambiarGrupo(s: EstadoDatos, cmd: Extract<Comando, { tipo: 'cambiar_grupo' }>, ctx: Contexto, c: Catalogo): Aplicado | Rechazo {
  const i = cargar(s, cmd.inscripcionId, cmd.revision);
  if ('ok' in i) return i;
  if (i.estado === 'cancelada') return rechazo('ya_cancelada', 'Una inscripción cancelada no puede cambiar de grupo.');
  const destino = grupoPorId(cmd.grupoDestino, c);
  if (!destino) return rechazo('grupo_inexistente', 'Ese grupo no existe.');
  if (destino.id === i.grupoId) return rechazo('mismo_grupo', 'Ya está en ese grupo.');
  if (!dentroDePlazo(ctx.ahora(), c.plazo)) return rechazo('fuera_de_plazo', mensajePlazo(c));
  const taller = tallerDeGrupo(destino.id, c);
  if (i.alumno.edad < taller.edadMin || i.alumno.edad > taller.edadMax)
    return rechazo('edad_fuera_de_rango', `${taller.nombre} es de ${taller.edadMin} a ${taller.edadMax} años.`);
  if (esDuplicado(s, destino.id, i.tutor.email, nombresVigentes(s, i.id).alumno, i.id))
    return rechazo('duplicado', MENSAJE_DUPLICADO);
  if (plazasLibres(s, destino.id, c) <= 0)
    return rechazo('grupo_completo', 'Ese grupo no tiene plazas libres. Solo puedes cambiarte a un grupo con plaza.');

  const movida = { ...i, grupoId: destino.id, estado: 'confirmada' as const, revision: i.revision + 1 };
  const ev: Evento = {
    id: ctx.nuevoId(), inscripcionId: i.id, fecha: ctx.ahora().toISOString(), comandoId: cmd.id,
    tipo: 'cambio_grupo', desde: i.grupoId, hacia: destino.id,
  };
  let nuevo: EstadoDatos = { ...s, inscripciones: reemplazar(s, [movida]), eventos: [...s.eventos, ev] };
  let promovida: string | undefined;
  if (i.estado === 'confirmada') ({ estado: nuevo, promovida } = promover(nuevo, i.grupoId, ctx, cmd.id));
  return {
    estado: nuevo,
    efecto: { tipo: 'cambiar_grupo', inscripcionId: i.id, codigo: i.codigo, estado: 'confirmada', grupoId: destino.id, ...(promovida ? { promovida } : {}) },
  };
}

function ajustar(s: EstadoDatos, cmd: Extract<Comando, { tipo: 'ajustar' }>, ctx: Contexto): Aplicado | Rechazo {
  const i = cargar(s, cmd.inscripcionId, cmd.revision);
  if ('ok' in i) return i;
  const nombre = cmd.nombre.trim();
  if (!nombre) return rechazo('datos_invalidos', 'Escribe el nombre corregido.');
  const anterior = nombresVigentes(s, i.id)[cmd.campo];
  if (nombre === anterior) return rechazo('nombre_igual', 'El nombre es el mismo que ya consta.');
  if (cmd.campo === 'alumno' && i.estado !== 'cancelada' && esDuplicado(s, i.grupoId, i.tutor.email, nombre, i.id))
    return rechazo('duplicado', MENSAJE_DUPLICADO);
  const ev: Evento = {
    id: ctx.nuevoId(), inscripcionId: i.id, fecha: ctx.ahora().toISOString(), comandoId: cmd.id,
    tipo: 'ajuste', campo: cmd.campo, anterior, nuevo: nombre, corrige: registroACorregir(s, i.id, cmd.campo)!,
  };
  const actualizada = { ...i, revision: i.revision + 1 };
  return {
    estado: { ...s, inscripciones: reemplazar(s, [actualizada]), eventos: [...s.eventos, ev] },
    efecto: { tipo: 'ajustar', inscripcionId: i.id, codigo: i.codigo, estado: i.estado, grupoId: i.grupoId },
  };
}
