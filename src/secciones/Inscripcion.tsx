import { useEffect, useRef, useState, type ClipboardEvent, type ReactNode } from 'react';
import type { Academia } from '../app/useAcademia';
import { nuevoId } from '../app/contexto';
import { CATALOGO, etiquetaDias, formatoPrecio, grupoPorId, nombreGrupo, tallerDeGrupo } from '../domain/catalogo';
import { estadoPlazas, listaEspera, plazasLibres } from '../domain/calculos';
import { dentroDePlazo, fechaCorta } from '../domain/fechas';
import type { DatosInscripcion, EfectoComando, ErroresDatos } from '../domain/tipos';
import {
  MAX_COMENTARIO, MENSAJE_DOCUMENTO_QUITADO, contieneDocumento, datosVacios, quitarDocumentos, validarDatos,
} from '../domain/validacion';
import { IconoAlerta, IconoCheck, IconoCopiar, IconoFlechaIzq } from '../ui/Iconos';
import { ErrorCampo, Rotulo, Seccion, datosGrupo, textoPlazas } from '../ui/comun';

type Campo = keyof DatosInscripcion;
type Paso = 'datos' | 'revision' | 'listo';

const ID: Record<Campo, string> = {
  grupoId: 'f-grupo', alumnoNombre: 'f-alumno', edad: 'f-edad', tutorNombre: 'f-tutor', email: 'f-email',
  autorizaFotos: 'f-fotos', recogeOtra: 'f-recoge', recogeNombre: 'f-recoge-nombre', comentario: 'f-comentario',
  sinDatosSalud: 'f-salud',
};
const ORDEN: Campo[] = ['grupoId', 'alumnoNombre', 'edad', 'tutorNombre', 'email', 'autorizaFotos', 'recogeOtra', 'recogeNombre', 'comentario', 'sinDatosSalud'];
const ETIQUETA: Record<Campo, string> = {
  grupoId: 'Grupo', alumnoNombre: 'Nombre del niño o la niña', edad: 'Edad', tutorNombre: 'Tu nombre', email: 'Tu email',
  autorizaFotos: 'Fotos', recogeOtra: 'Recogida', recogeNombre: 'Nombre de quien recoge', comentario: 'Comentario',
  sinDatosSalud: 'Datos de salud',
};

/** Vuelve al horario, al botón visible de ese grupo. */
function verEnHorario(grupoId: string) {
  const boton = [...document.querySelectorAll<HTMLElement>(`#horario [data-grupo="${grupoId}"]`)].find((b) => b.offsetParent !== null);
  boton?.scrollIntoView({ block: 'center' });
  boton?.focus({ preventScroll: true });
}

const enfocar = (id: string) => requestAnimationFrame(() => document.getElementById(id)?.focus());

interface Props {
  academia: Academia;
  grupoPedido: { grupoId: string; vez: number };
  onVerInscripcion: (email: string, codigo: string) => void;
}

