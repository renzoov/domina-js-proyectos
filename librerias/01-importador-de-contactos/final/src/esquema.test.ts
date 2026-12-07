// Pruebas del esquema: lo que pasa, lo que no, y con qué mensaje.
import { describe, expect, it } from 'vitest';
import { esquemaSocio, revisar, type Crudo } from './esquema';

const bien: Crudo = { nombre: ' Lucía Quispe ', correo: 'lucia.quispe@gmail.com', telefono: '987 654 321', fecha: '12/03/1994' };

describe('el esquema (paso 1)', () => {
  it('limpia una fila buena: sin espacios de más, el teléfono junto y la fecha como ISO', () => {
    expect(esquemaSocio.parse(bien)).toEqual({ nombre: 'Lucía Quispe', correo: 'lucia.quispe@gmail.com', telefono: '987654321', fecha: '1994-03-12' });
  });
  it('acepta el teléfono con guiones', () => {
    expect(esquemaSocio.parse({ ...bien, telefono: '998-120-456' }).telefono).toBe('998120456');
  });
  it('no deja pasar un 31 de febrero', () => {
    expect(esquemaSocio.safeParse({ ...bien, fecha: '31/02/1998' }).success).toBe(false);
  });
  it('acepta el 29 de febrero de un año bisiesto', () => {
    expect(esquemaSocio.parse({ ...bien, fecha: '29/02/2000' }).fecha).toBe('2000-02-29');
  });
});

describe('revisar (paso 2)', () => {
  it('una fila buena trae el socio', () => {
    const r = revisar(bien);
    expect(r.ok && r.socio.nombre).toBe('Lucía Quispe');
  });
  it.each([
    ['correo', 'valeria.rojas@@hotmail.com', 'El correo tiene más de una @'],
    ['correo', 'sebastian rios@gmail.com', 'El correo no puede tener espacios'],
    ['correo', 'ana.gmail.com', 'Al correo le falta la @'],
    ['correo', 'ana@gmail', 'El correo no es válido'],
    ['correo', '', 'Falta el correo'],
    ['telefono', '98765', 'Tiene 5 dígitos: un celular tiene 9'],
    ['telefono', '', 'Falta el teléfono'],
    ['telefono', '01 425 7788', 'Un celular empieza con 9'],
    ['telefono', '9xxxxxxxx', 'El teléfono solo lleva números'],
    ['fecha', '31/02/1998', 'Esa fecha no existe'],
    ['fecha', '1994-03-12', 'Escríbela así: 12/03/1994'],
    ['nombre', '  ', 'Falta el nombre'],
  ] as const)('%s «%s» → «%s»', (campo, valor, mensaje) => {
    const r = revisar({ ...bien, [campo]: valor });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.errores).toEqual({ [campo]: mensaje });
  });
  it('junta los errores de varios campos, uno por campo', () => {
    const r = revisar({ nombre: 'Ana', correo: 'x', telefono: '1', fecha: '' });
    expect(!r.ok && Object.keys(r.errores).sort()).toEqual(['correo', 'fecha', 'telefono']);
  });
});
