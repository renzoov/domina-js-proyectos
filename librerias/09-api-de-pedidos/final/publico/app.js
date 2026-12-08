// La página de Todo o nada (ya está hecha): usa la API como lo haría la tienda, y muestra lo que
// pasa adentro. Pide /api/actividad cada segundo: ahí registro.js deja cada petición con las
// sentencias que corrió SQLite. Cuando llega un pedido, el tubo del centro las muestra una por una.
// Si la API todavía no tiene una ruta (porque es de un paso que viene), la página lo dice y sigue.

const $ = (selector) => document.querySelector(selector);
const POR_PAGINA = 8;
const CLAVE_TOKEN = 'don-lucho:token';
const TEXTO = { 200: 'OK', 201: 'Created', 400: 'Bad Request', 401: 'Unauthorized', 404: 'Not Found', 409: 'Conflict', 413: 'Payload Too Large', 500: 'Internal Server Error' };

let token = localStorage.getItem(CLAVE_TOKEN);
let pagina = 1;
let paginas = 1;
let visibles = [];
const carrito = new Map(); // id → { producto, cantidad }
let registrando = false;

const sol = (centimos) => `S/ ${(centimos / 100).toFixed(2)}`;
const escapar = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const dibujo = (p) => `<svg class="dib" viewBox="0 0 150 130" style="--c:${escapar(p.color)}" aria-hidden="true"><use href="#d-${escapar(p.dibujo)}"/></svg>`;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

/** Una petición a la API. Con el token, si hay. Devuelve { estado, datos } (o lanza si no hay servidor) */
async function api(metodo, ruta, cuerpo, conToken = token) {
  const cabeceras = {};
  if (cuerpo) cabeceras['Content-Type'] = 'application/json';
  if (conToken) cabeceras.Authorization = `Bearer ${conToken}`;
  const r = await fetch(ruta, { method: metodo, headers: cabeceras, body: cuerpo ? JSON.stringify(cuerpo) : undefined, cache: 'no-store' });
  $('#caido').hidden = true;
  let datos = null;
  try {
    datos = await r.json();
  } catch {}
  return { estado: r.status, datos };
}

function caido() {
  $('#caido').hidden = false;
}

// ── La cuenta y el token ──
const desde64 = (t) => JSON.parse(decodeURIComponent(escape(atob(t.replace(/-/g, '+').replace(/_/g, '/')))));
const a64 = (o) => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');

/** Lo que dice el contenido del token (se lee sin la clave: no es secreto) */
function contenido(t) {
  try {
    return desde64(t.split('.')[1]);
  } catch {
    return null;
  }
}

function pintarCuenta() {
  const yo = token && contenido(token);
  $('#entrar').hidden = Boolean(yo);
  $('#yo').hidden = !yo;
  $('#pista').hidden = Boolean(yo);
  if (!yo) return;
  $('#av').textContent = (yo.nombre ?? '?').split(' ').map((p) => p[0]).join('').slice(0, 2);
  $('#yo-nombre').textContent = yo.nombre ?? `Usuario ${yo.sub}`;
  const queda = Math.round(yo.exp - Date.now() / 1000);
  const t = $('#yo-token');
  t.textContent = queda > 0 ? `el token vale ${Math.floor(queda / 60)}:${String(queda % 60).padStart(2, '0')} más` : 'el token venció';
  t.classList.toggle('poco', queda < 120);
}
setInterval(pintarCuenta, 1000);

function pista(texto, mal = true) {
  const p = $('#pista');
  p.hidden = false;
  p.textContent = texto;
  p.classList.toggle('mal', mal);
}

$('#registro').addEventListener('click', () => {
  registrando = !registrando;
  $('#nombre').hidden = !registrando;
  $('#entrar-boton').textContent = registrando ? 'Crear cuenta' : 'Entrar';
  $('#registro').textContent = registrando ? 'Ya tengo cuenta' : 'Crear cuenta';
  $('#entrar [name=clave]').autocomplete = registrando ? 'new-password' : 'current-password';
});

