import { describe, expect, it } from 'vitest';
import { ejecutar } from './ejecutar';
import { crearSemilla } from './semilla';
import { historial, nombresVigentes } from './historial';
import { listaEspera, puestoEspera } from './calculos';
import { borrador, congelar, ctxFijo } from './prueba-utiles';
import type { EstadoDatos, Resultado } from './tipos';

const base = () => congelar(crearSemilla());
const por = (s: EstadoDatos, c: string) => s.inscripciones.find((i) => i.codigo === c)!;
function ok(r: Resultado) {
  if (!r.ok) throw new Error(`Rechazo inesperado: ${r.codigo} ${r.mensaje}`);
  return r;
}
function rechazo(r: Resultado) {
  if (r.ok) throw new Error('Se esperaba un rechazo');
  return r;
}

describe('confirmar', () => {
  it('crea I-0020 con plaza sin modificar el estado de entrada', () => {
    const s = base();
    const copia = structuredClone(s);
    const r = ok(ejecutar(s, { tipo: 'confirmar', id: 'cmd-1', borrador: borrador() }, ctxFijo()));
    expect(s).toEqual(copia);
    expect(r.efecto).toMatchObject({ codigo: 'I-0020', estado: 'confirmada', grupoId: 'rob-mj' });
    expect(r.estado.inscripciones).toHaveLength(20);
    expect(r.estado.eventos.at(-1)).toMatchObject({ tipo: 'creada', comandoId: 'cmd-1' });
  });

  it('deja en espera, puesto 3, si el grupo está completo', () => {
    const r = ok(ejecutar(base(), { tipo: 'confirmar', id: 'c', borrador: borrador({ grupoId: 'aje-x', edad: '9' }) }, ctxFijo()));
    expect(r.efecto).toMatchObject({ estado: 'en_espera', puestoEspera: 3 });
  });

  it('es idempotente: mismo id y mismos datos, mismo resultado sin efecto nuevo', () => {
    const ctx = ctxFijo();
    const cmd = { tipo: 'confirmar' as const, id: 'doble', borrador: borrador() };
    const r1 = ok(ejecutar(base(), cmd, ctx));
    const r2 = ok(ejecutar(congelar(r1.estado), cmd, ctx));
    expect(r2.repetido).toBe(true);
    expect(r2.efecto).toEqual(r1.efecto);
    expect(r2.estado).toEqual(r1.estado);
    expect(r2.estado.inscripciones.filter((i) => i.codigo === 'I-0020')).toHaveLength(1);
  });

  it('rechaza el mismo id con otros datos, sin escribir nada', () => {
    const ctx = ctxFijo();
    const r1 = ok(ejecutar(base(), { tipo: 'confirmar', id: 'x', borrador: borrador() }, ctx));
    const r2 = rechazo(ejecutar(r1.estado, { tipo: 'confirmar', id: 'x', borrador: borrador({ alumnoNombre: 'Otro' }) }, ctx));
    expect(r2.codigo).toBe('id_reutilizado');
  });

  it('rechaza un borrador con versión de catálogo antigua', () => {
    expect(rechazo(ejecutar(base(), { tipo: 'confirmar', id: 'c', borrador: borrador({}, 1) }, ctxFijo())).codigo)
      .toBe('catalogo_desactualizado');
  });

  it('respeta el último día del plazo en fecha local', () => {
    const cmd = { tipo: 'confirmar' as const, id: 'c', borrador: borrador() };
    expect(ejecutar(base(), cmd, ctxFijo(new Date(2027, 5, 15, 23, 59))).ok).toBe(true);
    expect(rechazo(ejecutar(base(), cmd, ctxFijo(new Date(2027, 5, 16, 0, 1)))).codigo).toBe('fuera_de_plazo');
  });

  it('un DNI en el comentario se rechaza y no gasta código', () => {
    const ctx = ctxFijo();
    const r1 = rechazo(ejecutar(base(), { tipo: 'confirmar', id: 'a', borrador: borrador({ comentario: 'DNI 12.345.678-Z' }) }, ctx));
    expect(r1.codigo).toBe('documento_en_comentario');
    const r2 = ok(ejecutar(base(), { tipo: 'confirmar', id: 'b', borrador: borrador() }, ctx));
    expect(r2.efecto.codigo).toBe('I-0020');
  });

  it('rechaza datos inválidos con errores por campo', () => {
    const r = rechazo(ejecutar(base(), { tipo: 'confirmar', id: 'c', borrador: borrador({ edad: '8.5' }) }, ctxFijo()));
    expect(r.codigo).toBe('datos_invalidos');
    expect(r.errores).toHaveProperty('edad');
  });

  it('detecta duplicados por email y alumno, sin espacios ni mayúsculas; los hermanos sí pueden', () => {
    const dup = borrador({ grupoId: 'rob-lx', alumnoNombre: ' lucia  PÉREZ', edad: '9', email: 'ANA.GARCIA@example.com' });
    expect(rechazo(ejecutar(base(), { tipo: 'confirmar', id: 'c', borrador: dup }, ctxFijo())).codigo).toBe('duplicado');
    const hermano = borrador({ grupoId: 'rob-lx', alumnoNombre: 'Pablo Pérez', edad: '11', email: 'ana.garcia@example.com' });
    expect(ejecutar(base(), { tipo: 'confirmar', id: 'd', borrador: hermano }, ctxFijo()).ok).toBe(true);
  });

  it('no guarda el nombre de quien recoge si la casilla está desmarcada', () => {
    const r = ok(ejecutar(base(), { tipo: 'confirmar', id: 'c', borrador: borrador({ recogeOtra: false, recogeNombre: 'Rosa' }) }, ctxFijo()));
    expect(r.estado.inscripciones.at(-1)!.recogeNombre).toBeNull();
  });
});

