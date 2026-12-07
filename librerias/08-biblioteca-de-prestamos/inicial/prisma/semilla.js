// prisma/semilla.js: la biblioteca con la que se empieza. La corre `npx prisma db seed` (está anotada
// en prisma.config.js) y se puede correr las veces que quieras: siempre deja lo mismo.
import bcrypt from 'bcrypt';
import { prisma } from '../db.js';

const SOCIOS = [
  { nombre: 'Ana Quispe', correo: 'ana@barrio.pe' },
  { nombre: 'Beto Huamán', correo: 'beto@barrio.pe' },
  { nombre: 'Caro Rojas', correo: 'caro@barrio.pe' },
  { nombre: 'Dani Flores', correo: 'dani@barrio.pe' },
  { nombre: 'Eli Torres', correo: 'eli@barrio.pe' },
];

const LIBROS = [
  ['Los ríos profundos', 'José María Arguedas', 1958],
  ['Pedro Páramo', 'Juan Rulfo', 1955],
  ['Rayuela', 'Julio Cortázar', 1963],
  ['Ficciones', 'Jorge Luis Borges', 1944],
  ['Trilce', 'César Vallejo', 1922],
  ['Aves sin nido', 'Clorinda Matto de Turner', 1889],
  ['Tradiciones peruanas', 'Ricardo Palma', 1872],
  ['La ciudad y los perros', 'Mario Vargas Llosa', 1963],
  ['El túnel', 'Ernesto Sabato', 1948],
  ['Los heraldos negros', 'César Vallejo', 1918],
  ['Platero y yo', 'Juan Ramón Jiménez', 1914],
  ['Don Quijote', 'Miguel de Cervantes', 1605],
  ['Ollantay', 'Anónimo', 1770],
  ['El mundo es ancho y ajeno', 'Ciro Alegría', 1941],
  ['Yawar fiesta', 'José María Arguedas', 1941],
  ['Cuentos andinos', 'Enrique López Albújar', 1920],
];

/** La clave de prueba de todos los socios (en la base queda solo su hash) */
const CLAVE_DE_PRUEBA = 'leer-mucho';

/** Qué libro tiene cada socio: [socio, libro, hace cuántos días se lo llevó] */
const PRESTAMOS = [
  [1, 1, 3],
  [3, 3, 16],
  [5, 5, 12],
  [2, 8, 8],
  [4, 12, 4],
];

// PASO 3: La semilla
// upsert es «actualízalo si existe, créalo si no»: busca por where (un campo @unique o el id) y usa
// update o create. Por eso la semilla se puede correr de nuevo sin duplicar socios ni libros.
// Los préstamos sí se borran y se crean otra vez (deleteMany y createMany), con fechas que cuentan
// desde hoy: así siempre hay alguno a punto de vencer.
// La clave (paso 6) y la fecha de devolución (paso 8) llegan después, cuando existan esas columnas.
// Para correrla: npx prisma db seed.

// Tu código va aquí

// FIN PASO 3
