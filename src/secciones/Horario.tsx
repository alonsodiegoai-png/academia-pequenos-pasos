import { CATALOGO, DIAS, NOMBRE_DIA, etiquetaDias } from '../domain/catalogo';
import { fechaLarga, momentoPlazo } from '../domain/fechas';
import type { Contexto, Dia, EstadoDatos, Grupo } from '../domain/tipos';
import { IconoCheck } from '../ui/Iconos';
import { Rotulo, datosGrupo } from '../ui/comun';

interface Props {
  estado: EstadoDatos;
  ctx: Contexto;
  grupoElegido: string;
  onElegir: (grupoId: string) => void;
}

const delDia = (dia: Dia) =>
  CATALOGO.grupos.filter((g) => g.dias.includes(dia)).sort((a, b) => a.inicio.localeCompare(b.inicio));
// Las tardes primero (es donde decide la familia); las franjas de mañana, al final.
const franjas = [...new Set(CATALOGO.grupos.map((g) => g.inicio))].sort((a, b) => {
  const manana = (h: string) => (h < '14:00' ? 1 : 0);
  return manana(a) - manana(b) || a.localeCompare(b);
});

export function Horario({ estado, ctx, grupoElegido, onElegir }: Props) {
  const momento = momentoPlazo(ctx.ahora());
  const abierto = momento === 'abierto';
  const { desde, hasta } = CATALOGO.plazo;
  return (
    <section id="horario" aria-labelledby="horario-titulo" className="pb-10 pt-6 sm:pb-14 sm:pt-10">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div>
            <h1 id="horario-titulo" className="text-[2rem] font-bold leading-[1.1] sm:text-[2.75rem]">El horario de la semana</h1>
            <p className="mt-2 max-w-[60ch] text-[1.125rem] [text-wrap:pretty]">
              {abierto
                ? 'Extraescolares para Primaria, de lunes a sábado. Toca un grupo para inscribirte.'
                : 'Extraescolares para Primaria, de lunes a sábado. Puedes consultar el horario; las inscripciones están cerradas.'}
            </p>
            <p className="mt-1">
              {abierto && <span className="text-tinta-suave">Inscripciones abiertas hasta el <strong className="text-tinta">{fechaLarga(hasta)}</strong>.</span>}
              {momento === 'antes' && <strong className="bg-aviso-fondo px-2">Las inscripciones abren el {fechaLarga(desde)}.</strong>}
              {momento === 'despues' && <strong className="bg-aviso-fondo px-2">El plazo de inscripción terminó el {fechaLarga(hasta)}.</strong>}
            </p>
          </div>
          <Leyenda />
        </div>

        {/* Escritorio: tabla día × hora de inicio */}
        <table className="mt-6 hidden w-full table-fixed border-collapse lg:table">
          <caption className="sr-only">Horario semanal: grupos por día y hora de inicio, con edades y estado de plazas</caption>
          <thead>
            <tr className="border-b-[3px] border-tinta">
              <th scope="col" className="w-24 py-2 text-left text-[0.95rem] font-bold text-tinta-suave">Empieza</th>
              {DIAS.map((d) => <th key={d} scope="col" className="py-2 text-left text-[0.95rem] font-bold uppercase tracking-wide">{NOMBRE_DIA[d]}</th>)}
            </tr>
          </thead>
          <tbody>
            {franjas.map((hora) => (
              <tr key={hora} className="border-b border-filete align-top">
                <th scope="row" className="num py-3 pr-2 text-left font-bold">
                  {hora}{hora < '14:00' && <span className="block text-[0.95rem] font-normal text-tinta-suave">mañana</span>}
                </th>
                {DIAS.map((d) => (
                  <td key={d} className="px-1 py-1.5">
                    <div className="flex flex-col gap-1">
                      {delDia(d).filter((g) => g.inicio === hora).map((g) => (
                        <BotonGrupo key={g.id} g={g} dia={d} estado={estado} abierto={abierto} elegido={g.id === grupoElegido} onElegir={onElegir} />
                      ))}
                    </div>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        {/* Móvil y tableta: la semana entera en vertical */}
        <div className="mt-6 grid gap-x-6 gap-y-6 sm:grid-cols-2 lg:hidden">
          {DIAS.map((d) => (
            <div key={d}>
              <h2 className="sticky top-[var(--alto-cabecera,6.75rem)] z-10 [@media(max-height:500px)]:top-0 border-b-[3px] border-tinta bg-papel pb-1 pt-1 font-bold uppercase tracking-wide">{NOMBRE_DIA[d]}</h2>
              <ul className="mt-1 divide-y divide-filete">
                {delDia(d).map((g) => (
                  <li key={g.id}>
                    <BotonGrupo g={g} dia={d} estado={estado} abierto={abierto} elegido={g.id === grupoElegido} onElegir={onElegir} conHora />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function BotonGrupo({ g, dia, estado, abierto, elegido, onElegir, conHora = false }: {
  g: Grupo; dia: Dia; estado: EstadoDatos; abierto: boolean; elegido: boolean; onElegir: (id: string) => void; conHora?: boolean;
}) {
  const { taller, estado: plazas, texto } = datosGrupo(estado, g.id);
  const dias = etiquetaDias(g);
  const edades = `${taller.edadMin}–${taller.edadMax} años`;
  // Un grupo de dos días aparece dos veces: solo la primera entra en el orden del tabulador.
  const repetido = g.dias[0] !== dia;
  const accion = !abierto ? 'Ver este grupo' : plazas === 'completo' ? 'Apuntarse a la lista de espera' : 'Elegir este grupo';
  return (
    <button
      type="button"
      data-grupo={g.id}
      data-dia={dia}
      tabIndex={repetido ? -1 : undefined}
      onClick={() => onElegir(g.id)}
      aria-current={elegido ? 'true' : undefined}
      aria-label={`${taller.nombre}, ${dias.toLowerCase()} de ${g.inicio} a ${g.fin}, de ${edades}. ${texto}.${elegido ? ' Elegido.' : ''} ${accion}.`}
      data-taller={taller.id}
      className={`w-full rounded-[3px] border-2 px-2 py-2 text-left transition-colors duration-150 ${
        elegido ? 'border-tinta bg-[var(--fluor-suave)]' : 'border-transparent hover:bg-papel-2'
      } ${conHora ? 'grid grid-cols-[3.5rem_1fr] gap-x-2' : ''}`}
    >
      {conHora && <span className="num pt-0.5 font-bold">{g.inicio}</span>}
      <span className="block">
        <Rotulo tallerId={taller.id} plazas={plazas} className="text-[1.0625rem] leading-snug">{taller.nombre}</Rotulo>
        <span className="num mt-1 block text-[0.95rem] text-tinta-suave">{conHora ? `${g.inicio}–${g.fin}` : `Hasta las ${g.fin}`}</span>
        <span className="block text-[0.95rem] text-tinta-suave">{dias} · {edades}</span>
        <span className={`mt-0.5 block text-[0.95rem] font-bold ${plazas === 'completo' ? 'text-error' : ''}`}>{texto}</span>
        {elegido && <span className="mt-0.5 flex items-center gap-1 text-[0.95rem] font-bold"><IconoCheck width={16} height={16} />Elegido</span>}
      </span>
    </button>
  );
}

function Leyenda() {
  const muestra = (p: string, t: string) => (
    <span className="inline-flex items-center gap-2"><span data-taller="ingles" data-plazas={p} className="rotulo" aria-hidden="true">Taller</span>{t}</span>
  );
  return (
    <div role="group" aria-label="Cómo leer el horario" className="flex flex-wrap gap-x-4 gap-y-1 text-[0.95rem] lg:flex-col">
      {muestra('libre', 'Plazas libres')}
      {muestra('ultimas', 'Últimas plazas')}
      {muestra('completo', 'Completo · lista de espera')}
    </div>
  );
}
