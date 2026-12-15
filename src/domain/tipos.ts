// Tipos del dominio. TypeScript puro: sin React ni APIs del navegador.

export type Dia = 'lunes' | 'martes' | 'miercoles' | 'jueves' | 'viernes' | 'sabado';
export type ColorTaller = 'robotica' | 'ingles' | 'teatro' | 'ajedrez';

export interface Taller {
  id: string;
  nombre: string;
  descripcion: string;
  edadMin: number;
  edadMax: number;
  /** Euros al mes, entero. */
  precioMensual: number;
  color: ColorTaller;
}

export interface Grupo {
  id: string;
  tallerId: string;
  dias: Dia[];
  /** Hora local «HH:MM». */
  inicio: string;
  fin: string;
  plazas: number;
}

export interface Catalogo {
  version: number;
  plazo: { desde: string; hasta: string };
  umbralUltimasPlazas: number;
  talleres: Taller[];
  grupos: Grupo[];
}

export type EstadoInscripcion = 'confirmada' | 'en_espera' | 'cancelada';

/** Lo que escribe la familia en el formulario (todo como texto o casilla). */
export interface DatosInscripcion {
  grupoId: string;
  alumnoNombre: string;
  edad: string;
  tutorNombre: string;
  email: string;
  autorizaFotos: boolean;
  recogeOtra: boolean;
  recogeNombre: string;
  comentario: string;
  sinDatosSalud: boolean;
}

export type ErroresDatos = Partial<Record<keyof DatosInscripcion, string>>;

/** Borrador: no ocupa plaza ni gasta código. */
export interface Borrador {
  idTemporal: string;
  versionCatalogo: number;
  /** ISO 8601. */
  actualizado: string;
  datos: DatosInscripcion;
}

/** Registro original de una inscripción. Los nombres nunca se reescriben: se corrigen con eventos «ajuste». */
export interface Inscripcion {
  id: string;
  codigo: string;
  grupoId: string;
  estado: EstadoInscripcion;
  revision: number;
  creada: string;
  alumno: { nombre: string; edad: number };
  tutor: { nombre: string; email: string };
  autorizaFotos: boolean;
  /** null si no le recoge otra persona. */
  recogeNombre: string | null;
  comentario: string;
}

interface EventoBase {
  id: string;
  inscripcionId: string;
  fecha: string;
  comandoId?: string;
}

export type Evento =
  | (EventoBase & { tipo: 'creada'; grupoId: string; estado: 'confirmada' | 'en_espera' })
  | (EventoBase & { tipo: 'migrada'; desde: 'v1'; grupoId: string; estado: EstadoInscripcion })
  | (EventoBase & { tipo: 'cambio_grupo'; desde: string; hacia: string })
  | (EventoBase & { tipo: 'cancelada'; estadoPrevio: 'confirmada' | 'en_espera' })
  | (EventoBase & { tipo: 'promovida'; grupoId: string })
  | (EventoBase & { tipo: 'ajuste'; campo: 'alumno' | 'tutor'; anterior: string; nuevo: string; corrige: string });

export type TipoEvento = Evento['tipo'];

export interface EfectoComando {
  tipo: Comando['tipo'];
  inscripcionId: string;
  codigo: string;
  estado: EstadoInscripcion;
  grupoId: string;
  /** Puesto en la lista de espera si queda en espera. */
  puestoEspera?: number;
  /** Inscripción que ha pasado de espera a plaza por este comando. */
  promovida?: string;
}

export interface ComandoProcesado {
  huella: string;
  efecto: EfectoComando;
}

export interface EstadoDatos {
  version: 2;
  versionCatalogo: number;
  inscripciones: Inscripcion[];
  eventos: Evento[];
  /** Comandos ya aplicados, por id, para la idempotencia. */
  comandos: Record<string, ComandoProcesado>;
}

export type Comando =
  | { tipo: 'confirmar'; id: string; borrador: Borrador }
  | { tipo: 'cambiar_grupo'; id: string; inscripcionId: string; revision: number; grupoDestino: string }
  | { tipo: 'cancelar'; id: string; inscripcionId: string; revision: number }
  | { tipo: 'ajustar'; id: string; inscripcionId: string; revision: number; campo: 'alumno' | 'tutor'; nombre: string };

export interface Contexto {
  ahora(): Date;
  nuevoId(): string;
}

export type CodigoRechazo =
  | 'datos_invalidos'
  | 'documento_en_comentario'
  | 'catalogo_desactualizado'
  | 'fuera_de_plazo'
  | 'grupo_inexistente'
  | 'edad_fuera_de_rango'
  | 'duplicado'
  | 'id_reutilizado'
  | 'inscripcion_inexistente'
  | 'revision_desactualizada'
  | 'ya_cancelada'
  | 'mismo_grupo'
  | 'grupo_completo'
  | 'nombre_igual'
  | 'guardado_fallido';

export type Resultado =
  | { ok: true; estado: EstadoDatos; efecto: EfectoComando; repetido: boolean }
  | { ok: false; codigo: CodigoRechazo; mensaje: string; errores?: ErroresDatos; revisionActual?: number };
