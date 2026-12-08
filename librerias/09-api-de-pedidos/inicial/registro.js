// Lo que la página muestra de la API (ya está hecho): cada petición que llega a /api, con su
// respuesta y las sentencias SQL que corrió mientras tanto. No es parte de la API: es la ventana
// para verla trabajar. También entrega los archivos de publico/ cuando el servidor es node:http.
import { AsyncLocalStorage } from 'node:async_hooks';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, sep } from 'node:path';

const MAXIMO = 60;
let numero = 0;

/** Las últimas peticiones, la más nueva al final */
export const actividad = [];

// AsyncLocalStorage guarda «la petición de ahora» a lo largo de todo lo que hace, también
// después de un await: así cada sentencia SQL sabe a qué petición pertenece
const enCurso = new AsyncLocalStorage();

/** db.js le pasa cada sentencia que corre SQLite (la opción verbose de better-sqlite3) */
export function anotarConsulta(sql) {
  enCurso.getStore()?.consultas.push(String(sql).replace(/(\d)\.0\b/g, '$1'));
}

/** Envuelve a quien atiende: anota las peticiones a /api (menos /api/actividad, que es la página mirando) */
export function conRegistro(atender) {
  return (pedido, respuesta) => {
    const url = new URL(pedido.url, 'http://localhost');
    if (!url.pathname.startsWith('/api/') || url.pathname === '/api/actividad') return atender(pedido, respuesta);
    const entrada = { n: ++numero, hora: Date.now(), metodo: pedido.method, ruta: url.pathname + url.search, estado: null, ms: null, servidor: null, cuerpo: null, respuesta: null, consultas: [] };
    const inicio = performance.now();
    // La respuesta se copia al salir (res.end), sea de node:http o de Express
    const end = respuesta.end;
    respuesta.end = function (datos, ...resto) {
      if (datos && /json/.test(String(respuesta.getHeader('content-type')))) entrada.respuesta = String(datos).slice(0, 2000);
      return end.call(this, datos, ...resto);
    };
    respuesta.on('finish', () => {
      entrada.estado = respuesta.statusCode;
      entrada.ms = Math.round(performance.now() - inicio);
      entrada.servidor = pedido.app ? 'Express' : 'node:http';
      // El cuerpo lo deja leerJSON (node:http) o express.json(); las claves no se anotan
      const cuerpo = pedido.body ?? pedido.cuerpo;
      if (cuerpo && typeof cuerpo === 'object') entrada.cuerpo = JSON.stringify(cuerpo, (k, v) => (k === 'clave' ? '••••••' : v));
      actividad.push(entrada);
      if (actividad.length > MAXIMO) actividad.shift();
    });
    return enCurso.run(entrada, () => atender(pedido, respuesta));
  };
}

const TIPOS = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };

/** Entrega un archivo de la carpeta (y nada de afuera). Devuelve false si no existe */
export async function entregarArchivo(carpeta, ruta, respuesta) {
  const archivo = normalize(join(carpeta, decodeURIComponent(ruta === '/' ? '/index.html' : ruta)));
  if (!archivo.startsWith(carpeta + sep)) return false;
  try {
    const datos = await readFile(archivo);
    respuesta.writeHead(200, { 'Content-Type': TIPOS[extname(archivo)] ?? 'application/octet-stream' });
    respuesta.end(datos);
    return true;
  } catch {
    return false;
  }
}
