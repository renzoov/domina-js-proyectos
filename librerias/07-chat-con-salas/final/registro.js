// registro.js: lo que el servidor anota mientras trabaja. Un console.log se lee bien, pero no se puede
// buscar ni filtrar: pino escribe una línea de JSON por cosa que pasa, con su hora y su nivel.
import pino from 'pino';

// PASO 3: El registro, con pino
// pino() arma el registro. Cada línea es un objeto JSON: {"level":30,"time":…,"msg":"…", y los datos
// que le pases}. Los niveles, de menos a más grave: debug (20), info (30), warn (40) y error (50).
// level dice desde cuál se escribe: con NIVEL=debug en la terminal se ve también el latido.
// base: { app: 'chat' } va en todas las líneas. redact borra campos antes de escribir: el texto de
// los mensajes es de la gente, y no tiene por qué quedar guardado en un registro.
// pino escribe JSON porque lo lee otro programa (un servicio de registros, jq). Para leerlo tú,
// npm run dev pasa la salida por pino-pretty, que la colorea en una línea por cosa.
export const registro = pino({
  level: process.env.NIVEL || 'info',
  base: { app: 'chat' },
  redact: { paths: ['texto', '*.texto'], censor: '[oculto]' },
});
// FIN PASO 3
