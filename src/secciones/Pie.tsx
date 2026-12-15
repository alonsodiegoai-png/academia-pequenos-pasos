import { useRef, useState } from 'react';
import type { Academia } from '../app/useAcademia';
import { exportarCopia, restaurarCopia } from '../domain/copia';
import { fechaCorta, fechaLocal } from '../domain/fechas';
import { IconoAlerta, IconoCheck, IconoCopiar, IconoDescargar, IconoInfo, IconoSubir } from '../ui/Iconos';
import { Revisor } from './Revisor';

// Autoría del portfolio: pendiente de nombre y enlace.
const AUTOR: { nombre: string; enlace: string } | null = null;

export function Pie({ academia }: { academia: Academia }) {
  const [revisorAbierto, setRevisorAbierto] = useState(false);
  return (
    <footer className="border-t-[3px] border-tinta bg-papel-2">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-10 sm:px-6 md:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="text-[1.375rem] font-bold">Academia Pequeños Pasos</h2>
          <address className="mt-2 not-italic">
            Calle del Almendro 14, 50008 Zaragoza<br />
            Teléfono <span className="num">600 000 000</span><br />
            hola@example.com<br />
            Atención: de lunes a viernes, de 16:00 a 19:30
          </address>
          <p className="mt-3 border-l-0 font-bold">Academia ficticia: los datos de contacto son inventados.</p>
          <p className="mt-3 text-tinta-suave">
            {AUTOR ? <>Proyecto de portfolio de <a href={AUTOR.enlace} className="font-bold text-tinta underline">{AUTOR.nombre}</a>.</> : 'Proyecto de ejemplo para portfolio.'}
          </p>
        </div>
        <CopiaDatos academia={academia} />
      </div>
      <div className="border-t-2 border-tinta">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-4 sm:px-6">
          <button type="button" className="btn btn-secundario" aria-expanded={revisorAbierto} aria-controls="modo-revisor"
            onClick={() => setRevisorAbierto((v) => !v)}>
            {revisorAbierto ? 'Cerrar el modo revisor' : 'Modo revisor'}
          </button>
          <span className="text-tinta-suave">Para comprobar las reglas por dentro.</span>
        </div>
        {revisorAbierto && <Revisor academia={academia} />}
      </div>
    </footer>
  );
}