describe('cancelar', () => {
  it('cancela una plaza y promueve al primero en espera', () => {
    const s = base();
    const i1 = por(s, 'I-0001');
    const r = ok(ejecutar(s, { tipo: 'cancelar', id: 'c', inscripcionId: i1.id, revision: i1.revision }, ctxFijo()));
    expect(por(r.estado, 'I-0001')).toMatchObject({ estado: 'cancelada', revision: i1.revision + 1 });
    expect(por(r.estado, 'I-0009').estado).toBe('confirmada');
    expect(r.efecto.promovida).toBe(por(s, 'I-0009').id);
    expect(puestoEspera(r.estado, por(s, 'I-0010').id)).toBe(1);
    expect(r.estado.eventos.slice(-2).map((e) => e.tipo)).toEqual(['cancelada', 'promovida']);
  });

  it('rechaza una revisión desactualizada nombrando la actual', () => {
    const s = base();
    const i1 = por(s, 'I-0001');
    const r = rechazo(ejecutar(s, { tipo: 'cancelar', id: 'c', inscripcionId: i1.id, revision: i1.revision - 1 }, ctxFijo()));
    expect(r.codigo).toBe('revision_desactualizada');
    expect(r.revisionActual).toBe(i1.revision);
    expect(r.mensaje).toContain(`revisión ${i1.revision}`);
  });

  it('no cancela dos veces', () => {
    const i = por(base(), 'I-0019');
    expect(rechazo(ejecutar(base(), { tipo: 'cancelar', id: 'c', inscripcionId: i.id, revision: i.revision }, ctxFijo())).codigo).toBe('ya_cancelada');
  });

  it('cancelar alguien en espera no promueve a nadie', () => {
    const s = base();
    const i9 = por(s, 'I-0009');
    const r = ok(ejecutar(s, { tipo: 'cancelar', id: 'c', inscripcionId: i9.id, revision: i9.revision }, ctxFijo()));
    expect(r.efecto.promovida).toBeUndefined();
    expect(listaEspera(r.estado, 'aje-x').map((i) => i.codigo)).toEqual(['I-0010']);
  });
});

