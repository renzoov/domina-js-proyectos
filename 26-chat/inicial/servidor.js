// Tambo, parte B: el servidor. Es Node sin librerías: node:http para la página, Server-Sent Events
// para el tiempo real y node:sqlite para el historial.
// Se corre desde esta carpeta con `node servidor.js` (Node 22.13 o más nuevo) y queda en http://localhost:3000.
// Otro puerto: PUERTO=4000 node servidor.js (en PowerShell: $env:PUERTO=4000; node servidor.js).

import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import tambo from './guion.js';

const { PERSONAS, SALAS, historialInicial, ACTORES, correrGuion } = tambo;
const PUERTO = Number(process.env.PUERTO ?? 3000);
const CARPETA = import.meta.dirname;

// PASO 8: servir la página con node:http
// createServer() recibe una función que se llama con cada pedido: el pedido (qué ruta, qué método,
// qué encabezados) y la respuesta, que se escribe de a poco y se cierra con end().
// Las rutas de la API van en el objeto rutas; todo lo demás que se pida con GET es un archivo.

// Tu código va aquí

// FIN PASO 8


// PASO 9: tiempo real con Server-Sent Events
// GET /eventos no termina nunca: la respuesta queda abierta y el servidor escribe en ella cada vez
// que pasa algo, con el formato de SSE («data: …» y una línea vacía). Mientras tanto, el event loop
// de Node sigue atendiendo a todos los demás: una conexión abierta no ocupa a nadie.
// POST /enviar recibe lo que manda una pestaña (un mensaje, un latido…) y se lo pasa a todas.

// Tu código va aquí

// FIN PASO 9


// PASO 10: el historial en node:sqlite, y ponerse al día al reconectar
// DatabaseSync abre (o crea) la base de datos en un archivo. Es síncrona: cada consulta frena el
// event loop un instante, pero para un chat chico son microsegundos. Las consultas se preparan
// una vez y se usan muchas, con «?» en lugar de los valores: así nadie puede colar SQL en un mensaje.

// Tu código va aquí

// FIN PASO 10


// PASO 11: no confiar en lo que llega
// Cualquiera puede mandar cualquier cosa a POST /enviar, no solo tu página: con curl, con un script…
// Así que el servidor revisa todo: quién, dónde, qué tan largo y qué tan seguido. Y arma el mensaje
// de nuevo con solo los campos que conoce, con la hora del servidor. Los encabezados de seguridad le
// dicen al navegador que solo cargue lo de este mismo sitio (CSP) y que no adivine tipos de archivo.

// Tu código va aquí

// FIN PASO 11
