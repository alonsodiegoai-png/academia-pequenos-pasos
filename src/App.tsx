import { useCallback, useState } from 'react';
import { useAcademia } from './app/useAcademia';
import { Avisos } from './secciones/Avisos';
import { Cabecera } from './secciones/Cabecera';
import { Horario } from './secciones/Horario';
import { Inscripcion } from './secciones/Inscripcion';
import { MisInscripciones } from './secciones/MisInscripciones';
import { Pie } from './secciones/Pie';
import { Talleres } from './secciones/Talleres';

export function App() {
  const academia = useAcademia();
  const [grupoPedido, setGrupoPedido] = useState({ grupoId: '', vez: 0 });
  const [consulta, setConsulta] = useState<{ email: string; codigo: string; vez: number } | null>(null);

  const elegirGrupo = useCallback((grupoId: string) => {
    setGrupoPedido((p) => ({ grupoId, vez: p.vez + 1 }));
    document.getElementById('inscripcion')?.scrollIntoView();
  }, []);

  const verInscripcion = useCallback((email: string, codigo: string) => {
    setConsulta((c) => ({ email, codigo, vez: (c?.vez ?? 0) + 1 }));
    document.getElementById('mis-inscripciones')?.scrollIntoView();
    requestAnimationFrame(() => document.getElementById('mi-email')?.focus({ preventScroll: true }));
  }, []);

  return (
    <>
      <a href="#inscripcion" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-papel focus:p-3 focus:font-bold">
        Saltar a la inscripción
      </a>
      <Cabecera />
      <Avisos avisos={academia.avisos} cerrar={academia.cerrarAviso} />
      <main>
        <Horario estado={academia.estado} ctx={academia.ctx} grupoElegido={grupoPedido.grupoId} onElegir={elegirGrupo} />
        <Talleres estado={academia.estado} onElegir={elegirGrupo} />
        <Inscripcion academia={academia} grupoPedido={grupoPedido} onVerInscripcion={verInscripcion} />
        <MisInscripciones academia={academia} consulta={consulta} />
      </main>
      <Pie academia={academia} />
    </>
  );
}