$('#entrar').addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const f = new FormData(evento.target);
  const cuerpo = registrando ? { nombre: f.get('nombre'), correo: f.get('correo'), clave: f.get('clave') } : { correo: f.get('correo'), clave: f.get('clave') };
  try {
    const { estado, datos } = await api('POST', registrando ? '/api/registro' : '/api/entrar', cuerpo, null);
    if (estado === 404) return pista(`Todavía no existe POST ${registrando ? '/api/registro' : '/api/entrar'} (paso 6)`);
    if (estado >= 400) {
      const campos = datos?.campos ? ': ' + Object.entries(datos.campos).map(([c, m]) => `${c}, ${m.toLowerCase()}`).join('; ') : '';
      return pista((datos?.error ?? `Error ${estado}`) + campos);
    }
    if (!datos.token) return pista(`Hola, ${datos.usuario.nombre}: la contraseña calza, pero la API todavía no da un token (paso 7)`, false);
    token = datos.token;
    localStorage.setItem(CLAVE_TOKEN, token);
    evento.target.clave.value = '';
    pintarCuenta();
  } catch {
    caido();
  }
});

$('#salir').addEventListener('click', () => {
  token = null;
  localStorage.removeItem(CLAVE_TOKEN);
  pintarCuenta();
  pista('Saliste: la página olvidó el token. Ojo: el token mismo sigue valiendo hasta que venza.', false);
});

// ── El catálogo ──
async function cargarCatalogo() {
  try {
    const { estado, datos } = await api('GET', `/api/productos?pagina=${pagina}&por=${POR_PAGINA}`);
    if (estado !== 200) {
      visibles = [];
      $('#pagina').textContent = '—';
      $('#productos').innerHTML = `<li class="vacio">${estado === 404 ? 'Todavía no existe <code>GET /api/productos</code> (paso 4).' : escapar(datos?.error ?? `Error ${estado}`)}</li>`;
      return;
    }
    const antes = new Map(visibles.map((p) => [p.id, p.stock]));
    visibles = datos.productos;
    paginas = datos.paginas;
    $('#pagina').textContent = `${datos.pagina} de ${datos.paginas}`;
    $('#antes').disabled = datos.pagina <= 1;
    $('#despues').disabled = datos.pagina >= datos.paginas;
    $('#productos').innerHTML = visibles
      .map((p) => {
        const clase = p.stock === 0 ? 'cero' : p.stock <= 2 ? 'poco' : '';
        const cambio = antes.has(p.id) && antes.get(p.id) !== p.stock ? ' cambio' : '';
        return `<li class="producto"><div class="f">${dibujo(p)}</div><div><b>${escapar(p.nombre)}</b><small>${sol(p.precio)}</small></div>
          <span class="stock ${clase}${cambio}" title="en el almacén">${p.stock}</span>
          <button type="button" class="mas" data-agregar="${p.id}" aria-label="Agregar ${escapar(p.nombre)} al carrito" ${p.stock === 0 ? 'disabled' : ''}>+</button></li>`;
      })
      .join('');
  } catch {
    caido();
  }
}

$('#antes').addEventListener('click', () => { if (pagina > 1) { pagina--; cargarCatalogo(); } });
$('#despues').addEventListener('click', () => { if (pagina < paginas) { pagina++; cargarCatalogo(); } });
$('#productos').addEventListener('click', (evento) => {
  const id = evento.target.closest('[data-agregar]')?.dataset.agregar;
  const producto = visibles.find((p) => p.id === id);
  if (!producto) return;
  const linea = carrito.get(id) ?? { producto, cantidad: 0 };
  linea.cantidad++;
  carrito.set(id, linea);
  pintarCarrito();
});

// ── El carrito ──
function pintarCarrito() {
  const lineas = [...carrito.values()];
  $('#lineas').innerHTML = lineas.length
    ? lineas
        .map(({ producto: p, cantidad }) => `<li class="linea"><div class="f">${dibujo(p)}</div><div><b>${escapar(p.nombre)}</b>
          <span class="cant"><button type="button" data-cambiar="${p.id}" data-en="-1" aria-label="Uno menos">−</button>${cantidad}<button type="button" data-cambiar="${p.id}" data-en="1" aria-label="Uno más">+</button></span></div>
          <em>${sol(p.precio * cantidad)}</em></li>`)
        .join('')
    : '<li class="vacio">Agrega algo del catálogo con +.</li>';
  $('#total').textContent = sol(lineas.reduce((s, l) => s + l.producto.precio * l.cantidad, 0));
  $('#pagar').disabled = lineas.length === 0;
}

$('#lineas').addEventListener('click', (evento) => {
  const b = evento.target.closest('[data-cambiar]');
  if (!b) return;
  const linea = carrito.get(b.dataset.cambiar);
  linea.cantidad += Number(b.dataset.en);
  if (linea.cantidad <= 0) carrito.delete(b.dataset.cambiar);
  pintarCarrito();
});

