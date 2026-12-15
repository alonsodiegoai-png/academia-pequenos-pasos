// Iconos dibujados a mano en SVG: trazo de 2 px, puntas redondeadas.
import type { SVGProps } from 'react';

const base = (p: SVGProps<SVGSVGElement>) => ({
  width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2,
  strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true, focusable: false, ...p,
});

export const IconoCheck = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M4 12.5l5 5L20 6.5" /></svg>;
export const IconoCruz = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M6 6l12 12M18 6L6 18" /></svg>;
export const IconoAlerta = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><path d="M12 3.5L2.5 20h19L12 3.5z" /><path d="M12 10v4.5M12 17.5v.01" /></svg>
);
export const IconoInfo = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="9" /><path d="M12 11v5.5M12 7.5v.01" /></svg>
);
export const IconoFlechaAbajo = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M12 4v15M6 13l6 6 6-6" /></svg>;
export const IconoFlechaIzq = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M20 12H5M11 6l-6 6 6 6" /></svg>;
export const IconoCopiar = (p: SVGProps<SVGSVGElement>) => (
  <svg {...base(p)}><rect x="8" y="8" width="12" height="12" rx="1.5" /><path d="M16 8V5.5A1.5 1.5 0 0014.5 4h-9A1.5 1.5 0 004 5.5v9A1.5 1.5 0 005.5 16H8" /></svg>
);
export const IconoDescargar = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></svg>;
export const IconoSubir = (p: SVGProps<SVGSVGElement>) => <svg {...base(p)}><path d="M12 20V9M7 14l5-5 5 5M5 4h14" /></svg>;
