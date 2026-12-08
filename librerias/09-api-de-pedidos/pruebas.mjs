// Pruebas de Todo o nada, la API de pedidos con Drizzle, una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js), con los archivos tal como
// quedan después de cada paso y las librerías de final/node_modules, enlazadas:
//   - preparar(dir, k) deja la base como la deja quien sigue la guía hasta el paso k: las migraciones
//     de esos pasos, aplicadas con drizzle-kit migrate, y la semilla corrida;
//   - las pruebas (donde: 'node') hablan con `node servidor.js` por http, como la página, y miran la
//     base con better-sqlite3.

import { existsSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';

// En qué paso se crea cada migración (su archivo termina en _nombre.sql)
const MIGRACIONES = { productos: 2, usuarios: 5, pedidos: 8 };

function drizzleKit(dir, ...args) {
  return spawnSync(process.execPath, [join(dir, 'node_modules', 'drizzle-kit', 'bin.cjs'), ...args], {
    cwd: dir,
    encoding: 'utf8',
    env: { ...process.env, NODE_NO_WARNINGS: '1' },
  });
}

const breve = (r) => (r.stderr || r.stdout || '').trim().split('\n').filter((l) => l.trim()).slice(-3).join(' / ');

export async function preparar(dir, k) {
  for (const f of ['tienda.db', 'tienda.db-journal', 'tienda.db-wal', 'tienda.db-shm']) rmSync(join(dir, f), { force: true });
  // Solo las migraciones de los pasos hechos: sus .sql, sus fotos del esquema y sus filas del diario
  const carpeta = join(dir, 'drizzle');
  const diario = join(carpeta, 'meta', '_journal.json');
  if (existsSync(diario)) {
    const j = JSON.parse(readFileSync(diario, 'utf8'));
    const quedan = j.entries.filter((e) => (MIGRACIONES[e.tag.replace(/^\d+_/, '')] ?? Infinity) <= k);
    for (const e of j.entries) {
      if (quedan.includes(e)) continue;
      rmSync(join(carpeta, `${e.tag}.sql`), { force: true });
      rmSync(join(carpeta, 'meta', `${String(e.idx).padStart(4, '0')}_snapshot.json`), { force: true });
    }
    if (quedan.length) writeFileSync(diario, JSON.stringify({ ...j, entries: quedan }, null, 2));
    else rmSync(carpeta, { recursive: true, force: true });
  }
  if (k < 2) return null;
  const migrar = drizzleKit(dir, 'migrate');
  if (migrar.status !== 0) return `drizzle-kit migrate: ${breve(migrar)}`;
  // El esquema de este paso tiene que ser justo lo que dejan sus migraciones: generate no arma nada
  const revisar = drizzleKit(dir, 'generate', '--name', 'revisar');
  for (const f of existsSync(carpeta) ? readdirSync(carpeta) : []) if (f.endsWith('_revisar.sql')) return 'el esquema no coincide con las migraciones';
  if (revisar.status !== 0) return `drizzle-kit generate: ${breve(revisar)}`;
  if (k >= 3) {
    const semilla = spawnSync(process.execPath, ['semilla.js'], { cwd: dir, encoding: 'utf8' });
    if (semilla.status !== 0) return `la semilla: ${breve(semilla)}`;
  }
  return null;
}

/** Lee la base del paso (con better-sqlite3, de final/node_modules) */
function consultar(dir, sql, ...valores) {
  const Database = createRequire(join(dir, 'package.json'))('better-sqlite3');
  const db = new Database(join(dir, 'tienda.db'), { readonly: true, fileMustExist: true });
  try {
    return db.prepare(sql).all(...valores);
  } finally {
    db.close();
  }
}
const columnas = (dir, tabla) => consultar(dir, `SELECT name FROM pragma_table_info('${tabla}')`).map((c) => c.name);
const migradas = (dir) => consultar(dir, 'SELECT COUNT(*) n FROM __drizzle_migrations')[0].n;
const stock = (dir, id) => consultar(dir, 'SELECT stock FROM productos WHERE id = ?', id)[0]?.stock;

async function json(url, { metodo = 'GET', cuerpo, token, crudo } = {}) {
  const cabeceras = {};
  if (cuerpo !== undefined || crudo !== undefined) cabeceras['Content-Type'] = 'application/json';
  if (token) cabeceras.Authorization = `Bearer ${token}`;
  const r = await fetch(url, { method: metodo, headers: cabeceras, body: crudo ?? (cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined) });
  const tipo = r.headers.get('content-type') ?? '';
  return { estado: r.status, datos: tipo.includes('json') ? await r.json() : null };
}

const entrar = (b, correo, clave = 'tornillo-flojo') => json(`${b}/api/entrar`, { metodo: 'POST', cuerpo: { correo, clave } });
const tokenDe = async (b, correo) => (await entrar(b, correo)).datos?.token;
const pedir = (b, token, items) => json(`${b}/api/pedidos`, { metodo: 'POST', cuerpo: { items }, token });

export const pruebas = [
  {
    paso: 1,
    donde: 'node',
    que: 'node:http entrega la página de publico/ (y nada de afuera), contesta /api/actividad y da 404 en JSON a lo que no existe',
    codigo: async (b) => {
      const pagina = await fetch(`${b}/`);
      const html = await pagina.text();
      const fuera = await Promise.all(['/servidor.js', '/package.json', '/../servidor.js', '/%2e%2e/servidor.js'].map((r) => fetch(b + r)));
      const actividad = await json(`${b}/api/actividad`);
      const nada = await json(`${b}/api/nada`);
      return pagina.status === 200 && html.includes('Todo o nada') && fuera.every((r) => r.status === 404)
        && actividad.estado === 200 && Array.isArray(actividad.datos) && nada.estado === 404 && typeof nada.datos?.error === 'string';
    },
  },
  {
    paso: 2,
    donde: 'node',
    que: 'esquema.js tiene la tabla productos, y la migración la creó en la base',
    codigo: async (b, dir) => {
      const cols = columnas(dir, 'productos');
      return migradas(dir) >= 1 && ['id', 'nombre', 'precio', 'stock', 'dibujo', 'color'].every((c) => cols.includes(c));
    },
  },
  {
    paso: 3,
    donde: 'node',
    que: 'la semilla deja los 40 productos con los precios en céntimos, y correrla otra vez no duplica y vuelve el stock a lo de siempre',
    codigo: async (b, dir) => {
      const antes = consultar(dir, 'SELECT COUNT(*) n FROM productos')[0].n;
      const martillo = consultar(dir, "SELECT precio, stock FROM productos WHERE id = 'p01'")[0];
      const Database = createRequire(join(dir, 'package.json'))('better-sqlite3');
      const db = new Database(join(dir, 'tienda.db'));
      db.prepare("UPDATE productos SET stock = 0 WHERE id = 'p07'").run();
      db.close();
      const otra = spawnSync(process.execPath, ['semilla.js'], { cwd: dir, encoding: 'utf8' });
      return antes === 40 && martillo?.precio === 2490 && otra.status === 0
        && consultar(dir, 'SELECT COUNT(*) n FROM productos')[0].n === 40 && stock(dir, 'p07') === 2;
    },
  },
  {
    paso: 4,
    donde: 'node',
    que: 'GET /api/productos pagina con limit y offset, Zod rechaza una página que no existe (400 con el campo) y /api/productos/:id trae uno o 404',
    codigo: async (b) => {
      const p2 = await json(`${b}/api/productos?pagina=2&por=3`);
      const solo = await json(`${b}/api/productos`);
      const cero = await json(`${b}/api/productos?pagina=0`);
      const mucho = await json(`${b}/api/productos?por=500`);
      const texto = await json(`${b}/api/productos?pagina=dos`);
      const uno = await json(`${b}/api/productos/p07`);
      const nada = await json(`${b}/api/productos/p99`);
      const act = (await json(`${b}/api/actividad`)).datos;
      return p2.estado === 200 && p2.datos.productos.map((p) => p.id).join() === 'p04,p05,p06' && p2.datos.total === 40 && p2.datos.paginas === 14
        && solo.datos.productos.length === 8 && solo.datos.pagina === 1
        && cero.estado === 400 && typeof cero.datos.campos?.pagina === 'string' && mucho.estado === 400 && texto.estado === 400
        && uno.estado === 200 && uno.datos.precio === 18900 && nada.estado === 404
        && act.some((e) => e.consultas.some((q) => /limit 3 offset 3/.test(q)));
    },
  },
  {
    paso: 5,
    donde: 'node',
    que: 'la migración usuarios crea la tabla con el correo único, y la semilla guarda 3 cuentas con un hash de argon2id',
    codigo: async (b, dir) => {
      const cuentas = consultar(dir, 'SELECT correo, clave FROM usuarios');
      const unico = consultar(dir, "SELECT 1 FROM sqlite_master WHERE type = 'index' AND sql LIKE '%UNIQUE%usuarios%correo%'").length === 1;
      return migradas(dir) >= 2 && unico && cuentas.length === 3 && cuentas.every((c) => /^\$argon2id\$v=19\$m=\d+,t=\d+,p=\d+\$/.test(c.clave));
    },
  },
  {
    paso: 6,
    donde: 'node',
    que: 'registro y entrada con argon2: la clave nunca sale ni se guarda tal cual, un correo repetido es 409, Zod revisa los datos, y el error es el mismo si falla el correo o la clave',
    codigo: async (b, dir) => {
      const nueva = await json(`${b}/api/registro`, { metodo: 'POST', cuerpo: { nombre: 'Dani Flores', correo: ' DANI@correo.pe', clave: 'una-clave-larga' } });
      const repetida = await json(`${b}/api/registro`, { metodo: 'POST', cuerpo: { nombre: 'Otra Dani', correo: 'dani@correo.pe', clave: 'una-clave-larga' } });
      const mala = await json(`${b}/api/registro`, { metodo: 'POST', cuerpo: { nombre: 'X', correo: 'no-es-correo', clave: 'corta' } });
      const guardada = consultar(dir, "SELECT clave FROM usuarios WHERE correo = 'dani@correo.pe'")[0]?.clave ?? '';
      const bien = await entrar(b, 'ana@correo.pe');
      const dani = await entrar(b, 'dani@correo.pe', 'una-clave-larga');
      const mal = await entrar(b, 'ana@correo.pe', 'otra-cosa');
      const nadie = await entrar(b, 'nadie@correo.pe');
      return nueva.estado === 201 && nueva.datos.usuario?.correo === 'dani@correo.pe' && !('clave' in nueva.datos.usuario)
        && repetida.estado === 409 && mala.estado === 400 && ['nombre', 'correo', 'clave'].every((c) => mala.datos.campos?.[c])
        && guardada.startsWith('$argon2id$') && !guardada.includes('una-clave-larga')
        && bien.estado === 200 && bien.datos.usuario.nombre === 'Ana Quispe' && !('clave' in bien.datos.usuario) && dani.estado === 200
        && mal.estado === 401 && nadie.estado === 401 && mal.datos.error === nadie.datos.error;
    },
  },
  {
    paso: 7,
    donde: 'node',
    que: 'entrar da un JWT de 15 minutos; /api/yo lo pide, y rechaza con 401 al que no lo trae, al tocado y al vencido',
    codigo: async (b, dir) => {
      const token = await tokenDe(b, 'ana@correo.pe');
      const [, pay] = (token ?? '').split('.');
      const contenido = JSON.parse(Buffer.from(pay ?? '', 'base64url').toString() || '{}');
      const yo = await json(`${b}/api/yo`, { token });
      const sin = await json(`${b}/api/yo`);
      const tocado = token.split('.').map((p, i) => (i === 1 ? Buffer.from(JSON.stringify({ ...contenido, sub: '2' })).toString('base64url') : p)).join('.');
      const deOtro = await json(`${b}/api/yo`, { token: tocado });
      const { SignJWT } = createRequire(join(dir, 'package.json'))('jose');
      const viejo = await new SignJWT({ nombre: 'Ana Quispe' }).setProtectedHeader({ alg: 'HS256' }).setSubject('1')
        .setIssuedAt(Math.floor(Date.now() / 1000) - 3600).setExpirationTime(Math.floor(Date.now() / 1000) - 60)
        .sign(new TextEncoder().encode('solo-para-practicar-cambialo-en-produccion'));
      const vencido = await json(`${b}/api/yo`, { token: viejo });
      return contenido.sub === '1' && contenido.exp - contenido.iat === 900 && yo.estado === 200 && yo.datos.id === 1 && yo.datos.nombre === 'Ana Quispe'
        && sin.estado === 401 && deOtro.estado === 401 && vencido.estado === 401 && /venció/.test(vencido.datos.error) && !/venció/.test(deOtro.datos.error);
    },
  },
  {
    paso: 8,
    donde: 'node',
    que: 'la migración pedidos crea las tablas pedidos y lineas, con sus claves foráneas',
    codigo: async (b, dir) => {
      const fk = consultar(dir, "SELECT \"table\" t FROM pragma_foreign_key_list('lineas')").map((f) => f.t).sort().join();
      return migradas(dir) === 3 && columnas(dir, 'pedidos').includes('usuarioId') && columnas(dir, 'lineas').includes('precio') && fk === 'pedidos,productos';
    },
  },
  {
    paso: 9,
    donde: 'node',
    que: 'el carrito se vuelve pedido en una transacción: con precios de la base, sin campos de más, y si falta una pieza no se descuenta ninguna (409)',
    codigo: async (b, dir) => {
      const ana = await tokenDe(b, 'ana@correo.pe');
      const caro = await tokenDe(b, 'caro@correo.pe');
      const sin = await pedir(b, null, [{ id: 'p01', cantidad: 1 }]);
      const ok = await pedir(b, ana, [{ id: 'p07', cantidad: 1 }, { id: 'p13', cantidad: 2 }]);
      const precio = await pedir(b, ana, [{ id: 'p01', cantidad: 1, precio: 1 }]);
      const negativa = await pedir(b, ana, [{ id: 'p01', cantidad: -2 }]);
      const doble = await pedir(b, ana, [{ id: 'p01', cantidad: 1 }, { id: 'p01', cantidad: 1 }]);
      const martillos = stock(dir, 'p01');
      const falta = await pedir(b, caro, [{ id: 'p01', cantidad: 1 }, { id: 'p07', cantidad: 3 }]);
      const noExiste = await pedir(b, caro, [{ id: 'p99', cantidad: 1 }]);
      const deAna = await json(`${b}/api/pedidos`, { token: ana });
      const deCaro = await json(`${b}/api/pedidos`, { token: caro });
      const act = (await json(`${b}/api/actividad`)).datos.filter((e) => e.ruta === '/api/pedidos' && e.metodo === 'POST');
      return sin.estado === 401 && ok.estado === 201 && ok.datos.total === 28880 && ok.datos.lineas.length === 2
        && stock(dir, 'p07') === 1 && stock(dir, 'p13') === 7
        && precio.estado === 400 && negativa.estado === 400 && doble.estado === 400
        && falta.estado === 409 && /Solo quedan 1/.test(falta.datos.error) && stock(dir, 'p01') === martillos && noExiste.estado === 404
        && consultar(dir, 'SELECT COUNT(*) n FROM pedidos')[0].n === 1 && consultar(dir, 'SELECT COUNT(*) n FROM lineas')[0].n === 2
        && deAna.datos.length === 1 && deAna.datos[0].lineas[0].producto?.nombre === 'Taladro percutor' && deCaro.datos.length === 0
        && act.some((e) => e.consultas[0]?.startsWith('BEGIN IMMEDIATE') && e.consultas.at(-1) === 'COMMIT')
        && act.some((e) => e.estado === 409 && e.consultas.at(-1) === 'ROLLBACK');
    },
  },
  {
    paso: 10,
    donde: 'node',
    que: 'la misma API, ahora con Express: atiende Express, sigue entregando la página y contesta igual al JSON roto y a lo que no existe',
    codigo: async (b) => {
      const pagina = await fetch(`${b}/`);
      const lista = await json(`${b}/api/productos?pagina=5`);
      const roto = await json(`${b}/api/entrar`, { metodo: 'POST', crudo: '{"correo": ' });
      const nada = await json(`${b}/api/nada`);
      const fuera = await fetch(`${b}/servidor.js`);
      const ultima = (await json(`${b}/api/actividad`)).datos.find((e) => e.ruta === '/api/productos?pagina=5');
      return pagina.status === 200 && (await pagina.text()).includes('Todo o nada') && lista.datos.productos.at(-1).id === 'p40'
        && roto.estado === 400 && roto.datos.error === 'El cuerpo no es JSON válido' && nada.estado === 404 && typeof nada.datos?.error === 'string'
        && fuera.status === 404 && ultima?.servidor === 'Express';
    },
  },
];
