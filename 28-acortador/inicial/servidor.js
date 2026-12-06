// Cortito: un servidor de enlaces cortos, hecho con Node y sin librerías.
// localhost:3000/cusco te lleva al enlace largo, y cada visita queda contada en node:sqlite.
// Se corre con `npm run dev`, que es `node --watch --env-file=.env servidor.js` (Node 22.13 o más nuevo).
// El panel (la carpeta publico/) muestra los enlaces, sus clics y los pedidos en vivo.

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';
import { ENLACES, clicsDeEjemplo } from './semilla.js';

// Lo que cambia de una computadora a otra viene de las variables de entorno: --env-file las lee de .env
const PUERTO = Number(process.env.PUERTO ?? 3000);
const BASE = process.env.BASE ?? 'enlaces.db'; // ':memory:' en las pruebas: una base que no toca el disco
const CLAVE_PANEL = process.env.CLAVE_PANEL ?? randomBytes(9).toString('base64url');
const CARPETA = fileURLToPath(new URL('publico', import.meta.url)); // lo único que se entrega tal cual
// ¿Lo corrieron (node servidor.js) o lo importaron (las pruebas)? Solo si lo corrieron, escucha
const esPrincipal = Boolean(process.argv[1]) && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

// PASO 1: el servidor y sus rutas
// Cada ruta es un método y un camino, con partes que cambian (:clave). Lo que no es una ruta ni un
// archivo del panel es una clave corta: GET /cusco.

// Tu código va aquí

// FIN PASO 1


// PASO 2: la base de datos (node:sqlite)
// Dos tablas: los enlaces, y un clic por fila. Las consultas se preparan una vez y se usan muchas,
// siempre con «?»: los datos viajan aparte del SQL y nunca se mezclan con él.

// Tu código va aquí

// FIN PASO 2


// PASO 3: redirigir y contar el clic
// 302 y no 301: un 301 el navegador lo recuerda para siempre, y la próxima vez ni pregunta (y no se
// cuenta). La cookie «visitante» dice si es alguien nuevo; HttpOnly: ningún script la puede leer.

// Tu código va aquí

// FIN PASO 3


// PASO 4: validar el destino (que nadie use Cortito para engañar)
// Un acortador esconde adónde lleva el enlace: es justo lo que busca quien quiere engañar. Por eso
// solo acepta http y https, sin usuario ni contraseña antes de la @ y sin apuntar a sí mismo.

// Tu código va aquí

// FIN PASO 4


// PASO 5: entrar al panel, crear y borrar
// Solo quien sabe la clave del panel (en .env) crea y borra. Al entrar recibe una cookie de sesión:
// HttpOnly (ningún script la lee) y SameSite=Strict (otro sitio no puede mandarla en tu nombre).

// Tu código va aquí

// FIN PASO 5


// PASO 6: las estadísticas de un enlace
// SQLite agrupa los clics por día y cuenta las personas distintas. El panel muestra el resultado y
// también la consulta misma, tal como corre.

// Tu código va aquí

// FIN PASO 6


// PASO 7: encabezados de seguridad
// Le dicen al navegador qué puede hacer la página: solo scripts y estilos de este mismo servidor (CSP),
// que no adivine el tipo de un archivo, que no la meta en un iframe de otro sitio y que no cuente
// de dónde viene la gente cuando sale del panel.

// Tu código va aquí

// FIN PASO 7


// PASO 8: los pedidos en vivo (Server-Sent Events)
// Cada pedido que termina se anota y se manda al panel por un stream que no se cierra. Se anota el
// nombre de cada cookie, nunca su valor: una sesión anotada sería una sesión robada.

// Tu código va aquí

// FIN PASO 8
