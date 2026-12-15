import type { Aviso, TipoAviso } from '../app/useAcademia';
import { IconoAlerta, IconoCruz, IconoInfo } from '../ui/Iconos';

export function Avisos({ avisos, cerrar }: { avisos: Aviso[]; cerrar: (id: TipoAviso) => void }) {
  return (
    <div role="status" aria-live="polite">
      {avisos.map((a) => {
        const grave = a.id === 'respaldo' || a.id === 'sin_almacenamiento';
        return (
          <div key={a.id} data-aviso={a.id} className={`border-b-2 border-tinta ${grave ? 'bg-aviso-fondo' : 'bg-papel-2'}`}>
            <div className="mx-auto flex max-w-6xl items-start gap-3 px-4 py-3 sm:px-6">
              {grave ? <IconoAlerta className="mt-0.5 shrink-0" /> : <IconoInfo className="mt-0.5 shrink-0" />}
              <p className="flex-1">{a.texto}</p>
              {a.id !== 'sin_almacenamiento' && (
                <button type="button" className="btn-texto -my-2 min-w-11 shrink-0 justify-center" onClick={() => cerrar(a.id)}>
                  <IconoCruz /> <span className="sr-only">Cerrar aviso</span>
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