function aviso(texto, clase = '') {
  const a = $('#aviso');
  a.textContent = texto;
  a.className = 'aviso ' + clase;
}

/** Manda un pedido y cuenta cómo le fue. El precio no viaja: lo pone el servidor */
async function pedir(items, conToken = token) {
  try {
    const { estado, datos } = await api('POST', '/api/pedidos', { items }, conToken);
    if (estado === 404) aviso('Todavía no existe POST /api/pedidos (paso 9).', 'mal');
    else if (estado === 201) aviso(`Pedido #${datos.id} guardado: ${sol(datos.total)}.`, 'bien');
    else aviso(datos?.error ?? `Error ${estado}`, 'mal');
    return estado;
  } catch {
    caido();
  }
}

$('#pagar').addEventListener('click', async () => {
  const items = [...carrito.values()].map(({ producto, cantidad }) => ({ id: producto.id, cantidad }));
  if ((await pedir(items)) === 201) {
    carrito.clear();
    pintarCarrito();
  }
  cargarCatalogo();
});

// Pedidos que no deberían pasar, para ver dónde los ataja la API
const PROBAR = {
  negativa: () => pedir([{ id: 'p05', cantidad: -2 }]),
  precio: () => pedir([{ id: 'p07', cantidad: 1, precio: 100 }]),
  // Se cambia el contenido del token (ahora dice ser otro usuario) sin poder rehacer la firma
  tocado: () => {
    const [cabecera, , firma] = (token ?? 'eyJhbGciOiJIUzI1NiJ9..x').split('.');
    const falso = { ...(contenido(token ?? '') ?? {}), sub: '2', nombre: 'Beto Huamán' };
    return pedir([{ id: 'p01', cantidad: 1 }], `${cabecera}.${a64(falso)}.${firma}`);
  },
  // Dos pedidos al mismo tiempo, cada uno por todo lo que queda del producto más escaso de la página
  dos: async () => {
    const escaso = visibles.filter((p) => p.stock > 0).sort((a, b) => a.stock - b.stock)[0];
    if (!escaso) return aviso('Primero carga el catálogo: hace falta un producto con stock.', 'mal');
    const items = [{ id: escaso.id, cantidad: escaso.stock }];
    await Promise.all([pedir(items), pedir(items)]);
    aviso(`Dos pedidos por los ${escaso.stock} de «${escaso.nombre}»: mira cómo le fue a cada uno en «A la API le llega».`);
    cargarCatalogo();
  },
};
document.querySelector('.probar').addEventListener('click', (evento) => {
  const que = evento.target.closest('[data-probar]')?.dataset.probar;
  if (que) PROBAR[que]();
});

// ── El código de la ruta, con la parte que se está corriendo ──
const CODIGO = `rutas.push({
  metodo: 'POST', ruta: '/api/pedidos', token: true,
  hacer: async ({ cuerpo, usuario }) => {
    const { items } = validar(Pedido, cuerpo);
    const pedido = db.transaction((tx) => {
      const filas = [];
      for (const { id, cantidad } of items) {
        const producto = tx.update(productos)
          .set({
            stock: sql\`\${productos.stock} - \${cantidad}\`,
          })
          .where(and(eq(productos.id, id),
                     gte(productos.stock, cantidad)))
          .returning().get();
        if (!producto) {
          const hay = tx.select().from(productos)
            .where(eq(productos.id, id)).get();
          throw new Problema(409, \`Solo quedan…\`);
        }
        filas.push({ productoId: id, cantidad,
                     precio: producto.precio });
      }
      const total = filas.reduce(…);
      const nuevo = tx.insert(pedidos)
        .values({ usuarioId: usuario.id, total, creado })
        .returning().get();
      tx.insert(lineas).values(filas…).run();
      return { ...nuevo, lineas: filas };
    }, { behavior: 'immediate' });
    return { estado: 201, datos: pedido };
  },
});`;
const LINEAS_CODIGO = CODIGO.split('\n');
const buscar = (texto) => LINEAS_CODIGO.findIndex((l) => l.includes(texto));
const rango = (desde, hasta) => Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i);
const PARTES = {
  validar: [buscar('validar(Pedido')],
  begin: [buscar('db.transaction('), buscar("behavior: 'immediate'")],
  update: rango(buscar('const producto = tx'), buscar('.returning().get();')),
  select: rango(buscar('const hay = tx'), buscar('.where(eq(productos.id, id)).get()')),
  rollback: [buscar('throw new Problema(409')],
  pedidos: rango(buscar('const nuevo = tx'), buscar('const nuevo = tx') + 2),
  lineas: [buscar('tx.insert(lineas)')],
  commit: [buscar('return { ...nuevo'), buscar("behavior: 'immediate'")],
};

