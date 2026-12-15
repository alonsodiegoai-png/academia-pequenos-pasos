import { describe, expect, it } from 'vitest';
import { contieneDocumento, validarEdad, validarDatos, normalizarNombre, datosVacios } from './validacion';
import type { DatosInscripcion } from './tipos';

const validos = (): DatosInscripcion => ({
  ...datosVacios(),
  grupoId: 'rob-lx', alumnoNombre: 'Leo Martín', edad: '9', tutorNombre: 'Marta Martín',
  email: 'marta@example.com', sinDatosSalud: true,
});

describe('DNI y NIE en el comentario', () => {
  it.each(['12345678Z', '12.345.678-Z', '12 345 678 Z', 'X1234567L', 'x-1234567-l', 'mi DNI es 12345678z, gracias'])(
    'bloquea %s', (t) => expect(contieneDocumento(t)).toBe(true));
  it.each(['612345678', 'tiene 8 años', 'llamar al 612 345 678', 'grupo 2026', 'Z1234 y X12'])(
    'no bloquea %s', (t) => expect(contieneDocumento(t)).toBe(false));
});

describe('edad', () => {
  it('exige un entero dentro del rango del taller', () => {
    expect(validarEdad('9', 'rob-lx')).toBeNull();
    expect(validarEdad('8.5', 'rob-lx')).toMatch(/entero/);
    expect(validarEdad('', 'rob-lx')).toMatch(/edad/i);
    expect(validarEdad('7', 'rob-lx')).toMatch(/8 a 12/);
    expect(validarEdad('13', 'rob-lx')).toMatch(/8 a 12/);
  });
});

describe('datos de inscripción', () => {
  it('acepta datos completos', () => {
    expect(validarDatos(validos())).toEqual({});
  });

  it('marca cada campo obligatorio', () => {
    const e = validarDatos(datosVacios());
    expect(Object.keys(e).sort()).toEqual(['alumnoNombre', 'edad', 'email', 'grupoId', 'sinDatosSalud', 'tutorNombre']);
  });

  it('exige el nombre de quien recoge solo si se marca la casilla', () => {
    expect(validarDatos({ ...validos(), recogeOtra: true })).toHaveProperty('recogeNombre');
    expect(validarDatos({ ...validos(), recogeOtra: true, recogeNombre: 'Abuela Rosa' })).toEqual({});
    expect(validarDatos({ ...validos(), recogeOtra: false, recogeNombre: '' })).toEqual({});
  });

  it('limita el comentario y bloquea documentos', () => {
    expect(validarDatos({ ...validos(), comentario: 'a'.repeat(300) })).toEqual({});
    expect(validarDatos({ ...validos(), comentario: 'a'.repeat(301) })).toHaveProperty('comentario');
    expect(validarDatos({ ...validos(), comentario: 'DNI 12345678Z' }).comentario).toMatch(/DNI|NIE/);
  });

  it('valida el email', () => {
    expect(validarDatos({ ...validos(), email: 'marta@' })).toHaveProperty('email');
  });
});

describe('normalización para duplicados', () => {
  it('quita espacios y pasa a minúsculas', () => {
    expect(normalizarNombre('  Lucia  Pérez ')).toBe('luciapérez');
    expect(normalizarNombre('LUCIA PÉREZ')).toBe(normalizarNombre('lucia pérez'));
  });
});

import { quitarDocumentos } from './validacion';
describe('quitar documentos de un texto insertado', () => {
  it('quita solo el DNI o NIE y conserva el resto', () => {
    expect(quitarDocumentos('Mi DNI es 12345678Z gracias')).toBe('Mi DNI es  gracias');
    expect(quitarDocumentos('NIE x-1234567-l y 12.345.678-Z')).toBe('NIE  y ');
    expect(quitarDocumentos('Llamar al 612345678')).toBe('Llamar al 612345678');
  });
});
