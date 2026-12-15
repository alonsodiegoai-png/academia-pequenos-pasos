import { useEffect, useRef, useState } from 'react';
import type { Academia } from '../app/useAcademia';
import { nuevoId } from '../app/contexto';
import { CATALOGO, DIAS, NOMBRE_DIA, etiquetaDias, grupoPorId, nombreGrupo, tallerDeGrupo } from '../domain/catalogo';
import { fechaCorta } from '../domain/fechas';
import { plazasLibres, puestoEspera } from '../domain/calculos';
import { nombresVigentes } from '../domain/historial';
import type { Inscripcion } from '../domain/tipos';
import { EMAIL } from '../domain/validacion';
import { IconoAlerta, IconoCheck } from '../ui/Iconos';
import { ErrorCampo, Seccion, textoPlazas } from '../ui/comun';

interface Busqueda { email: string; codigo: string }
interface Hecho { codigo: string; texto: string; vez: number }

export function MisInscripciones({ academia, consulta }: { academia: Academia; consulta: (Busqueda & { vez: number }) | null }) {
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState<Busqueda | null>(null);
  // El resultado de una acción se enseña dentro de su tarjeta, donde está la vista.
  const [hecho, setHecho] = useState<Hecho | null>(null);

  // «Ver en Mis inscripciones» desde la confirmación.
  useEffect(() => {
    if (!consulta) return;
    setEmail(consulta.email);
    setCodigo(consulta.codigo);
    setBusqueda({ email: consulta.email, codigo: consulta.codigo });
    setError(null);
  }, [consulta]);

  function buscar() {
    const e = email.trim();
    const fallo = !e ? 'Escribe el email con el que hiciste la inscripción.'
      : !EMAIL.test(e) ? 'Revisa el email: debe tener la forma nombre@dominio.es.' : null;
    if (fallo) {
      setError(fallo);
      document.getElementById('mi-email')?.focus();
      return;
    }
    setError(null);
    setHecho(null);
    setBusqueda({ email: e, codigo: codigo.trim().toUpperCase() });
  }

  // Se recalcula con cada cambio de datos: siempre muestra lo guardado.
  const resultados: Inscripcion[] = busqueda
    ? academia.estado.inscripciones.filter((i) =>
      i.tutor.email.toLowerCase() === busqueda.email.toLowerCase() && (!busqueda.codigo || i.codigo === busqueda.codigo))
    : [];

  return (
    <Seccion id="mis-inscripciones" titulo="Mis inscripciones"
      entradilla="Escribe tu email y el código para ver una inscripción, o solo el email para ver todas las tuyas. Desde aquí puedes cambiar de grupo o cancelar.">
      <div className="flex max-w-2xl flex-wrap items-start gap-x-4 gap-y-1">
        <div className="min-w-0 flex-[2_1_16rem]">
          <label htmlFor="mi-email" className="etiqueta">Email</label>
          <input id="mi-email" type="email" autoComplete="email" className="campo" value={email}
            onChange={(e) => { setEmail(e.target.value); setError(null); }} onKeyDown={(e) => e.key === 'Enter' && buscar()}
            aria-invalid={error ? true : undefined} aria-describedby={error ? 'mi-email-error' : undefined} />
          <div role="alert">{error && <ErrorCampo id="mi-email-error">{error}</ErrorCampo>}</div>
        </div>
        <div className="min-w-0 flex-[1_1_9rem]">
          <label htmlFor="mi-codigo" className="etiqueta">Código <span className="font-normal text-tinta-suave">(opcional)</span></label>
          <input id="mi-codigo" className="campo num uppercase" value={codigo} autoComplete="off" aria-describedby="mi-codigo-ayuda"
            onChange={(e) => setCodigo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && buscar()} />
          <p id="mi-codigo-ayuda" className="ayuda">Está en la confirmación: I- y cuatro cifras.</p>
        </div>
        <button type="button" className="btn btn-primario mt-8" onClick={buscar}>Buscar</button>
      </div>

      <div role="status" aria-live="polite" className="mt-6">
        {busqueda && resultados.length === 0 && (
          <p className="max-w-2xl border-2 border-tinta bg-papel-2 p-4">
            <strong>No encontramos ninguna inscripción con esos datos.</strong> Revisa el email y el código.
            Si no tienes el código, busca solo con el email. Si aun así no aparece, llama a la academia al 600 000 000.
          </p>
        )}
        {busqueda && resultados.length > 0 && (
          <p className="mb-3 font-bold">{resultados.length === 1 ? '1 inscripción' : `${resultados.length} inscripciones`} para {busqueda.email}</p>
        )}
      </div>
      <ul className="grid max-w-3xl gap-6">
        {resultados.map((i) => (
          <Tarjeta key={i.id} ins={i} academia={academia} hecho={hecho?.codigo === i.codigo ? hecho : null}
            onHecho={(texto) => setHecho({ codigo: i.codigo, texto, vez: Date.now() })} />
        ))}
      </ul>
    </Seccion>
  );
}