function colorearJS(linea) {
  return escapar(linea)
    .replace(/('[^']*'|`[^`]*`)/g, '<span class="s">$1</span>')
    .replace(/\b(const|await|async|for|of|if|return|throw|new)\b/g, '<span class="k">$1</span>')
    .replace(/\.(\w+)\(/g, '.<span class="f">$1</span>(')
    .replace(/\b(\d+)\b/g, '<span class="n">$1</span>');
}

function pintarCodigo(encendidas = []) {
  $('#codigo').innerHTML = LINEAS_CODIGO.map((l, i) => `<span class="ln${encendidas.includes(i) ? ' on' : ''}">${colorearJS(l) || ' '}</span>`).join('');
}
pintarCodigo();

// ── El tubo: lo que corrió SQLite, sentencia por sentencia ──
const PALABRA = /^(begin|immediate|deferred|commit|rollback|select|from|where|and|or|update|set|insert|into|values|returning|order|by|asc|desc|limit|offset|count|null|as|coalesce|json_array|json_group_array)$/i;

function colorearSQL(q) {
  return escapar(q)
    .replace(/('[^']*')|("[^"]*")|\b(\d+)\b|([a-z_]+)/gi, (m, texto, nombre, numero, palabra) => {
      if (texto) return `<span class="s">${texto}</span>`;
      if (nombre) return nombre;
      if (numero) return `<span class="n">${numero}</span>`;
      return PALABRA.test(palabra) ? `<span class="k">${palabra}</span>` : palabra;
    });
}

/** El SQL con un renglón por parte, para que se lea */
const ordenar = (q) => q.replace(/ (from|where|set|values|returning|order by|limit) /g, '\n$1 ');

/** Qué hizo cada sentencia: abrir, cambiar filas, leer, guardar o deshacer */
function resultados(consultas) {
  const deshecha = /^rollback/i.test(consultas.at(-1) ?? '');
  let falla = -1;
  if (deshecha) for (let i = consultas.length - 1; i >= 0; i--) if (/^update/i.test(consultas[i])) { falla = i; break; }
  return consultas.map((q, i) => {
    if (/^begin/i.test(q)) return { chip: 'abierta', parte: 'begin' };
    if (/^commit/i.test(q)) return { chip: 'guardado', parte: 'commit' };
    if (/^rollback/i.test(q)) return { chip: 'deshecho', clase: 'no', parte: 'rollback' };
    if (/^update/i.test(q)) return i === falla ? { chip: '0 filas', clase: 'no', parte: 'update' } : { chip: '1 fila', parte: 'update' };
    if (/^insert into "?lineas/i.test(q)) {
      const n = (q.match(/\)\s*,\s*\(/g) ?? []).length + 1;
      return { chip: `${n} ${n === 1 ? 'fila' : 'filas'}`, parte: 'lineas' };
    }
    if (/^insert/i.test(q)) return { chip: '1 fila', parte: 'pedidos' };
    if (/^select/i.test(q)) return { chip: 'lee', clase: 'lee', parte: 'select' };
    return { chip: '' };
  });
}

function pintarFin(e) {
  const fin = $('#fin');
  let datos = null;
  try {
    datos = JSON.parse(e.respuesta);
  } catch {}
  const bien = e.estado < 300;
  const texto = bien
    ? (datos?.total !== undefined ? `✓ Pedido #${datos.id} · ${sol(datos.total)}` : '✓ Listo')
    : `✕ ${datos?.error ?? 'No pasó'}`;
  fin.className = 'fin ' + (bien ? 'ok' : 'no');
  fin.innerHTML = `<span>${escapar(texto)}</span><code>${e.estado} ${TEXTO[e.estado] ?? ''}</code>`;
  fin.hidden = false;
}

/** Dónde se quedó una petición que no corrió nada en la base */
function parada(e) {
  let datos = null;
  try {
    datos = JSON.parse(e.respuesta);
  } catch {}
  const quien =
    e.estado === 400 ? 'Zod lo paró antes de tocar la base: no se abrió ninguna transacción'
    : e.estado === 401 ? 'jose lo paró: sin un token válido, no se toca la base'
    : e.estado === 404 ? 'No existe esa ruta (todavía)'
    : 'No corrió ninguna sentencia';
  const campos = datos?.campos ? `<dl>${Object.entries(datos.campos).map(([c, m]) => `<dt>${escapar(c)}</dt><dd>${escapar(m)}</dd>`).join('')}</dl>` : '';
  return `<li class="parada"><b>${escapar(quien)}</b>${escapar(datos?.error ?? '')}${campos}</li>`;
}

let mostrando = Promise.resolve();

/** Muestra una petición en el tubo; con animar, una sentencia a la vez */
function mostrar(e, animar) {
  mostrando = mostrando.then(async () => {
    const esPedido = e.metodo === 'POST' && e.ruta === '/api/pedidos';
    const tubo = $('#tubo');
    tubo.className = 'tubo';
    $('#tubo-t').textContent = esPedido ? 'db.transaction( )' : `${e.metodo} ${e.ruta}`;
    $('#que').innerHTML = `<code>${e.metodo} ${escapar(e.ruta)}</code>${e.cuerpo ? ` con <code>${escapar(e.cuerpo)}</code>` : ''} · ${e.ms} ms · atendió <code>${e.servidor}</code>`;
    document.querySelectorAll('.registro li').forEach((li) => li.classList.toggle('elegida', Number(li.dataset.n) === e.n));
    const lista = $('#sentencias');
    lista.innerHTML = '';
    $('#fin').hidden = true;
    pintarCodigo(esPedido ? PARTES.validar : []);
    if (animar) await espera(400);
    if (!e.consultas.length) {
      lista.innerHTML = parada(e);
      if (esPedido) tubo.classList.add('mal');
      pintarFin(e);
      return;
    }
    const res = resultados(e.consultas);
    for (const [i, q] of e.consultas.entries()) {
      const r = res[i];
      if (esPedido && r.parte) pintarCodigo(PARTES[r.parte]);
      if (r.parte === 'rollback') lista.querySelectorAll('.sent').forEach((s) => s.classList.add('deshecha'));
      lista.insertAdjacentHTML('beforeend', `<li class="sent"><i>${i + 1}</i><pre>${colorearSQL(ordenar(q))}</pre>${r.chip ? `<span class="chip ${r.clase ?? ''}">${r.chip}</span>` : ''}</li>`);
      if (animar) await espera(r.parte === 'rollback' ? 900 : 650);
    }
    if (esPedido) tubo.classList.add(e.estado < 300 ? 'bien' : 'mal');
    pintarFin(e);
    if (animar) await espera(600);
  });
  return mostrando;
}

// ── Lo que le llega a la API ──
let ultimo = 0;
const vistas = new Map();

function pintarRegistro() {
  const lista = [...vistas.values()].slice(-10).reverse();
  $('#registro-lista').innerHTML = lista
    .map((e) => {
      const clase = e.estado < 300 ? 'v' : e.estado === 409 ? 'a' : 'r';
      const hora = new Date(e.hora).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
      return `<li data-n="${e.n}"><button type="button" data-ver="${e.n}"><span>${hora}</span><b>${e.metodo} ${escapar(e.ruta)}</b><span class="st ${clase}">${e.estado}</span><small>${e.ms} ms · ${e.servidor} · ${e.consultas.length} ${e.consultas.length === 1 ? 'sentencia' : 'sentencias'}</small></button></li>`;
    })
    .join('');
}

$('#registro-lista').addEventListener('click', (evento) => {
  const n = Number(evento.target.closest('[data-ver]')?.dataset.ver);
  if (vistas.has(n)) mostrar(vistas.get(n), false);
});

async function mirar(primera = false) {
  try {
    const { estado, datos } = await api('GET', '/api/actividad', null, null);
    if (estado !== 200) return;
    const nuevas = datos.filter((e) => e.n > ultimo);
    if (!nuevas.length) return;
    for (const e of nuevas) vistas.set(e.n, e);
    while (vistas.size > 60) vistas.delete(vistas.keys().next().value);
    ultimo = nuevas.at(-1).n;
    pintarRegistro();
    // Los pedidos se muestran en el tubo al llegar; al abrir la página, solo el último que hubo
    const pedidos = nuevas.filter((e) => e.metodo === 'POST' && e.ruta === '/api/pedidos');
    if (primera) {
      if (pedidos.length) mostrar(pedidos.at(-1), false);
    } else {
      for (const e of pedidos) mostrar(e, true);
      if (pedidos.length) mostrando.then(cargarCatalogo);
    }
  } catch {
    caido();
  }
}

pintarCuenta();
pintarCarrito();
cargarCatalogo();
mirar(true).then(() => setInterval(mirar, 1000));