describe('cambiar de grupo', () => {
  it('rechaza un grupo completo sin cambiar nada', () => {
    const s = base();
    const i = por(s, 'I-0011');
    const r = rechazo(ejecutar(s, { tipo: 'cambiar_grupo', id: 'c', inscripcionId: i.id, revision: i.revision, grupoDestino: 'aje-x' }, ctxFijo()));
    expect(r.codigo).toBe('grupo_completo');
  });

  it('se aplica entero y promueve en el grupo de origen', () => {
    const s = base();
    const i1 = por(s, 'I-0001');
    const r = ok(ejecutar(s, { tipo: 'cambiar_grupo', id: 'c', inscripcionId: i1.id, revision: i1.revision, grupoDestino: 'aje-v' }, ctxFijo()));
    expect(por(r.estado, 'I-0001')).toMatchObject({ grupoId: 'aje-v', estado: 'confirmada', revision: i1.revision + 1 });
    expect(por(r.estado, 'I-0009').estado).toBe('confirmada');
    expect(r.estado.eventos.slice(-2).map((e) => e.tipo)).toEqual(['cambio_grupo', 'promovida']);
  });

  it('revalida la edad en destino', () => {
    const i = por(base(), 'I-0018');
    expect(rechazo(ejecutar(base(), { tipo: 'cambiar_grupo', id: 'c', inscripcionId: i.id, revision: i.revision, grupoDestino: 'ing-lx' }, ctxFijo())).codigo)
      .toBe('edad_fuera_de_rango');
  });

  it('revalida duplicados en destino', () => {
    const ctx = ctxFijo();
    const hermana = ok(ejecutar(base(), { tipo: 'confirmar', id: 'a', borrador: borrador({ grupoId: 'rob-mj', alumnoNombre: 'Lucia Pérez', edad: '9', email: 'ana.garcia@example.com' }) }, ctx));
    const i16 = por(hermana.estado, 'I-0016');
    expect(rechazo(ejecutar(hermana.estado, { tipo: 'cambiar_grupo', id: 'b', inscripcionId: i16.id, revision: i16.revision, grupoDestino: 'rob-mj' }, ctx)).codigo)
      .toBe('duplicado');
  });

  it('rechaza el mismo grupo y respeta el plazo', () => {
    const i = por(base(), 'I-0016');
    const cmd = { tipo: 'cambiar_grupo' as const, id: 'c', inscripcionId: i.id, revision: i.revision, grupoDestino: 'rob-lx' };
    expect(rechazo(ejecutar(base(), cmd, ctxFijo())).codigo).toBe('mismo_grupo');
    expect(rechazo(ejecutar(base(), { ...cmd, grupoDestino: 'rob-mj' }, ctxFijo(new Date(2027, 5, 16)))).codigo).toBe('fuera_de_plazo');
  });
});

describe('ajustar e historial', () => {
  it('corrige el nombre con un evento enlazado sin reescribir el original', () => {
    const s = base();
    const i16 = por(s, 'I-0016');
    const r = ok(ejecutar(s, { tipo: 'ajustar', id: 'c', inscripcionId: i16.id, revision: i16.revision, campo: 'alumno', nombre: 'Lucía Pérez' }, ctxFijo()));
    expect(por(r.estado, 'I-0016').alumno.nombre).toBe('Lucia Pérez');
    expect(nombresVigentes(r.estado, i16.id)).toEqual({ alumno: 'Lucía Pérez', tutor: 'Ana García' });
    const h = historial(r.estado, i16.id);
    expect(h.map((e) => e.tipo)).toEqual(['creada', 'ajuste']);
    const aj = h[1];
    expect(aj.tipo === 'ajuste' && aj.corrige).toBe(h[0].id);
    expect(aj).toMatchObject({ anterior: 'Lucia Pérez', nuevo: 'Lucía Pérez' });
  });

  it('un segundo ajuste corrige al anterior', () => {
    const ctx = ctxFijo();
    const s = base();
    const i = por(s, 'I-0016');
    const r1 = ok(ejecutar(s, { tipo: 'ajustar', id: 'a', inscripcionId: i.id, revision: i.revision, campo: 'tutor', nombre: 'Ana Garcia' }, ctx));
    const r2 = ok(ejecutar(r1.estado, { tipo: 'ajustar', id: 'b', inscripcionId: i.id, revision: i.revision + 1, campo: 'tutor', nombre: 'Ana García López' }, ctx));
    const h = historial(r2.estado, i.id);
    const [a1, a2] = h.filter((e) => e.tipo === 'ajuste');
    expect(a2.tipo === 'ajuste' && a2.corrige).toBe(a1.id);
    expect(nombresVigentes(r2.estado, i.id).tutor).toBe('Ana García López');
  });

  it('rechaza un nombre vacío o igual y una revisión vieja', () => {
    const i = por(base(), 'I-0016');
    expect(rechazo(ejecutar(base(), { tipo: 'ajustar', id: 'c', inscripcionId: i.id, revision: i.revision, campo: 'alumno', nombre: 'Lucia Pérez' }, ctxFijo())).codigo).toBe('nombre_igual');
    expect(rechazo(ejecutar(base(), { tipo: 'ajustar', id: 'c', inscripcionId: i.id, revision: i.revision, campo: 'alumno', nombre: '  ' }, ctxFijo())).codigo).toBe('datos_invalidos');
    expect(rechazo(ejecutar(base(), { tipo: 'ajustar', id: 'c', inscripcionId: i.id, revision: 99, campo: 'alumno', nombre: 'X' }, ctxFijo())).codigo).toBe('revision_desactualizada');
  });

  it('rechaza una inscripción inexistente', () => {
    expect(rechazo(ejecutar(base(), { tipo: 'cancelar', id: 'c', inscripcionId: 'nada', revision: 1 }, ctxFijo())).codigo).toBe('inscripcion_inexistente');
  });
});
