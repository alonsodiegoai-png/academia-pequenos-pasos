import { useEffect, useRef } from 'react';

const ENLACES = [
  ['#horario', 'Horario'],
  ['#talleres', 'Talleres'],
  ['#inscripcion', 'Inscripción'],
  ['#mis-inscripciones', 'Mis inscripciones'],
];

export function Cabecera({ children }: { children?: React.ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  // Publica la altura real de la cabecera fija para las anclas y los títulos pegajosos.
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => document.documentElement.style.setProperty('--alto-cabecera', `${el.offsetHeight}px`));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <header ref={ref} className="sticky top-0 z-20 border-b-[3px] border-tinta bg-papel [@media(max-height:500px)]:static">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 sm:px-6">
        <a href="#horario" className="flex min-h-11 shrink-0 items-center gap-2 font-bold leading-tight no-underline">
          <Marca />
          <span className="hidden sm:inline">Academia Pequeños Pasos</span>
          <span className="sm:hidden">Pequeños Pasos</span>
        </a>
        <nav aria-label="Secciones" className="ml-auto hidden lg:block">
          <ul className="flex gap-1">
            {ENLACES.map(([href, texto]) => (
              <li key={href}>
                <a href={href} className="inline-flex min-h-11 items-center px-3 font-bold no-underline hover:underline hover:decoration-2">{texto}</a>
              </li>
            ))}
          </ul>
        </nav>
        <a href="#inscripcion" className="btn btn-primario ml-auto shrink-0 no-underline lg:ml-2">Inscribirme</a>
      </div>
      <nav aria-label="Secciones" className="relative border-t border-filete lg:hidden">
        <ul className="mx-auto flex max-w-6xl overflow-x-auto px-2 pr-8 [scrollbar-width:none]">
          {ENLACES.map(([href, texto]) => (
            <li key={href} className="shrink-0">
              <a href={href} className="inline-flex min-h-11 items-center px-3 text-[0.95rem] font-bold no-underline">{texto}</a>
            </li>
          ))}
        </ul>
        {/* Indica que la fila de enlaces sigue a la derecha. */}
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 w-10 bg-gradient-to-l from-papel to-transparent" />
      </nav>
      {children}
    </header>
  );
}

/** Cuatro trazos de fluorescente: uno por taller. */
function Marca() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      <rect x="2" y="3" width="24" height="5" rx="1.5" fill="var(--color-fluor-robotica)" />
      <rect x="2" y="9.5" width="18" height="5" rx="1.5" fill="var(--color-fluor-ingles)" />
      <rect x="2" y="16" width="21" height="5" rx="1.5" fill="var(--color-fluor-teatro)" />
      <rect x="2" y="22.5" width="13" height="4" rx="1.5" fill="var(--color-fluor-ajedrez)" />
    </svg>
  );
}
