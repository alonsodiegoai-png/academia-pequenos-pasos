import { Component, type ReactNode } from 'react';
import { adaptadorStorage, restablecerSemilla, storageDisponible } from './domain/almacen';

interface Props { children: ReactNode }
interface Estado { error: Error | null; intento: number; mensaje: string | null }

/** Nunca una pantalla en blanco: aviso y botón para restablecer los datos de ejemplo. */
export class ErrorBoundary extends Component<Props, Estado> {
  state: Estado = { error: null, intento: 0, mensaje: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidCatch(error: Error) {
    console.warn('Error capturado por la web:', error.message);
  }

  restablecer = () => {
    const s = storageDisponible(() => window.localStorage);
    if (s && !restablecerSemilla(adaptadorStorage(s)).ok) {
      this.setState({ mensaje: 'No hemos podido guardar los datos de ejemplo. Prueba a recargar la página.' });
      return;
    }
    this.setState((e) => ({ error: null, intento: e.intento + 1, mensaje: null }));
  };

  render() {
    if (!this.state.error) return <div key={this.state.intento}>{this.props.children}</div>;
    return (
      <main className="mx-auto max-w-xl px-5 py-16">
        <h1 className="text-3xl font-bold">Algo ha fallado</h1>
        <p className="mt-3">
          La página ha tenido un problema inesperado. Puedes volver a los datos de ejemplo para seguir usándola; tus
          datos actuales se sustituirán.
        </p>
        <button type="button" className="btn btn-primario mt-6" onClick={this.restablecer}>
          Restablecer datos de ejemplo
        </button>
        {this.state.mensaje && <p role="alert" className="mt-4 font-bold text-error">{this.state.mensaje}</p>}
      </main>
    );
  }
}
