// Casos guiados del modo revisor. Cada uno trabaja sobre una copia aislada en memoria
// (datos de ejemplo + reloj fijo) y nunca toca los datos de la familia.
import { CLAVE, adaptadorConFallo, adaptadorMemoria, aplicarComando, cargar, restaurar } from './almacen';
import { exportarCopia } from './copia';
import { crearSemilla } from './semilla';
import { datosVacios } from './validacion';
import type { Borrador, Contexto, DatosInscripcion, Resultado } from './tipos';

export interface CasoGuiado {
  id: string;
  nombre: string;
  esperado: string;
  observado: string;
  correcto: boolean;
}

function entorno(fecha = new Date(2026, 9, 1, 10, 0)) {
  let n = 0;
  const ctx: Contexto = { ahora: () => fecha, nuevoId: () => `caso-${++n}` };
  const a = adaptadorMemoria();
  const estado = cargar(a, ctx).estado;
  return { ctx, a, estado };
}

function borrador(d: Partial<DatosInscripcion> = {}): Borrador {
  return {
    idTemporal: 'caso-borrador', versionCatalogo: 2, actualizado: '2026-10-01T08:00:00.000Z',
    datos: {
      ...datosVacios(), grupoId: 'rob-mj', alumnoNombre: 'Nora Ibáñez', edad: '9', tutorNombre: 'Pilar Ibáñez',
      email: 'pilar.ibanez@example.com', sinDatosSalud: true, ...d,
    },
  };
}

const describir = (r: Resultado) =>
  r.ok ? `${r.efecto.codigo} · ${r.efecto.estado.replace('_', ' ')}${r.efecto.puestoEspera ? `, puesto ${r.efecto.puestoEspera}` : ''}` : `Rechazo: ${r.codigo}`;

const caso = (id: string, nombre: string, esperado: string, observado: string): CasoGuiado =>
  ({ id, nombre, esperado, observado, correcto: esperado === observado });

export function ejecutarCasosGuiados(): CasoGuiado[] {
  const casos: CasoGuiado[] = [];

  {
    const { ctx, a, estado } = entorno();
    const r = aplicarComando(a, estado, { tipo: 'confirmar', id: 'c1', borrador: borrador({ grupoId: 'aje-x' }) }, ctx);
    casos.push(caso('lista_espera', 'Inscripción en Ajedrez del miércoles (completo)', 'I-0020 · en espera, puesto 3', describir(r.resultado)));
  }

  {
    const { ctx, a, estado } = entorno();
    const antes = a.leer(CLAVE);
    const i = estado.inscripciones.find((x) => x.codigo === 'I-0011')!;
    const r = aplicarComando(a, estado, { tipo: 'cambiar_grupo', id: 'c2', inscripcionId: i.id, revision: i.revision, grupoDestino: 'aje-x' }, ctx);
    const intacto = a.leer(CLAVE) === antes ? 'datos sin cambios' : 'datos modificados';
    casos.push(caso('cambio_completo', 'Cambiar I-0011 al Ajedrez del miércoles (completo)', 'Rechazo: grupo_completo · datos sin cambios', `${describir(r.resultado)} · ${intacto}`));
  }

  {
    const { ctx, a, estado } = entorno();
    const cmd = { tipo: 'confirmar' as const, id: 'c3', borrador: borrador() };
    const r1 = aplicarComando(a, estado, cmd, ctx);
    aplicarComando(a, r1.estado, cmd, ctx);
    const guardado = JSON.parse(a.leer(CLAVE)!) as { inscripciones: { codigo: string }[] };
    const nuevas = guardado.inscripciones.filter((x) => x.codigo >= 'I-0020').map((x) => x.codigo);
    casos.push(caso('doble_confirmacion', 'Doble clic en «Confirmar» (mismo id de comando)', '1 inscripción nueva: I-0020', `${nuevas.length} inscripción${nuevas.length === 1 ? '' : 'es'} nueva${nuevas.length === 1 ? '' : 's'}: ${nuevas.join(', ')}`));
  }

  {
    const { ctx, a, estado } = entorno();
    const antes = a.leer(CLAVE);
    const b = borrador();
    const copiaBorrador = JSON.stringify(b);
    const r = aplicarComando(adaptadorConFallo(a, () => true), estado, { tipo: 'confirmar', id: 'c4', borrador: b }, ctx);
    const partes = [
      describir(r.resultado),
      a.leer(CLAVE) === antes && JSON.stringify(r.estado) === JSON.stringify(estado) ? 'estado conservado' : 'estado alterado',
      JSON.stringify(b) === copiaBorrador ? 'borrador intacto' : 'borrador alterado',
    ];
    casos.push(caso('fallo_guardado', 'Confirmar con el guardado fallando', 'Rechazo: guardado_fallido · estado conservado · borrador intacto', partes.join(' · ')));
  }

  {
    const e15 = entorno(new Date(2027, 5, 15, 20, 0));
    const r15 = aplicarComando(e15.a, e15.estado, { tipo: 'confirmar', id: 'c5', borrador: borrador() }, e15.ctx);
    const e16 = entorno(new Date(2027, 5, 16, 9, 0));
    const r16 = aplicarComando(e16.a, e16.estado, { tipo: 'confirmar', id: 'c5', borrador: borrador() }, e16.ctx);
    casos.push(caso('ultimo_dia', 'Inscribirse el 15/06/2027 y el 16/06/2027', '15/06: I-0020 · confirmada · 16/06: Rechazo: fuera_de_plazo', `15/06: ${describir(r15.resultado)} · 16/06: ${describir(r16.resultado)}`));
  }

  {
    const { ctx, a, estado } = entorno();
    const r1 = aplicarComando(a, estado, { tipo: 'confirmar', id: 'c6', borrador: borrador({ comentario: 'Su DNI es 12.345.678-Z' }) }, ctx);
    const r2 = aplicarComando(a, r1.estado, { tipo: 'confirmar', id: 'c7', borrador: borrador() }, ctx);
    casos.push(caso('dni_sin_codigo', 'Comentario con DNI y después una inscripción válida', 'Rechazo: documento_en_comentario · después I-0020 · confirmada', `${describir(r1.resultado)} · después ${describir(r2.resultado)}`));
  }

  {
    const { a } = entorno();
    const antes = a.leer(CLAVE);
    const mala = JSON.parse(exportarCopia(crearSemilla(), new Date(2026, 9, 1)));
    mala.datos.inscripciones[1].codigo = 'I-0001';
    const r = restaurar(a, JSON.stringify(mala));
    const obs = `${r.ok ? 'Restaurada' : 'No restaurada'} · ${a.leer(CLAVE) === antes ? 'datos sin cambios' : 'datos modificados'}`;
    casos.push(caso('copia_invalida', 'Restaurar una copia con un código repetido', 'No restaurada · datos sin cambios', obs));
  }

  return casos;
}