function CopiaDatos({ academia }: { academia: Academia }) {
  const [estadoCopia, setEstadoCopia] = useState<{ tipo: 'ok' | 'info' | 'error'; texto: string; motivos?: string[] } | null>(null);
  // Copia válida pendiente de confirmar: restaurar sustituye todo, igual que restablecer.
  const [pendiente, setPendiente] = useState<{ contenido: string; n: number; exportada: string | null } | null>(null);
  const [texto, setTexto] = useState('');
  const [verTexto, setVerTexto] = useState(false);
  const archivo = useRef<HTMLInputElement>(null);
  const json = () => exportarCopia(academia.estado, academia.ctx.ahora());
  const inscripciones = (n: number) => `${n} ${n === 1 ? 'inscripción' : 'inscripciones'}`;

  async function copiar() {
    try {
      await navigator.clipboard.writeText(json());
      setEstadoCopia({ tipo: 'ok', texto: 'Copia guardada en el portapapeles.' });
    } catch {
      setTexto(json());
      setVerTexto(true);
      setEstadoCopia({ tipo: 'info', texto: 'Este navegador no deja copiar directamente: selecciona el texto del recuadro y cópialo.' });
      requestAnimationFrame(() => (document.getElementById('copia-texto') as HTMLTextAreaElement | null)?.select());
    }
  }
  function descargar() {
    const url = URL.createObjectURL(new Blob([json()], { type: 'application/json' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `pequenos-pasos-${fechaLocal(academia.ctx.ahora())}.json`;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    // Dentro de un iframe con sandbox la descarga puede bloquearse sin aviso: no prometemos nada.
    let enMarco = true;
    try { enMarco = window.top !== window.self; } catch { /* origen distinto: estamos en un marco */ }
    if (enMarco) {
      setTexto(json());
      setVerTexto(true);
      setEstadoCopia({ tipo: 'info', texto: 'Si no ves la descarga, copia el texto del recuadro: es la misma copia.' });
    } else setEstadoCopia({ tipo: 'ok', texto: 'Descarga iniciada.' });
  }
  // Primero se valida; si la copia es buena, se pide confirmación antes de sustituir nada.
  function restaurar(contenido: string) {
    const v = restaurarCopia(contenido);
    if (!v.ok) {
      setPendiente(null);
      setEstadoCopia({ tipo: 'error', texto: 'No se ha restaurado nada. La copia tiene estos problemas:', motivos: v.motivos });
      return;
    }
    let exportada: string | null = null;
    try { exportada = String(JSON.parse(contenido).exportada ?? '') || null; } catch { /* ya validado */ }
    setEstadoCopia(null);
    setPendiente({ contenido, n: v.estado.inscripciones.length, exportada });
    requestAnimationFrame(() => document.getElementById('copia-confirmar')?.focus());
  }
  function confirmarRestaurar() {
    if (!pendiente) return;
    const r = academia.restaurarCopia(pendiente.contenido);
    setPendiente(null);
    if (r.ok) {
      setEstadoCopia({ tipo: 'ok', texto: `Copia restaurada: ${inscripciones(r.estado.inscripciones.length)}.` });
      setTexto('');
    } else setEstadoCopia({ tipo: 'error', texto: 'No se ha restaurado nada. La copia tiene estos problemas:', motivos: r.motivos });
  }
  async function leerArchivo(f: File | undefined) {
    if (!f) return;
    restaurar(await f.text());
    if (archivo.current) archivo.current.value = '';
  }

  return (
    <section aria-labelledby="copia-titulo">
      <h2 id="copia-titulo" className="text-[1.375rem] font-bold">Copia de los datos</h2>
      <p className="mt-2 max-w-[60ch]">Todo se guarda solo en este navegador. Haz una copia para no perderlo; al restaurar, la copia sustituye a todo o no cambia nada.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button type="button" className="btn btn-secundario" onClick={copiar}><IconoCopiar />Copiar</button>
        <button type="button" className="btn btn-secundario" onClick={descargar}><IconoDescargar />Descargar .json</button>
        <label className="btn btn-secundario cursor-pointer focus-within:outline focus-within:outline-3 focus-within:outline-offset-3">
          <IconoSubir />Restaurar desde archivo
          <input ref={archivo} type="file" accept="application/json,.json" className="sr-only" onChange={(e) => leerArchivo(e.target.files?.[0])} />
        </label>
        <button type="button" className="btn-texto" aria-expanded={verTexto} aria-controls="copia-texto-bloque" onClick={() => setVerTexto((v) => !v)}>
          {verTexto ? 'Ocultar el texto' : 'Pegar o ver el texto'}
        </button>
      </div>
      {verTexto && (
        <div id="copia-texto-bloque" className="mt-4">
          <label htmlFor="copia-texto" className="etiqueta">Texto de la copia (JSON)</label>
          <textarea id="copia-texto" className="campo num h-40 font-mono text-[0.875rem]" value={texto} onChange={(e) => setTexto(e.target.value)} spellCheck={false} />
          <button type="button" className="btn btn-secundario mt-3" onClick={() => restaurar(texto)} disabled={!texto.trim()}>Restaurar este texto</button>
        </div>
      )}
      {pendiente && (
        <div className="mt-4 border-2 border-error bg-error-fondo p-4" role="group" aria-labelledby="copia-confirmar"
          onKeyDown={(e) => e.key === 'Escape' && setPendiente(null)}>
          <p id="copia-confirmar" tabIndex={-1} className="flex items-start gap-2 font-bold">
            <IconoAlerta className="mt-0.5 shrink-0 text-error" />
            La copia es válida: {inscripciones(pendiente.n)}{pendiente.exportada ? `, exportada el ${fechaCorta(pendiente.exportada)}` : ''}.
            Sustituirá lo que hay ahora ({inscripciones(academia.estado.inscripciones.length)}). No se puede deshacer.
          </p>
          <div className="mt-3 flex flex-wrap gap-3">
            <button type="button" className="btn btn-secundario" onClick={() => setPendiente(null)}>No, dejarlo como está</button>
            <button type="button" className="btn btn-peligro" onClick={confirmarRestaurar}>Sí, restaurar la copia</button>
          </div>
        </div>
      )}
      <div aria-live="polite" className="mt-3">
        {estadoCopia && (
          <div role={estadoCopia.tipo === 'error' ? 'alert' : 'status'} data-copia={estadoCopia.tipo}
            className={`border-2 p-3 ${estadoCopia.tipo === 'ok' ? 'border-ok bg-ok-fondo' : estadoCopia.tipo === 'info' ? 'border-tinta bg-papel' : 'border-error bg-error-fondo'}`}>
            <p className="flex items-start gap-2 font-bold">
              {estadoCopia.tipo === 'ok' ? <IconoCheck className="mt-0.5 shrink-0" /> : estadoCopia.tipo === 'info' ? <IconoInfo className="mt-0.5 shrink-0" /> : <IconoAlerta className="mt-0.5 shrink-0 text-error" />}
              {estadoCopia.texto}
            </p>
            {estadoCopia.motivos && (
              <ul className="mt-2 max-h-48 list-disc overflow-auto pl-6 text-[0.95rem]">
                {estadoCopia.motivos.slice(0, 20).map((m) => <li key={m}>{m}</li>)}
                {estadoCopia.motivos.length > 20 && <li>Y {estadoCopia.motivos.length - 20} problemas más.</li>}
              </ul>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