const ESTADO: Record<Inscripcion['estado'], string> = { confirmada: 'Con plaza', en_espera: 'En lista de espera', cancelada: 'Cancelada' };

/** Lo último que le ha pasado a la inscripción, para que la familia entienda su estado. */
function ultimoCambio(academia: Academia, ins: Inscripcion): string | null {
  const ev = [...academia.estado.eventos].reverse()
    .find((e) => e.inscripcionId === ins.id && (e.tipo === 'promovida' || e.tipo === 'cancelada' || e.tipo === 'cambio_grupo'));
  if (!ev) return null;
  // shortcut: fecha del instante en UTC; puede salir un día antes cerca de medianoche.
  const dia = fechaCorta(ev.fecha);
  if (ev.tipo === 'promovida') return `Salió de la lista de espera y tiene plaza desde el ${dia}.`;
  if (ev.tipo === 'cancelada') return `Cancelada el ${dia}.`;
  return `Cambió de grupo el ${dia}.`;
}

function Tarjeta({ ins, academia, hecho, onHecho }: { ins: Inscripcion; academia: Academia; hecho: Hecho | null; onHecho: (m: string) => void }) {
  const { estado } = academia;
  const [modo, setModo] = useState<'nada' | 'cambiar' | 'cancelar'>('nada');
  const [destino, setDestino] = useState('');
  const [error, setError] = useState<string | null>(null);
  // Revisión e id del comando fijados al abrir la acción: así se detecta un cambio hecho en otra pestaña.
  const [accion, setAccion] = useState<{ id: string; revision: number } | null>(null);
  const nombres = nombresVigentes(estado, ins.id);
  const taller = tallerDeGrupo(ins.grupoId);
  const grupo = grupoPorId(ins.grupoId)!;
  const puesto = puestoEspera(estado, ins.id);
  const cambio = ultimoCambio(academia, ins);
  const aviso = useRef<HTMLParagraphElement>(null);

  // Tras una acción, el foco va al resultado, dentro de la tarjeta.
  useEffect(() => { if (hecho) aviso.current?.focus(); }, [hecho]);

  function abrir(m: 'cambiar' | 'cancelar') {
    setModo(m); setError(null); setDestino('');
    setAccion({ id: nuevoId(), revision: ins.revision });
    requestAnimationFrame(() => document.getElementById(`${m}-${ins.id}`)?.focus());
  }
  // Sin hacer nada: el foco vuelve al botón que abrió el panel.
  function cerrar(volverA?: 'cambiar' | 'cancelar') {
    setModo('nada'); setAccion(null); setError(null);
    if (volverA) requestAnimationFrame(() => document.getElementById(`abrir-${volverA}-${ins.id}`)?.focus());
  }
  function fallo(mensaje: string, campo: string) {
    setError(mensaje);
    document.getElementById(campo)?.focus();
  }

  function cancelar() {
    if (!accion) return;
    const r = academia.ejecutarComando({ tipo: 'cancelar', id: accion.id, inscripcionId: ins.id, revision: accion.revision });
    if (!r.ok) return fallo(r.mensaje, `cancelar-${ins.id}`);
    cerrar();
    // No se nombra a la otra familia: a quien cancela no le hace falta su código.
    onHecho(`${ins.codigo} cancelada.${r.efecto.promovida ? ' Tu plaza pasa a la primera familia de la lista de espera.' : ''}`);
  }
  function cambiar() {
    if (!accion) return;
    if (!destino) return fallo('Elige el grupo nuevo.', `cambiar-${ins.id}`);
    const r = academia.ejecutarComando({ tipo: 'cambiar_grupo', id: accion.id, inscripcionId: ins.id, revision: accion.revision, grupoDestino: destino });
    if (!r.ok) return fallo(r.mensaje, `cambiar-${ins.id}`);
    cerrar();
    onHecho(`${ins.codigo} ahora está en ${nombreGrupo(destino)}.${r.efecto.promovida ? ' Su plaza anterior pasa a la primera familia de la lista de espera.' : ''}`);
  }

  // Grupos a los que se puede pasar: con plaza y edad compatible. El resto sale desactivado con el motivo.
  // El dominio vuelve a comprobarlo todo al confirmar (plazas, edad y duplicados).
  const opciones = CATALOGO.grupos.filter((g) => g.id !== ins.grupoId).map((g) => {
    const t = tallerDeGrupo(g.id);
    const motivo = ins.alumno.edad < t.edadMin || ins.alumno.edad > t.edadMax ? `solo de ${t.edadMin} a ${t.edadMax} años`
      : plazasLibres(estado, g.id) <= 0 ? textoPlazas(estado, g.id) : null;
    return { g, t, motivo };
  });

  return (
    <li data-taller={taller.id} data-codigo={ins.codigo} className="border-[3px] border-tinta">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b-2 border-tinta px-4 py-3">
        <p className="num text-[1.5rem] font-bold">{ins.codigo}</p>
        <p className={`font-bold ${ins.estado === 'cancelada' ? 'text-tinta-suave' : ''}`}>
          {ESTADO[ins.estado]}{puesto ? ` · puesto ${puesto}` : ''}
        </p>
      </div>
      {hecho && (
        <p ref={aviso} tabIndex={-1} key={hecho.vez} className="flex items-start gap-2 border-b-2 border-ok bg-ok-fondo px-4 py-3 font-bold">
          <IconoCheck className="mt-0.5 shrink-0" />{hecho.texto}
        </p>
      )}
      <div className="grid gap-4 px-4 py-4 sm:grid-cols-[1fr_auto]">
        <div>
          {/* El trazo aquí no habla de plazas: solo marca el taller. */}
          <p className={`text-[1.125rem] font-bold ${ins.estado === 'cancelada' ? 'text-tinta-suave' : ''}`}>
            <span className="rotulo" data-plazas="neutro">{taller.nombre}</span>
          </p>
          <p className="num mt-1">{etiquetaDias(grupo)}, {grupo.inicio}–{grupo.fin}</p>
          {cambio && <p className="mt-1 text-[0.95rem] text-tinta-suave">{cambio}</p>}
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-[0.95rem]">
            <dt className="font-bold">Alumno/a</dt><dd>{nombres.alumno}, {ins.alumno.edad} años</dd>
            <dt className="font-bold">Tutor/a</dt><dd>{nombres.tutor}</dd>
            <dt className="font-bold">Email</dt><dd className="break-all">{ins.tutor.email}</dd>
            <dt className="font-bold">Recogida</dt><dd>{ins.recogeNombre ? `Le recoge ${ins.recogeNombre}` : 'Le recoge su tutor/a'}</dd>
            <dt className="font-bold">Fotos</dt><dd>{ins.autorizaFotos ? 'Autorizadas' : 'No autorizadas'}</dd>
            {ins.comentario && <><dt className="font-bold">Comentario</dt><dd>{ins.comentario}</dd></>}
          </dl>
        </div>
        <Semana grupoId={ins.grupoId} activa={ins.estado !== 'cancelada'} />
      </div>

      {ins.estado !== 'cancelada' && (
        <div className="border-t-2 border-tinta px-4 py-3">
          {modo === 'nada' && (
            <div className="flex flex-wrap gap-3">
              <button id={`abrir-cambiar-${ins.id}`} type="button" className="btn btn-secundario" onClick={() => abrir('cambiar')}>Cambiar de grupo</button>
              <button id={`abrir-cancelar-${ins.id}`} type="button" className="btn btn-secundario" onClick={() => abrir('cancelar')}>Cancelar inscripción</button>
            </div>
          )}
          {modo === 'cambiar' && (
            <div onKeyDown={(e) => e.key === 'Escape' && cerrar('cambiar')}>
              <label htmlFor={`cambiar-${ins.id}`} className="etiqueta">Nuevo grupo para {ins.codigo}</label>
              <select id={`cambiar-${ins.id}`} className="campo" value={destino} onChange={(e) => { setDestino(e.target.value); setError(null); }}
                aria-describedby={`cambiar-${ins.id}-ayuda${error ? ` cambiar-${ins.id}-error` : ''}`} aria-invalid={error ? true : undefined}>
                <option value="">Elige un grupo</option>
                {opciones.map(({ g, t, motivo }) => (
                  <option key={g.id} value={g.id} disabled={motivo !== null}>
                    {t.nombre} · {etiquetaDias(g)}, {g.inicio} · {motivo ?? textoPlazas(estado, g.id)}
                  </option>
                ))}
              </select>
              {destino && <p className="num mt-1 font-bold">{nombreGrupo(destino)} · {textoPlazas(estado, destino)}</p>}
              <p id={`cambiar-${ins.id}-ayuda`} className="ayuda">Solo puedes pasar a un grupo con plaza libre. El cambio se hace entero o no se hace.</p>
              <div role="alert">{error && <ErrorCampo id={`cambiar-${ins.id}-error`}>{error}</ErrorCampo>}</div>
              <div className="mt-3 flex flex-wrap gap-3">
                <button type="button" className="btn btn-primario" onClick={cambiar}>Confirmar cambio</button>
                <button type="button" className="btn btn-secundario" onClick={() => cerrar('cambiar')}>No cambiar</button>
              </div>
            </div>
          )}
          {modo === 'cancelar' && (
            <div role="group" aria-labelledby={`cancelar-${ins.id}`} aria-describedby={error ? `cancelar-${ins.id}-error` : undefined}
              onKeyDown={(e) => e.key === 'Escape' && cerrar('cancelar')}>
              <p id={`cancelar-${ins.id}`} tabIndex={-1} className="flex items-start gap-2 font-bold">
                <IconoAlerta className="mt-0.5 shrink-0" />
                ¿Cancelar {ins.codigo}?{ins.estado === 'confirmada' ? ' Su plaza pasará a la primera familia en espera, si la hay.' : ' Saldrá de la lista de espera.'} No se puede deshacer.
              </p>
              <div role="alert">{error && <ErrorCampo id={`cancelar-${ins.id}-error`}>{error}</ErrorCampo>}</div>
              <div className="mt-3 flex flex-wrap gap-3">
                <button type="button" className="btn btn-secundario" onClick={() => cerrar('cancelar')}>No, mantenerla</button>
                <button type="button" className="btn btn-peligro" onClick={cancelar}>Sí, cancelar {ins.codigo}</button>
              </div>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

/** Su casilla en el horario: los días del grupo marcados con el fluorescente del taller. */
function Semana({ grupoId, activa }: { grupoId: string; activa: boolean }) {
  const g = grupoPorId(grupoId)!;
  return (
    <div>
      <p className="mb-1 text-[0.95rem] font-bold">En el horario</p>
      <ol className="flex gap-1" aria-label={`Días: ${etiquetaDias(g)}`}>
        {DIAS.map((d) => {
          const si = g.dias.includes(d);
          return (
            <li key={d} title={NOMBRE_DIA[d]}
              className={`num flex size-9 items-center justify-center rounded-[3px] border-2 text-[0.875rem] font-bold ${si ? (activa ? 'border-tinta bg-[var(--fluor)]' : 'border-tinta bg-[var(--fluor-suave)] line-through') : 'border-filete text-tinta-suave'}`}>
              <span aria-hidden="true">{NOMBRE_DIA[d].slice(0, 1) === 'M' && d === 'miercoles' ? 'X' : NOMBRE_DIA[d][0]}</span>
              <span className="sr-only">{NOMBRE_DIA[d]}{si ? '' : ' (no)'}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
