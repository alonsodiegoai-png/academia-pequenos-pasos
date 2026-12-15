import { CATALOGO, etiquetaDias, formatoPrecio } from '../domain/catalogo';
import type { EstadoDatos } from '../domain/tipos';
import { Rotulo, Seccion, datosGrupo } from '../ui/comun';

export function Talleres({ estado, onElegir }: { estado: EstadoDatos; onElegir: (grupoId: string) => void }) {
  return (
    <Seccion id="talleres" titulo="Talleres" entradilla="Cuatro talleres, dos grupos cada uno. El precio es por mes e incluye el material.">
      <ul className="grid gap-x-8 gap-y-10 md:grid-cols-2">
        {CATALOGO.talleres.map((t) => (
          <li key={t.id} data-taller={t.id} aria-labelledby={`taller-${t.id}`} className="flex flex-col">
            <div className="border-t-[3px] border-tinta pt-3">
              <h3 id={`taller-${t.id}`} className="text-[1.375rem] font-bold leading-tight">
                <span className="rotulo -ml-[0.2em]" data-plazas="libre">{t.nombre}</span>
              </h3>
              <p className="num mt-1 font-bold">De {t.edadMin} a {t.edadMax} años · {formatoPrecio(t.precioMensual)}</p>
            </div>
            <p className="mt-3 max-w-[60ch]">{t.descripcion}</p>
            <ul className="mt-3 border-t border-filete">
              {CATALOGO.grupos.filter((g) => g.tallerId === t.id).map((g) => {
                const { estado: plazas, texto } = datosGrupo(estado, g.id);
                return (
                  <li key={g.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-filete py-3">
                    <div>
                      <p className="font-bold">{etiquetaDias(g)}</p>
                      <p className="num text-tinta-suave">{g.inicio}–{g.fin} · {g.plazas} plazas</p>
                      <p className="mt-0.5 text-[0.95rem]">
                        {/* Tachar «Completo · 2 en espera» lo haría ilegible: ese estado va en texto. */}
                        {plazas === 'completo'
                          ? <span className="font-bold">{texto}</span>
                          : <Rotulo tallerId={t.id} plazas={plazas} className="-ml-[0.2em]">{texto}</Rotulo>}
                      </p>
                    </div>
                    <button type="button" className="btn btn-secundario" onClick={() => onElegir(g.id)}
                      aria-label={`Elegir ${t.nombre}, ${etiquetaDias(g).toLowerCase()} de ${g.inicio} a ${g.fin}`}>
                      Elegir
                    </button>
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ul>
    </Seccion>
  );
}
