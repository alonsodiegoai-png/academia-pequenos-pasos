import { useCallback, useState } from 'react';
import { useAcademia } from './app/useAcademia';
import { Avisos } from './secciones/Avisos';
import { Cabecera } from './secciones/Cabecera';
import { Horario } from './secciones/Horario';

export function App() {
  const academia = useAcademia();
  const [grupoElegido, setGrupoElegido] = useState('');
  const [peticion, setPeticion] = useState(0);

  const elegirGrupo = useCallback((grupoId: string) => {
    setGrupoElegido(grupoId);
    setPeticion((n) => n + 1);
    document.getElementById('inscripcion')?.scrollIntoView();
  }, []);

  return (
    <>
      <a href="#horario" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:bg-papel focus:p-3">Saltar al horario</a>
      <Cabecera />
      <Avisos avisos={academia.avisos} cerrar={academia.cerrarAviso} />
      <main>
        <Horario estado={academia.estado} ctx={academia.ctx} grupoElegido={grupoElegido} onElegir={elegirGrupo} />
        <section id="inscripcion" className="min-h-[50vh] border-t-[3px] border-tinta" data-peticion={peticion} />
      </main>
    </>
  );
}
