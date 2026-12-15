import { useState } from 'react';
import type { Academia } from '../app/useAcademia';
import { nuevoId } from '../app/contexto';
import { CATALOGO, nombreGrupo } from '../domain/catalogo';
import { conciliacion, resumenes } from '../domain/calculos';
import { ejecutarCasosGuiados, type CasoGuiado } from '../domain/casos';
import { dentroDePlazo, fechaCorta, fechaLocal } from '../domain/fechas';
import { historial, nombresVigentes } from '../domain/historial';
import type { Evento } from '../domain/tipos';
import { IconoAlerta, IconoCheck, IconoCruz } from '../ui/Iconos';
import { ErrorCampo } from '../ui/comun';

export function Revisor({ academia }: { academia: Academia }) {
  return (
    <div id="modo-revisor" className="border-t-2 border-tinta bg-papel">
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-8 sm:px-6">
        <div>
          <h2 className="text-[1.75rem] font-bold">Modo revisor</h2>
          <p className="mt-1 max-w-[65ch] text-tinta-suave">Herramientas para comprobar las reglas. La fecha simulada y el fallo de guardado afectan a toda la página hasta que los quites.</p>
        </div>
        <Controles academia={academia} />
        <Resumen academia={academia} />
        <Historial academia={academia} />
        <Casos />
        <Restablecer academia={academia} />
      </div>
    </div>
  );
}

function Controles({ academia }: { academia: Academia }) {
  const hoy = academia.ctx.ahora();
  return (
    <section aria-labelledby="rev-controles" className="grid gap-6 md:grid-cols-2">
      <h3 id="rev-controles" className="sr-only">Fecha y guardado</h3>
      <div>
        <label htmlFor="rev-fecha" className="etiqueta">Fecha simulada</label>
        <div className="flex flex-wrap gap-3">
          <input id="rev-fecha" type="date" className="campo w-auto num" value={academia.fechaSimulada ?? ''}
            onChange={(e) => academia.setFechaSimulada(e.target.value || null)} aria-describedby="rev-fecha-ayuda" />
          <button type="button" className="btn btn-secundario" onClick={() => academia.setFechaSimulada(null)} disabled={!academia.fechaSimulada}>Usar la fecha real</button>
        </div>
        <p id="rev-fecha-ayuda" className="ayuda" role="status">
          Hoy para la web: <strong className="num text-tinta">{fechaCorta(fechaLocal(hoy))}</strong>{academia.fechaSimulada ? ' (simulada)' : ''} · plazo {dentroDePlazo(hoy) ? 'abierto' : 'cerrado'} (del {fechaCorta(CATALOGO.plazo.desde)} al {fechaCorta(CATALOGO.plazo.hasta)}).
        </p>
      </div>
      <div>
        <p className="etiqueta" id="rev-fallo-etiqueta">Simular fallo de guardado</p>
        <label className="flex min-h-11 cursor-pointer items-center gap-3">
          <input type="checkbox" role="switch" className="size-6 cursor-pointer accent-[#b3261e]" checked={academia.falloSimulado}
            onChange={(e) => academia.setFalloSimulado(e.target.checked)} aria-labelledby="rev-fallo-etiqueta" aria-describedby="rev-fallo-ayuda" />
          <span className="font-bold">{academia.falloSimulado ? 'Activado: ningún cambio se guardará' : 'Desactivado'}</span>
        </label>
        <p id="rev-fallo-ayuda" className="ayuda">Prueba a confirmar una inscripción: verás el aviso y el borrador seguirá intacto.</p>
      </div>
    </section>
  );
}

