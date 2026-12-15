import { useEffect, useState } from 'react';
import type { Academia } from '../app/useAcademia';
import { nuevoId } from '../app/contexto';
import { CATALOGO, DIAS, NOMBRE_DIA, etiquetaDias, grupoPorId, nombreGrupo, tallerDeGrupo } from '../domain/catalogo';
import { plazasLibres, puestoEspera } from '../domain/calculos';
import { nombresVigentes } from '../domain/historial';
import type { Inscripcion } from '../domain/tipos';
import { EMAIL } from '../domain/validacion';
import { IconoAlerta, IconoCheck } from '../ui/Iconos';
import { ErrorCampo, Rotulo, Seccion, textoPlazas } from '../ui/comun';

interface Busqueda { email: string; codigo: string }

export function MisInscripciones({ academia, consulta }: { academia: Academia; consulta: (Busqueda & { vez: number }) | null }) {
  const [email, setEmail] = useState('');
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState<Busqueda | null>(null);
  const [mensaje, setMensaje] = useState<string | null>(null);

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
    if (!e) return setError('Escribe el email con el que hiciste la inscripción.');
    if (!EMAIL.test(e)) return setError('Revisa el email: debe tener la forma nombre@dominio.es.');
    setError(null);
    setMensaje(null);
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
            onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && buscar()}
            aria-invalid={error ? true : undefined} aria-describedby={error ? 'mi-email-error' : undefined} />
          {error && <ErrorCampo id="mi-email-error">{error}</ErrorCampo>}
        </div>
        <div className="min-w-0 flex-[1_1_9rem]">
          <label htmlFor="mi-codigo" className="etiqueta">Código <span className="font-normal text-tinta-suave">(opcional)</span></label>
          <input id="mi-codigo" className="campo num uppercase" placeholder="I-0001" value={codigo} autoComplete="off"
            onChange={(e) => setCodigo(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && buscar()} />
        </div>
        <button type="button" className="btn btn-primario mt-8" onClick={buscar}>Buscar</button>
      </div>

      <div role="status" aria-live="polite" className="mt-6">
        {mensaje && <p className="mb-4 flex items-start gap-2 border-2 border-ok bg-ok-fondo p-3 font-bold"><IconoCheck className="mt-0.5 shrink-0" />{mensaje}</p>}
        {busqueda && resultados.length === 0 && (
          <p className="max-w-2xl border-2 border-tinta bg-papel-2 p-4">
            <strong>No encontramos ninguna inscripción con esos datos.</strong> Revisa el email y, si lo has escrito, el código (por ejemplo, I-0016).
          </p>
        )}
        {busqueda && resultados.length > 0 && (
          <p className="mb-3 font-bold">{resultados.length === 1 ? '1 inscripción' : `${resultados.length} inscripciones`} para {busqueda.email}</p>
        )}
      </div>
      <ul className="grid max-w-3xl gap-6">
        {resultados.map((i) => <Tarjeta key={i.id} ins={i} academia={academia} onHecho={setMensaje} />)}
      </ul>
    </Seccion>
  );
}

const ESTADO: Record<Inscripcion['estado'], string> = { confirmada: 'Con plaza', en_espera: 'En lista de espera', cancelada: 'Cancelada' };