export function Inscripcion({ academia, grupoPedido, onVerInscripcion }: Props) {
  const { estado, ctx, ejecutarComando } = academia;
  const [paso, setPaso] = useState<Paso>('datos');
  const [datos, setDatos] = useState<DatosInscripcion>(datosVacios);
  const [idTemporal, setIdTemporal] = useState(nuevoId);
  const [actualizado, setActualizado] = useState(() => ctx.ahora().toISOString());
  const [tocados, setTocados] = useState<Set<Campo>>(new Set());
  // Veces que se ha pulsado «Revisar»: los errores se enseñan tras el primer intento.
  const [intento, setIntento] = useState(0);
  const [reveladoEn, setReveladoEn] = useState(0);
  const [resumen, setResumen] = useState(0);
  const [desdeRevision, setDesdeRevision] = useState(false);
  const [erroresServidor, setErroresServidor] = useState<ErroresDatos>({});
  const [avisoDni, setAvisoDni] = useState(false);
  const [comandoId, setComandoId] = useState<string | null>(null);
  const [errorEnvio, setErrorEnvio] = useState<string | null>(null);
  const [efecto, setEfecto] = useState<EfectoComando | null>(null);
  const [anuncio, setAnuncio] = useState('');
  const titulo = useRef<HTMLHeadingElement>(null);
  const montado = useRef(false);

  // Al tocar un grupo del horario o de Talleres: se elige y se vuelve a «Datos».
  useEffect(() => {
    if (!grupoPedido.vez) return;
    if (paso === 'listo') nuevaInscripcion();
    setPaso('datos');
    setDatos((d) => ({ ...d, grupoId: grupoPedido.grupoId }));
    setErrorEnvio(null);
    setAnuncio(`Has elegido ${nombreGrupo(grupoPedido.grupoId)}.`);
    enfocar(datos.alumnoNombre ? ID.edad : ID.alumnoNombre);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [grupoPedido.vez]);

  useEffect(() => {
    if (!montado.current) { montado.current = true; return; }
    if (paso !== 'datos') titulo.current?.focus();
  }, [paso]);

  // Los errores del servidor solo cuentan mientras existan (cambiar un campo borra su clave).
  const errores: ErroresDatos = { ...validarDatos(datos), ...erroresServidor };
  const mostrar = (c: Campo) =>
    tocados.has(c) || (c === 'recogeNombre' ? intento > reveladoEn : intento > 0);
  const visible = (c: Campo) =>
    (mostrar(c) ? errores[c] : undefined) ?? (c === 'comentario' && avisoDni ? MENSAJE_DOCUMENTO_QUITADO : undefined);

  function cambiar<K extends Campo>(campo: K, valor: DatosInscripcion[K]) {
    setDatos((d) => {
      const n = { ...d, [campo]: valor };
      // Al desmarcar «Le recogerá otra persona» el nombre se borra y no se guarda.
      if (campo === 'recogeOtra' && !valor) n.recogeNombre = '';
      return n;
    });
    if (campo === 'recogeOtra' && valor) {
      setReveladoEn(intento);
      setTocados((t) => { const n = new Set(t); n.delete('recogeNombre'); return n; });
    }
    setErroresServidor((e) => {
      const { [campo]: _quitado, ...resto } = e;
      return resto;
    });
    setActualizado(ctx.ahora().toISOString());
  }
  const tocar = (c: Campo) => setTocados((t) => new Set(t).add(c));

  // Al escribir: si una tecla completa un DNI o NIE, esa tecla no entra. Si llega un trozo de texto
  // (dictado, autocorrector, arrastrar), se quita solo el documento y se conserva lo demás.
  function cambiarComentario(valor: string) {
    if (!contieneDocumento(valor)) {
      setAvisoDni(false);
      cambiar('comentario', valor.slice(0, MAX_COMENTARIO));
      return;
    }
    setAvisoDni(true);
    const limpio = quitarDocumentos(valor);
    if (limpio.length < datos.comentario.length) return;
    cambiar('comentario', limpio.slice(0, MAX_COMENTARIO));
  }
  // Al pegar: el documento no llega a entrar; se pega el resto del texto.
  function pegarComentario(e: ClipboardEvent<HTMLTextAreaElement>) {
    const t = e.currentTarget;
    const pegado = e.clipboardData.getData('text');
    if (!contieneDocumento(t.value.slice(0, t.selectionStart) + pegado + t.value.slice(t.selectionEnd))) return;
    e.preventDefault();
    setAvisoDni(true);
    const limpio = quitarDocumentos(pegado);
    const nuevo = t.value.slice(0, t.selectionStart) + limpio + t.value.slice(t.selectionEnd);
    if (!contieneDocumento(nuevo)) cambiar('comentario', nuevo.slice(0, MAX_COMENTARIO));
  }

  function revisar() {
    setIntento((n) => n + 1);
    const errs = { ...validarDatos(datos), ...erroresServidor };
    const primero = ORDEN.find((c) => errs[c]);
    setResumen(ORDEN.filter((c) => errs[c]).length);
    if (primero) { enfocar(ID[primero]); return; }
    setDesdeRevision(false);
    setComandoId(nuevoId()); // el id se crea al pasar a la revisión: doble clic = una sola inscripción
    setErrorEnvio(null);
    setPaso('revision');
  }

  function confirmar() {
    if (!comandoId) return;
    const r = ejecutarComando({
      tipo: 'confirmar', id: comandoId,
      borrador: { idTemporal, versionCatalogo: CATALOGO.version, actualizado, datos },
    });
    if (r.ok) { setEfecto(r.efecto); setPaso('listo'); return; }
    if (r.errores) {
      setErroresServidor(r.errores);
      setIntento((n) => n + 1);
      setResumen(ORDEN.filter((c) => r.errores![c]).length);
      setPaso('datos');
      const primero = ORDEN.find((c) => r.errores![c]);
      if (primero) enfocar(ID[primero]);
      return;
    }
    setErrorEnvio(r.mensaje);
  }

  function nuevaInscripcion() {
    setDatos(datosVacios()); setIdTemporal(nuevoId()); setTocados(new Set()); setIntento(0); setReveladoEn(0); setResumen(0); setDesdeRevision(false);
    setErroresServidor({}); setAvisoDni(false); setComandoId(null); setErrorEnvio(null); setEfecto(null);
    setPaso('datos');
  }

  function volverACampo(c: Campo) {
    setPaso('datos');
    setDesdeRevision(true);
    enfocar(ID[c]);
  }
  function volver() {
    setPaso('datos');
    enfocar('btn-revisar');
  }

  const totalErrores = ORDEN.filter((c) => errores[c]).length;

  return (
    <Seccion id="inscripcion" titulo="Inscripción" entradilla="Tres pasos: tus datos, una revisión y listo. Nada se guarda hasta que confirmas.">
      <Pasos paso={paso} />
      <div className="mt-6 max-w-2xl">
        {paso === 'datos' && (
          <div>
            <p role="status" className="sr-only">{anuncio}</p>
            {desdeRevision && (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-2 border-tinta bg-papel-2 p-3">
                <p>Cuando acabes el cambio, vuelve a la revisión.</p>
                <button type="button" className="btn btn-secundario" onClick={revisar}>Volver a la revisión</button>
              </div>
            )}
            {intento > 0 && totalErrores > 0 && (
              <div className="mb-6 border-2 border-error bg-error-fondo p-4">
                {/* Solo se anuncia al pulsar «Revisar», no con cada tecla. */}
                <p role="alert" className="flex items-center gap-2 font-bold text-error"><IconoAlerta />{resumen > 0 ? `Revisa ${resumen === 1 ? 'un campo' : `${resumen} campos`} antes de seguir:` : 'Revisa estos campos:'}</p>
                <ul className="mt-2 list-disc pl-6">
                  {ORDEN.filter((c) => errores[c]).map((c) => (
                    <li key={c}><a href={`#${ID[c]}`} onClick={(e) => { e.preventDefault(); enfocar(ID[c]); }} className="inline-block py-1 font-bold underline">{ETIQUETA[c]}</a>: {errores[c]}</li>
                  ))}
                </ul>
              </div>
            )}

            <Grupo titulo="Grupo y alumno o alumna">
              <CampoSelect datos={datos} error={visible('grupoId')} onChange={(v) => cambiar('grupoId', v)} onBlur={() => tocar('grupoId')} estado={estado} />
              <CampoTexto campo="alumnoNombre" etiqueta="Nombre del niño o la niña" valor={datos.alumnoNombre} error={visible('alumnoNombre')}
                onChange={(v) => cambiar('alumnoNombre', v)} onBlur={() => tocar('alumnoNombre')} autoComplete="off" />
              <CampoTexto campo="edad" etiqueta="Edad" valor={datos.edad} error={visible('edad')} inputMode="numeric" ancho="w-28"
                ayuda={datos.grupoId ? `${tallerDeGrupo(datos.grupoId).nombre}: de ${tallerDeGrupo(datos.grupoId).edadMin} a ${tallerDeGrupo(datos.grupoId).edadMax} años.` : 'Años cumplidos.'}
                onChange={(v) => cambiar('edad', v)} onBlur={() => tocar('edad')} autoComplete="off" />
            </Grupo>

            <Grupo titulo="Tus datos">
              <CampoTexto campo="tutorNombre" etiqueta="Tu nombre" valor={datos.tutorNombre} error={visible('tutorNombre')}
                onChange={(v) => cambiar('tutorNombre', v)} onBlur={() => tocar('tutorNombre')} autoComplete="name" />
              <CampoTexto campo="email" etiqueta="Tu email" tipo="email" valor={datos.email} error={visible('email')}
                ayuda="Con este email y el código podrás consultar, cambiar o cancelar la inscripción."
                onChange={(v) => cambiar('email', v)} onBlur={() => tocar('email')} autoComplete="email" />
            </Grupo>

            <Grupo titulo="Permisos y recogida">
              <Casilla campo="autorizaFotos" etiqueta="Autorizo fotos en las actividades (opcional)" marcada={datos.autorizaFotos} onChange={(v) => cambiar('autorizaFotos', v)} />
              <Casilla campo="recogeOtra" etiqueta="Le recogerá otra persona" marcada={datos.recogeOtra} onChange={(v) => cambiar('recogeOtra', v)} />
              {datos.recogeOtra && (
                <div className="ml-9">
                  <CampoTexto campo="recogeNombre" etiqueta="Nombre de quien recoge" valor={datos.recogeNombre} error={visible('recogeNombre')}
                    onChange={(v) => cambiar('recogeNombre', v)} onBlur={() => tocar('recogeNombre')} autoComplete="off" />
                </div>
              )}
            </Grupo>

            <Grupo titulo="Comentario">
              <div className="mb-5">
                <label htmlFor={ID.comentario} className="etiqueta">Comentario para el profesorado (opcional)</label>
                <textarea id={ID.comentario} className="campo min-h-28" rows={4} value={datos.comentario} maxLength={MAX_COMENTARIO}
                  aria-invalid={visible('comentario') ? true : undefined}
                  aria-describedby={`${ID.comentario}-ayuda ${ID.comentario}-contador${visible('comentario') ? ` ${ID.comentario}-error` : ''}`}
                  onChange={(e) => cambiarComentario(e.target.value)} onPaste={pegarComentario} onBlur={() => tocar('comentario')} />
                <div className="mt-1 flex justify-between gap-4">
                  <p id={`${ID.comentario}-ayuda`} className="ayuda mt-0">Sin DNI, NIE, diagnósticos ni datos de salud.</p>
                  <p id={`${ID.comentario}-contador`} className="ayuda num mt-0 shrink-0">{datos.comentario.length}/{MAX_COMENTARIO}</p>
                </div>
                <div aria-live="polite">{visible('comentario') && <ErrorCampo id={`${ID.comentario}-error`}>{visible('comentario')}</ErrorCampo>}</div>
              </div>
              <Casilla campo="sinDatosSalud" etiqueta="No he incluido diagnósticos ni datos de salud" marcada={datos.sinDatosSalud}
                error={visible('sinDatosSalud')} onChange={(v) => { cambiar('sinDatosSalud', v); tocar('sinDatosSalud'); }} />
            </Grupo>

            <button id="btn-revisar" type="button" className="btn btn-primario mt-2" onClick={revisar}>{desdeRevision ? 'Volver a la revisión' : 'Revisar inscripción'}</button>
          </div>
        )}

        {paso === 'revision' && (
          <div>
            <h3 ref={titulo} tabIndex={-1} className="text-[1.375rem] font-bold">Revisa tu inscripción</h3>
            <PrevisionPlaza grupoId={datos.grupoId} academia={academia} />
            <dl className="mt-4 border-t-2 border-tinta">
              <Fila etiqueta="Grupo" campo="grupoId" onCambiar={volverACampo}>
                <Rotulo grupoId={datos.grupoId} plazas={estadoPlazas(estado, datos.grupoId)}>{tallerDeGrupo(datos.grupoId).nombre}</Rotulo>
                <span className="num block">{etiquetaDias(grupoPorId(datos.grupoId)!)}, <span className="whitespace-nowrap">{grupoPorId(datos.grupoId)!.inicio}–{grupoPorId(datos.grupoId)!.fin}</span> · <span className="whitespace-nowrap">{formatoPrecio(tallerDeGrupo(datos.grupoId).precioMensual)}</span></span>
              </Fila>
              <Fila etiqueta="Niño o niña" campo="alumnoNombre" onCambiar={volverACampo}>{datos.alumnoNombre.trim()}</Fila>
              <Fila etiqueta="Edad" campo="edad" onCambiar={volverACampo}>{datos.edad.trim()} años</Fila>
              <Fila etiqueta="Tu nombre" campo="tutorNombre" onCambiar={volverACampo}>{datos.tutorNombre.trim()}</Fila>
              <Fila etiqueta="Tu email" campo="email" onCambiar={volverACampo}><span className="break-all">{datos.email.trim()}</span></Fila>
              <Fila etiqueta="Fotos" campo="autorizaFotos" onCambiar={volverACampo}>{datos.autorizaFotos ? 'Autorizadas' : 'No autorizadas'}</Fila>
              <Fila etiqueta="Recogida" campo="recogeOtra" onCambiar={volverACampo}>{datos.recogeOtra ? `Le recoge ${datos.recogeNombre.trim()}` : 'Le recoges tú'}</Fila>
              <Fila etiqueta="Comentario" campo="comentario" onCambiar={volverACampo}>{datos.comentario.trim() || <span className="text-tinta-suave">Sin comentario</span>}</Fila>
              <Fila etiqueta="Datos de salud">No has incluido ninguno</Fila>
            </dl>
            {errorEnvio && (
              <div role="alert" className="mt-5 border-2 border-error bg-error-fondo p-4">
                <p className="flex items-start gap-2 font-bold text-error"><IconoAlerta className="mt-0.5 shrink-0" />{errorEnvio}</p>
                <p className="mt-1">Tu borrador sigue aquí, tal cual.</p>
              </div>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" className="btn btn-secundario" onClick={volver}><IconoFlechaIzq />Volver</button>
              <button type="button" className="btn btn-primario" onClick={confirmar}>{errorEnvio ? 'Reintentar' : 'Confirmar inscripción'}</button>
            </div>
          </div>
        )}

        {paso === 'listo' && efecto && (
          <Listo efecto={efecto} email={datos.email.trim()} alumno={datos.alumnoNombre.trim()} titulo={titulo} onOtra={nuevaInscripcion} onVer={onVerInscripcion} />
        )}
      </div>
    </Seccion>
  );
}

function Pasos({ paso }: { paso: Paso }) {
  const lista: [Paso, string][] = [['datos', 'Datos'], ['revision', 'Revisión'], ['listo', 'Listo']];
  const actual = lista.findIndex(([p]) => p === paso);
  return (
    <ol className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Pasos de la inscripción">
      {lista.map(([p, texto], i) => (
        <li key={p} aria-current={i === actual ? 'step' : undefined}
          className={`flex items-center gap-2 font-bold ${i === actual ? '' : 'text-tinta-suave'}`}>
          <span className={`num inline-flex size-8 items-center justify-center rounded-full border-2 ${i === actual ? 'border-tinta bg-tinta text-papel' : i < actual ? 'border-tinta' : 'border-filete'}`}>
            {i < actual ? <IconoCheck width={16} height={16} /> : i + 1}
          </span>
          {texto}
          {i < actual && <span className="sr-only">(hecho)</span>}
        </li>
      ))}
    </ol>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <fieldset className="mb-6 border-t-2 border-tinta pt-4">
      <legend className="pr-2 text-[1.125rem] font-bold">{titulo}</legend>
      {children}
    </fieldset>
  );
}

function CampoTexto({ campo, etiqueta, valor, error, ayuda, onChange, onBlur, tipo = 'text', inputMode, autoComplete, ancho = '' }: {
  campo: Campo; etiqueta: string; valor: string; error?: string; ayuda?: string; onChange: (v: string) => void; onBlur: () => void;
  tipo?: string; inputMode?: 'numeric' | 'email'; autoComplete?: string; ancho?: string;
}) {
  const id = ID[campo];
  const describe = [ayuda && `${id}-ayuda`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;
  return (
    <div className="mb-5">
      <label htmlFor={id} className="etiqueta">{etiqueta}</label>
      <input id={id} type={tipo} className={`campo ${ancho}`} value={valor} inputMode={inputMode} autoComplete={autoComplete}
        maxLength={tipo === 'email' ? 254 : 80}
        aria-invalid={error ? true : undefined} aria-describedby={describe}
        onChange={(e) => onChange(e.target.value)} onBlur={onBlur} />
      {ayuda && <p id={`${id}-ayuda`} className="ayuda">{ayuda}</p>}
      {error && <ErrorCampo id={`${id}-error`}>{error}</ErrorCampo>}
    </div>
  );
}

function CampoSelect({ datos, error, onChange, onBlur, estado }: {
  datos: DatosInscripcion; error?: string; onChange: (v: string) => void; onBlur: () => void; estado: Academia['estado'];
}) {
  const id = ID.grupoId;
  const elegido = datos.grupoId ? datosGrupo(estado, datos.grupoId) : null;
  return (
    <div className="mb-5">
      <label htmlFor={id} className="etiqueta">Grupo</label>
      <select id={id} className="campo" value={datos.grupoId} onChange={(e) => onChange(e.target.value)} onBlur={onBlur}
        aria-invalid={error ? true : undefined} aria-describedby={[elegido && `${id}-ayuda`, error && `${id}-error`].filter(Boolean).join(' ') || undefined}>
        <option value="">Elige un grupo</option>
        {CATALOGO.talleres.map((t) => (
          <optgroup key={t.id} label={`${t.nombre} (${t.edadMin}–${t.edadMax} años, ${formatoPrecio(t.precioMensual)})`}>
            {CATALOGO.grupos.filter((g) => g.tallerId === t.id).map((g) => (
              <option key={g.id} value={g.id}>{t.nombre} · {etiquetaDias(g)}, {g.inicio}–{g.fin} · {textoPlazas(estado, g.id)}</option>
            ))}
          </optgroup>
        ))}
      </select>
      {elegido && (
        <p id={`${id}-ayuda`} className="ayuda">
          <Rotulo tallerId={elegido.taller.id} plazas={elegido.estado}>{elegido.taller.nombre}</Rotulo>{' '}
          <span className="text-tinta">{elegido.texto}.</span>{' '}
          <button type="button" className="btn-texto text-tinta" onClick={() => verEnHorario(datos.grupoId)}>Ver en el horario</button>
        </p>
      )}
      {error && <ErrorCampo id={`${id}-error`}>{error}</ErrorCampo>}
    </div>
  );
}

function Casilla({ campo, etiqueta, marcada, onChange, error }: {
  campo: Campo; etiqueta: string; marcada: boolean; onChange: (v: boolean) => void; error?: string;
}) {
  const id = ID[campo];
  return (
    <div className="mb-3">
      <label htmlFor={id} className="flex min-h-11 cursor-pointer items-start gap-3 py-1">
        <input id={id} type="checkbox" checked={marcada} onChange={(e) => onChange(e.target.checked)}
          aria-invalid={error ? true : undefined} aria-describedby={error ? `${id}-error` : undefined}
          className="mt-0.5 size-6 shrink-0 cursor-pointer accent-[#1b1b1b]" />
        <span className="pt-0.5">{etiqueta}</span>
      </label>
      {error && <div className="ml-9"><ErrorCampo id={`${id}-error`}>{error}</ErrorCampo></div>}
    </div>
  );
}

function Fila({ etiqueta, campo, onCambiar, children }: { etiqueta: string; campo?: Campo; onCambiar?: (c: Campo) => void; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[1fr_auto] items-start gap-x-4 border-b border-filete py-2 sm:grid-cols-[11rem_1fr_auto]">
      <dt className="font-bold sm:pt-2.5">{etiqueta}</dt>
      <dd className="col-start-1 min-w-0 sm:col-start-2 sm:pt-2.5">{children}</dd>
      <dd className="col-start-2 row-span-2 row-start-1 sm:col-start-3 sm:row-span-1">
        {campo && onCambiar && <button type="button" className="btn-texto" onClick={() => onCambiar(campo)} aria-label={`Cambiar ${etiqueta.toLowerCase()}`}>Cambiar</button>}
      </dd>
    </div>
  );
}

function PrevisionPlaza({ grupoId, academia }: { grupoId: string; academia: Academia }) {
  const libres = plazasLibres(academia.estado, grupoId);
  const abierto = dentroDePlazo(academia.ctx.ahora());
  return (
    <div className="mt-3 border-2 border-tinta bg-papel-2 p-4">
      {!abierto ? (
        <p className="flex items-start gap-2 font-bold text-error"><IconoAlerta className="mt-0.5 shrink-0" />
          El plazo de inscripción es del {fechaCorta(CATALOGO.plazo.desde)} al {fechaCorta(CATALOGO.plazo.hasta)}: ahora no se puede confirmar.</p>
      ) : libres > 0 ? (
        <p><strong>Tendrás plaza.</strong> Quedan {libres === 1 ? '1 plaza' : `${libres} plazas`} en este grupo.</p>
      ) : (
        <p><strong>Este grupo está completo: quedarás en lista de espera, en el puesto {listaEspera(academia.estado, grupoId).length + 1}.</strong>{' '}
          Si se libera una plaza, se da por orden de lista, sin que tengas que hacer nada.</p>
      )}
    </div>
  );
}

function Listo({ efecto, email, alumno, titulo, onOtra, onVer }: {
  efecto: EfectoComando; email: string; alumno: string; titulo: React.RefObject<HTMLHeadingElement | null>; onOtra: () => void; onVer: (email: string, codigo: string) => void;
}) {
  const [copiado, setCopiado] = useState<'si' | 'no' | null>(null);
  const espera = efecto.estado === 'en_espera';
  async function copiar() {
    try {
      await navigator.clipboard.writeText(efecto.codigo);
      setCopiado('si');
    } catch {
      setCopiado('no');
    }
  }
  return (
    <div className="border-[3px] border-tinta p-5 sm:p-6" data-taller={tallerDeGrupo(efecto.grupoId).id}>
      <h3 ref={titulo} tabIndex={-1} className="flex items-center gap-2 text-[1.375rem] font-bold">
        <IconoCheck width={24} height={24} />{espera ? 'Estás en la lista de espera' : 'Inscripción confirmada'}
      </h3>
      <p role="status" className="sr-only">
        {espera ? `En lista de espera, puesto ${efecto.puestoEspera}.` : 'Inscripción confirmada.'} Código {efecto.codigo}.
      </p>
      <p className="mt-4 text-tinta-suave">Tu código</p>
      <p className="num text-[3rem] font-bold leading-none tracking-tight sm:text-[4rem]" data-codigo>
        <span className="rotulo" data-plazas="neutro">{efecto.codigo}</span>
      </p>
      <p className="mt-4 font-bold">{nombreGrupo(efecto.grupoId)}</p>
      <p className="mt-1">
        {espera
          ? <><strong>{alumno} está en el puesto {efecto.puestoEspera}</strong> de la lista de espera. Si se libera una plaza, se da por orden de lista.</>
          : <><strong>{alumno} tiene plaza.</strong></>}
      </p>
      <p className="mt-2 max-w-[60ch]">
        Guarda el código: con él y <span className="break-all">{email}</span> puedes consultar, cambiar o cancelar la inscripción.
        No te llegará ningún email, así que cópialo o anótalo.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" className="btn btn-primario" onClick={copiar}><IconoCopiar />Copiar código</button>
        <button type="button" className="btn btn-secundario" onClick={() => onVer(email, efecto.codigo)}>Ver en Mis inscripciones</button>
        <button type="button" className="btn btn-secundario" onClick={onOtra}>Hacer otra inscripción</button>
      </div>
      <p className="mt-2 min-h-6 text-[0.95rem]" aria-live="polite">
        {copiado === 'si' && 'Código copiado.'}
        {copiado === 'no' && `No hemos podido copiar: anota el código ${efecto.codigo}.`}
      </p>
    </div>
  );
}