function Resumen({ academia }: { academia: Academia }) {
  const filas = resumenes(academia.estado);
  const c = conciliacion(academia.estado);
  const n = (v: number | null) => (v === null ? <span className="text-tinta-suave">Sin datos</span> : v);
  return (
    <section aria-labelledby="rev-resumen">
      <h3 id="rev-resumen" className="text-[1.25rem] font-bold">Resumen por grupo</h3>
      <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-labelledby="rev-resumen">
        <table className="num w-full min-w-[40rem] border-collapse text-left text-[0.95rem]">
          <thead>
            <tr className="border-b-2 border-tinta">
              {['Grupo', 'Plazas', 'Con plaza', 'En espera', 'Canceladas', 'Total', 'Libres'].map((h) => <th key={h} scope="col" className="py-2 pr-3">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {filas.map((f) => (
              <tr key={f.grupoId} className="border-b border-filete">
                <th scope="row" className="py-2 pr-3 font-normal">{nombreGrupo(f.grupoId)}</th>
                <td className="pr-3">{f.plazas}</td><td className="pr-3">{n(f.confirmadas)}</td><td className="pr-3">{n(f.enEspera)}</td>
                <td className="pr-3">{n(f.canceladas)}</td><td className="pr-3 font-bold">{n(f.total)}</td><td>{f.libres}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className={`mt-3 flex items-start gap-2 font-bold ${c.cuadra ? '' : 'text-error'}`} data-conciliacion={c.cuadra ? 'cuadra' : 'no-cuadra'}>
        {c.cuadra ? <IconoCheck className="mt-0.5 shrink-0" /> : <IconoAlerta className="mt-0.5 shrink-0" />}
        <span>Conciliación: {c.inscripciones} inscripciones guardadas = {c.sumaGrupos} sumando los grupos ({c.confirmadas} con plaza + {c.enEspera} en espera + {c.canceladas} canceladas). {c.cuadra ? 'Cuadra.' : 'No cuadra.'}</span>
      </p>
    </section>
  );
}

const TIPO: Record<Evento['tipo'], string> = {
  creada: 'Creada', migrada: 'Migrada desde v1', cambio_grupo: 'Cambio de grupo', cancelada: 'Cancelada', promovida: 'Pasa a tener plaza', ajuste: 'Corrección',
};

function detalle(e: Evento) {
  switch (e.tipo) {
    case 'creada': return `${nombreGrupo(e.grupoId)} · ${e.estado === 'confirmada' ? 'con plaza' : 'en espera'}`;
    case 'migrada': return `${nombreGrupo(e.grupoId)} · ${e.estado.replace('_', ' ')}`;
    case 'cambio_grupo': return `De ${nombreGrupo(e.desde)} a ${nombreGrupo(e.hacia)}`;
    case 'cancelada': return `Antes: ${e.estadoPrevio === 'confirmada' ? 'con plaza' : 'en espera'}`;
    case 'promovida': return nombreGrupo(e.grupoId);
    case 'ajuste': return `${e.campo === 'alumno' ? 'Alumno/a' : 'Tutor/a'}: «${e.anterior}» → «${e.nuevo}» (corrige ${e.corrige})`;
  }
}

function Historial({ academia }: { academia: Academia }) {
  const [codigo, setCodigo] = useState('');
  const [buscado, setBuscado] = useState<string | null>(null);
  const [campo, setCampo] = useState<'alumno' | 'tutor'>('alumno');
  const [nombre, setNombre] = useState('');
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  const [accion, setAccion] = useState<{ id: string; revision: number } | null>(null);
  const ins = buscado ? academia.estado.inscripciones.find((i) => i.codigo === buscado) : undefined;

  function buscar() {
    const c = codigo.trim().toUpperCase();
    setBuscado(c); setMsg(null); setNombre('');
    const i = academia.estado.inscripciones.find((x) => x.codigo === c);
    setAccion(i ? { id: nuevoId(), revision: i.revision } : null);
  }
  function corregir() {
    if (!ins || !accion) return;
    const r = academia.ejecutarComando({ tipo: 'ajustar', id: accion.id, inscripcionId: ins.id, revision: accion.revision, campo, nombre });
    if (!r.ok) return setMsg({ ok: false, texto: r.mensaje });
    setMsg({ ok: true, texto: `Corrección guardada como evento nuevo. El registro original no cambia.` });
    setNombre('');
    const i = r.estado.inscripciones.find((x) => x.id === ins.id)!;
    setAccion({ id: nuevoId(), revision: i.revision });
  }

  return (
    <section aria-labelledby="rev-historial">
      <h3 id="rev-historial" className="text-[1.25rem] font-bold">Historial de una inscripción</h3>
      <div className="mt-3 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="rev-codigo" className="etiqueta">Código</label>
          <input id="rev-codigo" className="campo num w-36 uppercase" placeholder="I-0016" value={codigo}
            onChange={(e) => setCodigo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && buscar()} />
        </div>
        <button type="button" className="btn btn-secundario" onClick={buscar}>Ver historial</button>
      </div>
      <div aria-live="polite">
        {buscado && !ins && <p className="mt-3 font-bold">No hay ninguna inscripción con el código {buscado}.</p>}
      </div>
      {ins && (
        <div className="mt-4 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
          <div>
            <p><strong className="num">{ins.codigo}</strong> · revisión <span className="num" data-revision>{ins.revision}</span> · registro original: {ins.alumno.nombre} / {ins.tutor.nombre}</p>
            <p className="text-tinta-suave">Nombres vigentes: {nombresVigentes(academia.estado, ins.id).alumno} / {nombresVigentes(academia.estado, ins.id).tutor}</p>
            <ol className="mt-3 border-l-[3px] border-tinta pl-4">
              {historial(academia.estado, ins.id).map((e) => (
                <li key={e.id} className="py-1.5">
                  <p className="font-bold">{TIPO[e.tipo]} <span className="num font-normal text-tinta-suave">· {new Date(e.fecha).toLocaleString('es-ES')} · {e.id}</span></p>
                  <p className="text-[0.95rem]">{detalle(e)}</p>
                </li>
              ))}
            </ol>
          </div>
          <div>
            <h4 className="font-bold">Corregir un nombre</h4>
            <fieldset className="mt-2">
              <legend className="sr-only">Qué nombre corriges</legend>
              {(['alumno', 'tutor'] as const).map((c) => (
                <label key={c} className="mr-4 inline-flex min-h-11 cursor-pointer items-center gap-2">
                  <input type="radio" name="rev-campo" className="size-5 accent-[#1b1b1b]" checked={campo === c} onChange={() => setCampo(c)} />
                  {c === 'alumno' ? 'Alumno/a' : 'Tutor/a'}
                </label>
              ))}
            </fieldset>
            <label htmlFor="rev-nombre" className="etiqueta mt-2">Nombre corregido</label>
            <input id="rev-nombre" className="campo" value={nombre} onChange={(e) => setNombre(e.target.value)}
              aria-describedby={msg && !msg.ok ? 'rev-nombre-error' : undefined} aria-invalid={msg && !msg.ok ? true : undefined} />
            <button type="button" className="btn btn-primario mt-3" onClick={corregir}>Guardar corrección</button>
            <div aria-live="polite">
              {msg && (msg.ok ? <p role="status" className="mt-2 flex gap-2 font-bold"><IconoCheck className="mt-0.5 shrink-0" />{msg.texto}</p>
                : <ErrorCampo id="rev-nombre-error">{msg.texto}</ErrorCampo>)}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

function Casos() {
  const [casos, setCasos] = useState<CasoGuiado[] | null>(null);
  const correctos = casos?.filter((c) => c.correcto).length ?? 0;
  return (
    <section aria-labelledby="rev-casos">
      <h3 id="rev-casos" className="text-[1.25rem] font-bold">Casos guiados</h3>
      <p className="mt-1 max-w-[65ch] text-tinta-suave">Se ejecutan sobre una copia aislada de los datos de ejemplo, con reloj fijo. No tocan tus datos.</p>
      <button type="button" className="btn btn-primario mt-3" onClick={() => setCasos(ejecutarCasosGuiados())}>
        {casos ? 'Volver a ejecutar' : 'Ejecutar casos guiados'}
      </button>
      <div role="status" aria-live="polite">
        {casos && <p className="mt-3 font-bold" data-casos-resumen>{correctos} de {casos.length} casos correctos.</p>}
      </div>
      {casos && (
        <div className="mt-3 overflow-x-auto" tabIndex={0} role="region" aria-labelledby="rev-casos">
          <table className="w-full min-w-[44rem] border-collapse text-left text-[0.95rem]">
            <thead><tr className="border-b-2 border-tinta">{['Caso', 'Esperado', 'Observado', 'Resultado'].map((h) => <th key={h} scope="col" className="py-2 pr-3">{h}</th>)}</tr></thead>
            <tbody>
              {casos.map((c) => (
                <tr key={c.id} data-caso={c.id} className="border-b border-filete align-top">
                  <th scope="row" className="py-2 pr-3">{c.nombre}</th>
                  <td className="py-2 pr-3">{c.esperado}</td>
                  <td className="py-2 pr-3">{c.observado}</td>
                  <td className={`py-2 font-bold ${c.correcto ? 'text-ok' : 'text-error'}`}>
                    <span className="inline-flex items-center gap-1">{c.correcto ? <><IconoCheck />Correcto</> : <><IconoCruz />Incorrecto</>}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Restablecer({ academia }: { academia: Academia }) {
  const [confirmando, setConfirmando] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  return (
    <section aria-labelledby="rev-restablecer">
      <h3 id="rev-restablecer" className="text-[1.25rem] font-bold">Restablecer datos de ejemplo</h3>
      {!confirmando ? (
        <button type="button" className="btn btn-secundario mt-3" onClick={() => { setConfirmando(true); setMsg(null); }}>Restablecer datos de ejemplo</button>
      ) : (
        <div className="mt-3 border-2 border-error bg-error-fondo p-4">
          <p className="flex items-start gap-2 font-bold"><IconoAlerta className="mt-0.5 shrink-0 text-error" />Se sustituirán todas las inscripciones guardadas por las 19 de ejemplo. No se puede deshacer, salvo con una copia.</p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" className="btn btn-peligro" onClick={() => {
              const r = academia.restablecer();
              setConfirmando(false);
              setMsg(r.ok ? 'Datos de ejemplo restablecidos.' : r.motivos[0]);
            }}>Sí, restablecer</button>
            <button type="button" className="btn btn-secundario" onClick={() => setConfirmando(false)}>No</button>
          </div>
        </div>
      )}
      <p role="status" className="mt-2 font-bold">{msg}</p>
    </section>
  );
}
