// Pruebas de El esquema vivo, la biblioteca con Prisma, una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js), con los archivos tal como
// quedan después de cada paso y las librerías de final/node_modules, enlazadas:
//   - preparar(dir, k) deja la base como la deja quien sigue la guía hasta el paso k: las migraciones
//     de esos pasos, aplicadas (prisma migrate deploy), el cliente generado y la semilla corrida;
//   - las pruebas (donde: 'node') hablan con `node servidor.js` por http, como la página, y miran la
//     base con better-sqlite3.

import { existsSync, readdirSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

// En qué paso se crea cada migración (su carpeta termina en _nombre)
const MIGRACIONES = { init: 2, sesiones: 5, vence: 8, renovaciones: 9 };

function prisma(dir, ...args) {
  return spawnSync(process.execPath, [join(dir, 'node_modules', 'prisma', 'build', 'index.js'), ...args], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, PRISMA_HIDE_UPDATE_MESSAGE: '1', NODE_NO_WARNINGS: '1' },
  });
}

const breve = (r) => (r.stderr || r.stdout || '').trim().split('\n').filter((l) => l.trim()).slice(-3).join(' / ');

export async function preparar(dir, k) {
  for (const f of ['biblioteca.db', 'biblioteca.db-journal']) rmSync(join(dir, f), { force: true });
  const carpeta = join(dir, 'prisma', 'migrations');
  for (const nombre of existsSync(carpeta) ? readdirSync(carpeta) : []) {
    const paso = MIGRACIONES[nombre.replace(/^\d+_/, '')];
    if (paso === undefined || paso > k) rmSync(join(carpeta, nombre), { recursive: true, force: true });
  }
  if (k < 2) return null;
  const deploy = prisma(dir, 'migrate', 'deploy');
  if (deploy.status !== 0) return `migrate deploy: ${breve(deploy)}`;
  // El esquema de este paso tiene que ser justo lo que dejan sus migraciones
  const diff = prisma(dir, 'migrate', 'diff', '--from-config-datasource', '--to-schema', 'prisma/schema.prisma', '--exit-code');
  if (diff.status !== 0) return `el esquema no coincide con las migraciones: ${breve(diff)}`;
  const generar = prisma(dir, 'generate');
  if (generar.status !== 0) return `generate: ${breve(generar)}`;
  if (k >= 3) {
    const semilla = spawnSync(process.execPath, ['prisma/semilla.js'], { cwd: dir, encoding: 'utf8' });
    if (semilla.status !== 0) return `la semilla: ${breve(semilla)}`;
  }
  return null;
}

/** La base del paso, para leerla (con better-sqlite3, de final/node_modules) */
function base(dir) {
  const Database = createRequire(join(dir, 'package.json'))('better-sqlite3');
  return new Database(join(dir, 'biblioteca.db'), { readonly: true, fileMustExist: true });
}
function consultar(dir, sql, ...valores) {
  const db = base(dir);
  try {
    return db.prepare(sql).all(...valores);
  } finally {
    db.close();
  }
}

async function json(url, opciones = {}) {
  const r = await fetch(url, {
    ...opciones,
    headers: { ...(opciones.body ? { 'Content-Type': 'application/json' } : {}), ...opciones.headers },
    body: opciones.body ? JSON.stringify(opciones.body) : undefined,
  });
  const tipo = r.headers.get('content-type') ?? '';
  return { estado: r.status, r, datos: tipo.includes('json') ? await r.json() : null };
}

/** Entra como un socio y devuelve la cookie de su sesión (o null) */
async function entrar(baseUrl, correo, clave = 'leer-mucho') {
  const { estado, r } = await json(`${baseUrl}/api/entrar`, { method: 'POST', body: { correo, clave } });
  if (estado !== 200) return null;
  const cookie = r.headers.get('set-cookie') ?? '';
  return { cookie: cookie.split(';')[0], completa: cookie };
}

const columnas = (dir, tabla) => consultar(dir, `SELECT name FROM pragma_table_info('${tabla}')`).map((c) => c.name);
const DIA = 86_400_000;

