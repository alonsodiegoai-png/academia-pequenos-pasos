const ENLACES = [
  ['#horario', 'Horario'],
  ['#talleres', 'Talleres'],
  ['#inscripcion', 'Inscripción'],
  ['#mis-inscripciones', 'Mis inscripciones'],
];

export function Cabecera() {
  return (
    <header className="sticky top-0 z-20 border-b-[3px] border-tinta bg-papel">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2 sm:px-6">
        <a href="#horario" className="flex min-h-11 shrink-0 items-center gap-2 font-bold leading-tight no-underline">
          <Marca />
          <span className="hidden sm:inline">Academia Pequeños Pasos</span>
          <span className="sm:hidden">Pequeños Pasos</span>
        </a>
        <nav aria-label="Secciones" className="ml-auto hidden md:block">
          <ul className="flex gap-1">
            {ENLACES.map(([href, texto]) => (
              <li key={href}>
                <a href={href} className="inline-flex min-h-11 items-center px-3 font-bold no-underline hover:underline hover:decoration-2">{texto}</a>
              </li>
            ))}
          </ul>
        </nav>
        <a href="#inscripcion" className="btn btn-primario ml-auto shrink-0 no-underline md:ml-2">Inscribirme</a>
      </div>
      <nav aria-label="Secciones" className="border-t border-filete md:hidden">
        <ul className="mx-auto flex max-w-6xl overflow-x-auto px-2">
          {ENLACES.map(([href, texto]) => (
            <li key={href} className="shrink-0">
              <a href={href} className="inline-flex min-h-11 items-center px-3 text-[0.95rem] font-bold no-underline">{texto}</a>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

/** Cuatro trazos de fluorescente: uno por taller. */
function Marca() {
  return (
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true" focusable="false">
      <rect x="2" y="3" width="24" height="5" rx="1.5" fill="#ffb15c" />
      <rect x="2" y="9.5" width="18" height="5" rx="1.5" fill="#9fd3ff" />
      <rect x="2" y="16" width="21" height="5" rx="1.5" fill="#ffa3d6" />
      <rect x="2" y="22.5" width="13" height="4" rx="1.5" fill="#8fe39a" />
    </svg>
  );
}
