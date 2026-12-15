import { CATALOGO, DIAS, NOMBRE_DIA, etiquetaDias } from '../domain/catalogo';
import { dentroDePlazo, fechaCorta } from '../domain/fechas';
import type { Contexto, Dia, EstadoDatos, Grupo } from '../domain/tipos';
import { Rotulo, datosGrupo } from '../ui/comun';

interface Props {
  estado: EstadoDatos;
  ctx: Contexto;
  grupoElegido: string;
  onElegir: (grupoId: string) => void;
}

const delDia = (dia: Dia) =>
  CATALOGO.grupos.filter((g) => g.dias.includes(dia)).sort((a, b) => a.inicio.localeCompare(b.inicio));
const franjas = [...new Set(CATALOGO.grupos.map((g) => g.inicio))].sort();

export function Horario({ estado, ctx, grupoElegido, onElegir }: Props) {
  const abierto = dentroDePlazo(ctx.ahora());
  const { desde, hasta } = CATALOGO.plazo;
  return (
    <section id="horario" aria-labelledby="horario-titulo" className="pb-10 pt-6 sm:pb-14 sm:pt-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <h1 id="horario-titulo" className="text-[2rem] font-bold leading-[1.1] sm:text-[2.75rem]">El horario de la semana</h1>
            <p className="mt-2 max-w-[60ch] text-[1.125rem]">
              Extraescolares para Primaria, de lunes a sábado. Toca un grupo para inscribirte.
            </p>
            <p className="mt-1 text-tinta-suave">
              {abierto
                ? <>Inscripciones abiertas hasta el <strong className="text-tinta num">{fechaCorta(hasta)}</strong>.</>
                : <strong className="text-error">Inscripciones cerradas: el plazo es del {fechaCorta(desde)} al {fechaCorta(hasta)}.</strong>}
            </p>
          </div>
          <Leyenda />
        </div>

        {/* Escritorio: tabla día × hora */}
        <table className="mt-8 hidden w-full table-fixed border-collapse lg:table">
          <caption className="sr-only">Horario semanal: grupos por día y hora de inicio, con el estado de plazas</caption>
          <thead>
            <tr className="border-b-[3px] border-tinta">
              <th scope="col" className="w-20 py-2 text-left text-[0.95rem] font-bold text-tinta-suave">Hora</th>
              {DIAS.map((d) => <th key={d} scope="col" className="py-2 text-left text-[0.95rem] font-bold uppercase tracking-wide">{NOMBRE_DIA[d]}</th>)}
            </tr>
          </thead>
          <tbody>
            {franjas.map((hora) => (
              <tr key={hora} className="border-b border-filete align-top">
                <th scope="row" className="num py-3 pr-2 text-left font-bold">{hora}</th>
                {DIAS.map((d) => (
                  <td key={d} className="px-1 py-2">
                    <div className="flex flex-col gap-1">
                      {delDia(d).filter((g) => g.inicio === hora).map((g) => (
                        <BotonGrupo key={g.id} g={g} estado={estado} elegido={g.id === grupoElegido} onElegir={onElegir} />
                      ))}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        {/* Móvil y tableta: la semana entera en vertical */}
        <ol className="mt-6 grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:hidden">
          {DIAS.map((d) => (
            <li key={d} aria-labelledby={`dia-${d}`}>
              <h3 id={`dia-${d}`} className="border-b-[3px] border-tinta pb-1 font-bold uppercase tracking-wide">{NOMBRE_DIA[d]}</h3>
              <ul className="mt-1 divide-y divide-filete">
                {delDia(d).map((g) => (
                  <li key={g.id}>
                    <BotonGrupo g={g} estado={estado} elegido={g.id === grupoElegido} onElegir={onElegir} conHora />
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function BotonGrupo({ g, estado, elegido, onElegir, conHora = false }: {
  g: Grupo; estado: EstadoDatos; elegido: boolean; onElegir: (id: string) => void; conHora?: boolean;
}) {
  const { taller, estado: plazas, texto } = datosGrupo(estado, g.id);
  const dias = etiquetaDias(g);
  return (
    <button
      type="button"
      data-grupo={g.id}
      onClick={() => onElegir(g.id)}
      aria-label={`${taller.nombre}, ${dias.toLowerCase()} de ${g.inicio} a ${g.fin}. ${texto}. Elegir este grupo.`}
      className={`group w-full rounded-[3px] border-2 px-2 py-2 text-left transition-colors duration-150 hover:border-tinta ${
        elegido ? 'border-tinta bg-papel-2' : 'border-transparent'
      } ${conHora ? 'grid grid-cols-[3.5rem_1fr] gap-x-2' : ''}`}
    >
      {conHora && <span className="num pt-0.5 font-bold">{g.inicio}</span>}
      <span className="block">
        <Rotulo tallerId={taller.id} plazas={plazas} className="text-[1.0625rem] leading-snug">{taller.nombre}</Rotulo>
        <span className="num mt-1 block text-[0.95rem] text-tinta-suave">{g.inicio}–{g.fin} · {dias}</span>
        <span className={`mt-0.5 block text-[0.95rem] font-bold ${plazas === 'completo' ? 'text-error' : ''}`}>{texto}</span>
      </span>
    </button>
  );
}

function Leyenda() {
  return (
    <dl className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1 text-[0.95rem]" aria-label="Cómo leer el horario">
      <dt><span data-taller="ingles" data-plazas="libre" className="rotulo">Taller</span></dt><dd>Hay plazas</dd>
      <dt><span data-taller="ingles" data-plazas="ultimas" className="rotulo">Taller</span></dt><dd>Últimas plazas</dd>
      <dt><span data-taller="ingles" data-plazas="completo" className="rotulo">Taller</span></dt><dd>Completo: lista de espera</dd>
    </dl>
  );
}