export const pruebas = [
  {
    paso: 1,
    donde: 'node',
    que: 'Express entrega la página de publico/ (y nada de afuera) y /api/esquema contesta con el schema.prisma',
    codigo: async (b) => {
      const pagina = await fetch(`${b}/`);
      const html = await pagina.text();
      const fuera = await Promise.all(['/servidor.js', '/package.json', '/prisma/schema.prisma'].map((r) => fetch(b + r)));
      const { estado, datos } = await json(`${b}/api/esquema`);
      return pagina.status === 200 && html.includes('El esquema') && fuera.every((r) => r.status === 404)
        && estado === 200 && datos.esquema.includes('generator client') && Array.isArray(datos.migraciones) && Array.isArray(datos.tablas);
    },
  },
  {
    paso: 2,
    donde: 'node',
    que: 'el esquema tiene Socio, Libro y Prestamo, y la migración init los creó en la base',
    codigo: async (b, dir) => {
      const { datos } = await json(`${b}/api/esquema`);
      const tablas = Object.fromEntries(datos.tablas.map((t) => [t.nombre, t.columnas.map((c) => c.nombre)]));
      const init = datos.migraciones.find((m) => m.nombre.endsWith('_init'));
      return Boolean(init?.aplicada) && ['Socio', 'Libro', 'Prestamo'].every((t) => tablas[t])
        && tablas.Prestamo.includes('socioId') && tablas.Prestamo.includes('devuelto') && tablas.Socio.includes('correo')
        && consultar(dir, "SELECT 1 FROM sqlite_master WHERE name = 'Socio_correo_key'").length === 1;
    },
  },
  {
    paso: 3,
    donde: 'node',
    que: 'la semilla deja 5 socios, 16 libros y 5 préstamos, y correrla otra vez no duplica nada',
    codigo: async (b, dir) => {
      const contar = () => consultar(dir, 'SELECT (SELECT COUNT(*) FROM Socio) s, (SELECT COUNT(*) FROM Libro) l, (SELECT COUNT(*) FROM Prestamo WHERE devuelto IS NULL) p')[0];
      const antes = contar();
      const otra = spawnSync(process.execPath, ['prisma/semilla.js'], { cwd: dir, encoding: 'utf8' });
      const despues = contar();
      const ok = (c) => c.s === 5 && c.l === 16 && c.p === 5;
      return otra.status === 0 && ok(antes) && ok(despues);
    },
  },
  {
    paso: 4,
    donde: 'node',
    que: 'GET /api/libros trae los 16 libros, con el préstamo activo y el nombre del socio (sin su correo)',
    codigo: async (b) => {
      const { estado, datos } = await json(`${b}/api/libros`);
      if (estado !== 200 || datos.length !== 16) return false;
      const afuera = datos.filter((l) => l.prestamo);
      const rayuela = datos.find((l) => l.titulo === 'Rayuela');
      const consultas = await json(`${b}/api/consultas`);
      return afuera.length === 5 && rayuela.prestamo?.socio?.nombre === 'Caro Rojas' && !('correo' in rayuela.prestamo.socio)
        && datos[0].titulo === 'Aves sin nido' && consultas.estado === 200 && consultas.datos.some((c) => /SELECT/.test(c.sql));
    },
  },
  {
    paso: 5,
    donde: 'node',
    que: 'la migración sesiones crea la tabla Sesion y agrega Socio.clave, sin perder los socios',
    codigo: async (b, dir) => {
      const { datos } = await json(`${b}/api/esquema`);
      const ses = datos.migraciones.find((m) => m.nombre.endsWith('_sesiones'));
      return Boolean(ses?.aplicada) && columnas(dir, 'Socio').includes('clave') && columnas(dir, 'Sesion').includes('expira')
        && consultar(dir, 'SELECT COUNT(*) n FROM Socio')[0].n === 5;
    },
  },
  {
    paso: 6,
    donde: 'node',
    que: 'entrar: la base guarda un hash de bcrypt; con la clave mal es 401; bien, una sesión en una cookie HttpOnly; salir la borra',
    codigo: async (b, dir) => {
      const hash = consultar(dir, "SELECT clave FROM Socio WHERE correo = 'ana@barrio.pe'")[0]?.clave ?? '';
      if (!/^\$2[aby]\$10\$/.test(hash)) return false;
      const mal = await json(`${b}/api/entrar`, { method: 'POST', body: { correo: 'ana@barrio.pe', clave: 'otra' } });
      const nadie = await json(`${b}/api/entrar`, { method: 'POST', body: { correo: 'nadie@barrio.pe', clave: 'leer-mucho' } });
      if (mal.estado !== 401 || nadie.estado !== 401 || mal.datos?.error !== nadie.datos?.error) return false;
      const sesion = await entrar(b, 'ANA@barrio.pe ');
      if (!sesion || !/HttpOnly/i.test(sesion.completa) || !/SameSite=Lax/i.test(sesion.completa)) return false;
      const yo = await json(`${b}/api/yo`, { headers: { cookie: sesion.cookie } });
      const filas = consultar(dir, 'SELECT COUNT(*) n FROM Sesion')[0].n;
      const sinCookie = await json(`${b}/api/yo`);
      await json(`${b}/api/salir`, { method: 'POST', headers: { cookie: sesion.cookie } });
      const despues = await json(`${b}/api/yo`, { headers: { cookie: sesion.cookie } });
      return yo.estado === 200 && yo.datos.nombre === 'Ana Quispe' && !('clave' in yo.datos) && yo.datos.prestamos.length === 1
        && filas === 1 && sinCookie.estado === 401 && despues.estado === 401 && consultar(dir, 'SELECT COUNT(*) n FROM Sesion')[0].n === 0;
    },
  },
  {
    paso: 7,
    donde: 'node',
    que: 'prestar y devolver: solo con sesión, un libro prestado no sale otra vez, hasta 3 por socio, y solo devuelves los tuyos',
    codigo: async (b) => {
      const sinSesion = await json(`${b}/api/prestamos`, { method: 'POST', body: { libroId: 2 } });
      const ana = await entrar(b, 'ana@barrio.pe');
      const beto = await entrar(b, 'beto@barrio.pe');
      if (sinSesion.estado !== 401 || !ana || !beto) return false;
      const llevar = (quien, libroId) => json(`${b}/api/prestamos`, { method: 'POST', body: { libroId }, headers: { cookie: quien.cookie } });
      const p1 = await llevar(ana, 2);
      const otraVez = await llevar(beto, 2);
      const noExiste = await llevar(ana, 999);
      const p2 = await llevar(ana, 4);
      const cuarto = await llevar(ana, 6);
      const ajeno = await json(`${b}/api/prestamos/${p1.datos?.id}/devolver`, { method: 'POST', headers: { cookie: beto.cookie } });
      const devolver = await json(`${b}/api/prestamos/${p1.datos?.id}/devolver`, { method: 'POST', headers: { cookie: ana.cookie } });
      const deNuevo = await json(`${b}/api/prestamos/${p1.datos?.id}/devolver`, { method: 'POST', headers: { cookie: ana.cookie } });
      const libros = (await json(`${b}/api/libros`)).datos;
      return p1.estado === 201 && p1.datos.libro.titulo === 'Pedro Páramo' && otraVez.estado === 409 && noExiste.estado === 404
        && p2.estado === 201 && cuarto.estado === 409 && ajeno.estado === 404 && devolver.estado === 204 && deNuevo.estado === 404
        && !libros.find((l) => l.id === 2).prestamo && libros.find((l) => l.id === 4).prestamo?.socioId === 1;
    },
  },
  {
    paso: 8,
    donde: 'node',
    que: 'cada préstamo vence a los 14 días, /api/vencidos trae el de Caro, y con un vencido no te llevas otro',
    codigo: async (b, dir) => {
      const vencidos = await json(`${b}/api/vencidos`);
      if (vencidos.estado !== 200 || vencidos.datos.length !== 1 || vencidos.datos[0].libro.titulo !== 'Rayuela') return false;
      const caro = await entrar(b, 'caro@barrio.pe');
      const dani = await entrar(b, 'dani@barrio.pe');
      const deCaro = await json(`${b}/api/prestamos`, { method: 'POST', body: { libroId: 2 }, headers: { cookie: caro.cookie } });
      const antes = Date.now();
      const deDani = await json(`${b}/api/prestamos`, { method: 'POST', body: { libroId: 2 }, headers: { cookie: dani.cookie } });
      const vence = new Date(deDani.datos?.vence).getTime() - antes;
      return deCaro.estado === 409 && deDani.estado === 201 && Math.abs(vence - 14 * DIA) < 60_000
        && consultar(dir, 'SELECT COUNT(*) n FROM Prestamo WHERE vence IS NULL')[0].n === 0;
    },
  },
  {
    paso: 9,
    donde: 'node',
    que: 'renovar suma 7 días hasta 2 veces; un vencido no se renueva',
    codigo: async (b, dir) => {
      const ana = await entrar(b, 'ana@barrio.pe');
      const caro = await entrar(b, 'caro@barrio.pe');
      const id = consultar(dir, 'SELECT id FROM Prestamo WHERE socioId = 1 AND devuelto IS NULL')[0]?.id;
      const antes = new Date(consultar(dir, 'SELECT vence FROM Prestamo WHERE id = ?', id)[0].vence).getTime();
      const renovar = (quien, n) => json(`${b}/api/prestamos/${n}/renovar`, { method: 'POST', headers: { cookie: quien.cookie } });
      const r1 = await renovar(ana, id);
      const r2 = await renovar(ana, id);
      const r3 = await renovar(ana, id);
      const vencido = consultar(dir, 'SELECT id FROM Prestamo WHERE socioId = 3 AND devuelto IS NULL')[0]?.id;
      const rc = await renovar(caro, vencido);
      const ajeno = await renovar(caro, id);
      return r1.estado === 200 && Math.abs(new Date(r1.datos.vence).getTime() - antes - 7 * DIA) < 1000 && r1.datos.renovaciones === 1
        && r2.estado === 200 && r2.datos.renovaciones === 2 && r3.estado === 409 && rc.estado === 409 && ajeno.estado === 404;
    },
  },
];