function Tarjeta({ ins, academia, onHecho }: { ins: Inscripcion; academia: Academia; onHecho: (m: string) => void }) {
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

  function abrir(m: 'cambiar' | 'cancelar') {
    setModo(m); setError(null); setDestino('');
    setAccion({ id: nuevoId(), revision: ins.revision });
    requestAnimationFrame(() => document.getElementById(`${m}-${ins.id}`)?.focus());
  }
  function cerrar() { setModo('nada'); setAccion(null); setError(null); }

  const codigoDe = (id?: string) => estado.inscripciones.find((x) => x.id === id)?.codigo;

  function cancelar() {
    if (!accion) return;
    const r = academia.ejecutarComando({ tipo: 'cancelar', id: accion.id, inscripcionId: ins.id, revision: accion.revision });
    if (!r.ok) return setError(r.mensaje);
    cerrar();
    const p = r.estado.inscripciones.find((x) => x.id === r.efecto.promovida)?.codigo;
    onHecho(`${ins.codigo} cancelada.${p ? ` La plaza pasa a ${p}, que estaba primera en la lista de espera.` : ''}`);
  }
  function cambiar() {
    if (!accion) return;
    if (!destino) return setError('Elige el grupo nuevo.');
    const r = academia.ejecutarComando({ tipo: 'cambiar_grupo', id: accion.id, inscripcionId: ins.id, revision: accion.revision, grupoDestino: destino });
    if (!r.ok) return setError(r.mensaje);
    cerrar();
    const p = r.estado.inscripciones.find((x) => x.id === r.efecto.promovida)?.codigo ?? codigoDe(r.efecto.promovida);
    onHecho(`${ins.codigo} ahora está en ${nombreGrupo(destino)}.${p ? ` Su plaza anterior pasa a ${p}.` : ''}`);
  }

  // Grupos a los que se puede pasar: con plaza y edad compatible. El resto se muestra desactivado con el motivo.
  const opciones = CATALOGO.grupos.filter((g) => g.id !== ins.grupoId).map((g) => {
    const t = tallerDeGrupo(g.id);
    const motivo = ins.alumno.edad < t.edadMin || ins.alumno.edad > t.edadMax ? `de ${t.edadMin} a ${t.edadMax} años`
      : plazasLibres(estado, g.id) <= 0 ? 'completo' : null;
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
      <div className="grid gap-4 px-4 py-4 sm:grid-cols-[1fr_auto]">
        <div>
          <p><Rotulo tallerId={taller.id} plazas={ins.estado === 'cancelada' ? 'completo' : 'libre'} className="text-[1.125rem]">{taller.nombre}</Rotulo></p>
          <p className="num mt-1">{etiquetaDias(grupo)}, {grupo.inicio}–{grupo.fin}</p>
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
              <button type="button" className="btn btn-secundario" onClick={() => abrir('cambiar')}>Cambiar de grupo</button>
              <button type="button" className="btn btn-secundario" onClick={() => abrir('cancelar')}>Cancelar inscripción</button>
            </div>
          )}
          {modo === 'cambiar' && (
            <div>
              <label htmlFor={`cambiar-${ins.id}`} className="etiqueta">Nuevo grupo para {ins.codigo}</label>
              <select id={`cambiar-${ins.id}`} className="campo" value={destino} onChange={(e) => { setDestino(e.target.value); setError(null); }}
                aria-describedby={`cambiar-${ins.id}-ayuda${error ? ` cambiar-${ins.id}-error` : ''}`} aria-invalid={error ? true : undefined}>
                <option value="">Elige un grupo</option>
                {opciones.map(({ g, t, motivo }) => (
                  <option key={g.id} value={g.id} disabled={motivo === 'de ' + t.edadMin + ' a ' + t.edadMax + ' años'}>
                    {t.nombre} · {etiquetaDias(g)}, {g.inicio} · {motivo ?? textoPlazas(estado, g.id)}
                  </option>
                ))}
              </select>
              <p id={`cambiar-${ins.id}-ayuda`} className="ayuda">Solo puedes pasar a un grupo con plaza libre. El cambio se hace entero o no se hace.</p>
              {error && <ErrorCampo id={`cambiar-${ins.id}-error`}>{error}</ErrorCampo>}
              <div className="mt-3 flex flex-wrap gap-3">
                <button type="button" className="btn btn-primario" onClick={cambiar}>Confirmar cambio</button>
                <button type="button" className="btn btn-secundario" onClick={cerrar}>No cambiar</button>
              </div>
            </div>
          )}
          {modo === 'cancelar' && (
            <div role="group" aria-labelledby={`cancelar-${ins.id}`}>
              <p id={`cancelar-${ins.id}`} tabIndex={-1} className="flex items-start gap-2 font-bold">
                <IconoAlerta className="mt-0.5 shrink-0" />
                ¿Cancelar {ins.codigo}?{ins.estado === 'confirmada' ? ' Su plaza pasará a la primera familia en espera, si la hay.' : ' Saldrá de la lista de espera.'} No se puede deshacer.
              </p>
              {error && <ErrorCampo id={`cancelar-${ins.id}-error`}>{error}</ErrorCampo>}
              <div className="mt-3 flex flex-wrap gap-3">
                <button type="button" className="btn btn-peligro" onClick={cancelar}>Sí, cancelar</button>
                <button type="button" className="btn btn-secundario" onClick={cerrar}>No</button>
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
      <p className="num mt-1 text-[0.95rem] text-tinta-suave">{g.inicio}–{g.fin}</p>
    </div>
  );
}
