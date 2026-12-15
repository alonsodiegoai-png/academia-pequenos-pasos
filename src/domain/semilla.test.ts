import { describe, expect, it } from 'vitest';
import { crearSemilla } from './semilla';
import { estadoPlazas, listaEspera, plazasLibres, siguienteCodigo } from './calculos';

describe('datos de ejemplo', () => {
  const s = crearSemilla();
  const por = (c: string) => s.inscripciones.find((i) => i.codigo === c)!;

  it('son deterministas', () => {
    expect(crearSemilla()).toEqual(s);
  });

  it('tienen I-0001 a I-0019 y la siguiente es I-0020', () => {
    expect(s.inscripciones.map((i) => i.codigo)).toEqual(
      Array.from({ length: 19 }, (_, i) => `I-${String(i + 1).padStart(4, '0')}`));
    expect(s.inscripciones.every((i) => i.tutor.email.endsWith('@example.com'))).toBe(true);
    expect(siguienteCodigo(s)).toBe('I-0020');
  });

  it('dejan el ajedrez del miércoles completo con 2 en espera', () => {
    expect(plazasLibres(s, 'aje-x')).toBe(0);
    expect(estadoPlazas(s, 'aje-x')).toBe('completo');
    expect(listaEspera(s, 'aje-x').map((i) => i.codigo)).toEqual(['I-0009', 'I-0010']);
  });

  it('dejan últimas plazas en el ajedrez del viernes', () => {
    expect(plazasLibres(s, 'aje-v')).toBe(3);
    expect(estadoPlazas(s, 'aje-v')).toBe('ultimas');
  });

  it('incluyen a Lucia Pérez sin tilde, I-0018 y la cancelada I-0019', () => {
    expect(por('I-0016')).toMatchObject({
      grupoId: 'rob-lx', estado: 'confirmada',
      alumno: { nombre: 'Lucia Pérez', edad: 9 }, tutor: { nombre: 'Ana García', email: 'ana.garcia@example.com' },
    });
    expect(por('I-0017')).toMatchObject({ grupoId: 'rob-lx', estado: 'confirmada' });
    expect(por('I-0018')).toMatchObject({ grupoId: 'tea-s', estado: 'confirmada', alumno: { edad: 11 } });
    expect(por('I-0019')).toMatchObject({ grupoId: 'ing-mj', estado: 'cancelada' });
  });

  it('tienen su historial de creación', () => {
    expect(s.eventos.filter((e) => e.tipo === 'creada')).toHaveLength(19);
    expect(s.eventos.filter((e) => e.tipo === 'cancelada').map((e) => e.inscripcionId)).toEqual([por('I-0019').id]);
  });
});
