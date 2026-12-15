// Datos de ejemplo deterministas: se cargan la primera vez. I-0001 a I-0019.
import { CATALOGO } from './catalogo';
import type { EstadoDatos, Evento, Inscripcion } from './tipos';

type Fila = [grupo: string, alumno: string, edad: number, tutor: string, email: string, estado: Inscripcion['estado']];

const FILAS: Fila[] = [
  ['aje-x', 'Mateo Ruiz', 8, 'Carmen Ruiz', 'carmen.ruiz', 'confirmada'],
  ['aje-x', 'Sofía Navarro', 9, 'Javier Navarro', 'javier.navarro', 'confirmada'],
  ['aje-x', 'Daniel Torres', 10, 'Laura Torres', 'laura.torres', 'confirmada'],
  ['aje-x', 'Valeria Gil', 11, 'Pedro Gil', 'pedro.gil', 'confirmada'],
  ['aje-x', 'Martín Romero', 7, 'Elena Romero', 'elena.romero', 'confirmada'],
  ['aje-x', 'Julia Ortega', 12, 'Raúl Ortega', 'raul.ortega', 'confirmada'],
  ['aje-x', 'Álvaro Serrano', 9, 'Nuria Serrano', 'nuria.serrano', 'confirmada'],
  ['aje-x', 'Carla Molina', 10, 'Sergio Molina', 'sergio.molina', 'confirmada'],
  ['aje-x', 'Pablo Delgado', 8, 'Marta Delgado', 'marta.delgado', 'en_espera'],
  ['aje-x', 'Lola Castro', 11, 'Iván Castro', 'ivan.castro', 'en_espera'],
  ['aje-v', 'Diego Ramos', 9, 'Silvia Ramos', 'silvia.ramos', 'confirmada'],
  ['aje-v', 'Noa Vidal', 10, 'Alberto Vidal', 'alberto.vidal', 'confirmada'],
  ['aje-v', 'Adrián Morales', 12, 'Rocío Morales', 'rocio.morales', 'confirmada'],
  ['aje-v', 'Emma Herrera', 8, 'Luis Herrera', 'luis.herrera', 'confirmada'],
  ['aje-v', 'Leo Medina', 11, 'Patricia Medina', 'patricia.medina', 'confirmada'],
  // «Lucia» sin tilde a propósito, para probar las correcciones.
  ['rob-lx', 'Lucia Pérez', 9, 'Ana García', 'ana.garcia', 'confirmada'],
  ['rob-lx', 'Bruno Iglesias', 10, 'Cristina Iglesias', 'cristina.iglesias', 'confirmada'],
  ['tea-s', 'Vera Cano', 11, 'Óscar Cano', 'oscar.cano', 'confirmada'],
  ['ing-mj', 'Gael Prieto', 7, 'Beatriz Prieto', 'beatriz.prieto', 'cancelada'],
];

const num = (n: number) => String(n).padStart(4, '0');

export function crearSemilla(): EstadoDatos {
  const inscripciones: Inscripcion[] = [];
  const eventos: Evento[] = [];
  let ev = 0;
  FILAS.forEach(([grupoId, alumno, edad, tutor, email, estado], k) => {
    const n = k + 1;
    const id = `ins-${num(n)}`;
    // Una cada 2 horas desde el 1 de septiembre de 2026.
    const creada = new Date(Date.UTC(2026, 8, 1, 8 + 2 * k)).toISOString();
    const cancelada = estado === 'cancelada';
    inscripciones.push({
      id, codigo: `I-${num(n)}`, grupoId, estado, revision: cancelada ? 2 : 1, creada,
      alumno: { nombre: alumno, edad }, tutor: { nombre: tutor, email: `${email}@example.com` },
      autorizaFotos: n % 3 !== 0, recogeNombre: n === 17 ? 'Tomás Iglesias' : null,
      comentario: n === 16 ? 'Le encanta construir; es su primer año en la academia.' : '',
    });
    eventos.push({ id: `ev-${num(++ev)}`, inscripcionId: id, fecha: creada, tipo: 'creada', grupoId, estado: cancelada ? 'confirmada' : estado });
    if (cancelada)
      eventos.push({ id: `ev-${num(++ev)}`, inscripcionId: id, fecha: new Date(Date.UTC(2026, 8, 20, 9)).toISOString(), tipo: 'cancelada', estadoPrevio: 'confirmada' });
  });
  return { version: 2, versionCatalogo: CATALOGO.version, inscripciones, eventos, comandos: {} };
}
