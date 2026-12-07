// app.js (ya está hecho): la página. Cada 1,5 segundos pregunta /api/esquema y dibuja el esquema, las
// tablas de la base y las migraciones; así, cuando editas schema.prisma o corres una migración, la
// página lo muestra sola. La app de la derecha usa las rutas que vas escribiendo en servidor.js: lo
// que todavía no existe (un 404), lo avisa.
import { portada } from './portadas.js';

const $ = (selector) => document.querySelector(selector);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fecha = (iso) => new Date(iso).toLocaleDateString('es-PE', { day: 'numeric', month: 'short' }).replace('.', '');
const iniciales = (nombre) => nombre.split(' ').map((p) => p[0]).join('').slice(0, 2);

// Las tablas en el mismo lugar siempre (las demás, al final)
const LUGARES = ['Socio', 'Libro', 'Sesion', 'Prestamo'];

const estado = { vista: null, firma: '', libros: null, yo: null, cuentas: false, ultimaConsulta: 0, abierta: null };

/** Un pedido a la API: { estado, datos } (datos es el JSON, si vino) */
async function api(ruta, opciones = {}) {
  const respuesta = await fetch(ruta, {
    ...opciones,
    headers: opciones.body ? { 'Content-Type': 'application/json' } : undefined,
    body: opciones.body ? JSON.stringify(opciones.body) : undefined,
  });
  const tipo = respuesta.headers.get('content-type') ?? '';
  const datos = tipo.includes('json') ? await respuesta.json() : null;
  return { estado: respuesta.status, datos };
}

// ── El esquema ────────────────────────────────────────────────

/** Los modelos de schema.prisma: sus columnas (no las relaciones) y a qué modelos apuntan */
function leerModelos(texto) {
  const modelos = [];
  const sinComentarios = texto.replace(/\/\/.*$/gm, '');
  for (const [, nombre, cuerpo] of sinComentarios.matchAll(/model\s+(\w+)\s*\{([^}]*)\}/g)) modelos.push({ nombre, cuerpo });
  const nombres = new Set(modelos.map((m) => m.nombre));
  return modelos.map(({ nombre, cuerpo }) => {
    const columnas = [];
    const apunta = [];
    for (const renglon of cuerpo.split('\n')) {
      const [campo, tipo, ...resto] = renglon.trim().split(/\s+/);
      if (!campo || !tipo || campo.startsWith('@@')) continue;
      const base = tipo.replace(/[?[\]]/g, '');
      if (nombres.has(base)) {
        if (/@relation\(/.test(resto.join(' '))) apunta.push(base);
        continue;
      }
      columnas.push({ nombre: campo, tipo, atributos: resto.filter((a) => a.startsWith('@')).map((a) => a.replace(/\(.*$/, '')).join(' ') });
    }
    return { nombre, columnas, apunta };
  });
}

function colorearPrisma(renglon) {
  const i = renglon.indexOf('//');
  const codigo = i >= 0 ? renglon.slice(0, i) : renglon;
  const comentario = i >= 0 ? renglon.slice(i) : '';
  const html = esc(codigo)
    .replace(/(&quot;[^&]*&quot;)/g, '<span class="s">$1</span>')
    .replace(/^(\s*)(model|generator|datasource)\b/, '$1<span class="k">$2</span>')
    .replace(/^(\s+\w+\s+)(\w+)(\??|\[\])/, '$1<span class="t">$2$3</span>')
    .replace(/(@@?\w+)/g, '<span class="a">$1</span>')
    .replace(/\b(\d+)\b/g, '<span class="n">$1</span>');
  return html + (comentario ? `<span class="c">${esc(comentario)}</span>` : '');
}

function colorearSql(sql) {
  return esc(sql)
    .replace(/(&quot;\w+&quot;)/g, '<span class="t">$1</span>')
    .replace(/('[^']*')/g, '<span class="s">$1</span>')
    .replace(/\b(SELECT|FROM|WHERE|AND|OR|INSERT|INTO|VALUES|UPDATE|SET|DELETE|CREATE|TABLE|INDEX|UNIQUE|ALTER|ADD|COLUMN|DROP|RENAME|TO|ON|PRIMARY|KEY|FOREIGN|REFERENCES|NOT|NULL|DEFAULT|IN|IS|LIMIT|OFFSET|ORDER|BY|ASC|DESC|RETURNING|AS|COUNT|BEGIN|COMMIT|PRAGMA)\b/g, '<span class="k">$1</span>')
    .replace(/(--.*)$/gm, '<span class="c">$1</span>');
}

/** Compara el esquema con la base: qué tablas y columnas faltan (o sobran) */
function comparar(modelos, tablas) {
  const enBase = new Map(tablas.map((t) => [t.nombre, t]));
  return modelos.map((m) => {
    const tabla = enBase.get(m.nombre);
    const columnasBase = new Set(tabla?.columnas.map((c) => c.nombre) ?? []);
    return {
      ...m,
      filas: tabla?.filas,
      falta: !tabla,
      columnas: [
        ...m.columnas.map((c) => ({ ...c, falta: !columnasBase.has(c.nombre) })),
        ...(tabla?.columnas ?? []).filter((c) => !m.columnas.some((x) => x.nombre === c.nombre)).map((c) => ({ nombre: c.nombre, tipo: c.tipo, sobra: true })),
      ],
    };
  });
}

function dibujarEsquema(texto, comparados, textoAntes) {
  // Un renglón del esquema está «pendiente» si declara una columna (o un modelo) que la base no tiene
  const pendientes = new Set();
  for (const m of comparados) {
    if (m.falta) pendientes.add(`model:${m.nombre}`);
    for (const c of m.columnas) if (c.falta) pendientes.add(`${m.nombre}.${c.nombre}`);
  }
  let modelo = null;
  // Los renglones que no estaban en la versión anterior del archivo brillan un momento
  const antes = textoAntes && textoAntes !== texto ? new Set(textoAntes.split('\n')) : null;
  // Sin los renglones que son solo comentario (la explicación de cada paso): aquí importa la forma
  // (y sin las marcas «// PASO n» del final de algunos renglones, que solo están en final/)
  const renglones = texto.split('\n').filter((r) => !/^\s*\/\//.test(r)).map((r) => r.replace(/\s*\/\/ PASO \d+\s*$/, ''))
    .filter((r, i, todos) => r.trim() || (i > 0 && todos[i - 1].trim()));
  $('#esquema').innerHTML = renglones.join('\n').trim().split('\n').map((renglon) => {
    const inicio = renglon.match(/^\s*model\s+(\w+)/);
    if (inicio) modelo = inicio[1];
    const campo = renglon.match(/^\s+(\w+)\s+\w/);
    const pendiente = (inicio && pendientes.has(`model:${modelo}`)) || (modelo && campo && pendientes.has(`${modelo}.${campo[1]}`))
      || (modelo && pendientes.has(`model:${modelo}`) && !/^\s*$/.test(renglon));
    if (/^\s*\}/.test(renglon)) modelo = null;
    const nuevo = antes && !antes.has(renglon) && renglon.trim();
    return `<span class="renglon${pendiente ? ' pendiente' : ''}${nuevo ? ' nuevo' : ''}">${colorearPrisma(renglon) || ' '}</span>`;
  }).join('');
  $('#leyenda-esquema').hidden = pendientes.size === 0;
}

function dibujarTablas(comparados, antes) {
  const lienzo = $('#lienzo');
  lienzo.querySelectorAll('.tabla').forEach((t) => t.remove());
  $('#sin-tablas').hidden = comparados.length > 0;
  const orden = [...comparados].sort((a, b) => (LUGARES.indexOf(a.nombre) + 1 || 99) - (LUGARES.indexOf(b.nombre) + 1 || 99));
  for (const m of orden) {
    const tarjeta = document.createElement('article');
    tarjeta.className = `tabla${m.falta ? ' falta' : ''}`;
    tarjeta.dataset.tabla = m.nombre;
    if (LUGARES.includes(m.nombre)) tarjeta.style.gridArea = m.nombre;
    const filas = m.falta ? 'falta migrar' : `${m.filas} ${m.filas === 1 ? 'fila' : 'filas'}`;
    tarjeta.innerHTML = `<b>${esc(m.nombre)} <em>${filas}</em></b><ul>${m.columnas.map((c) => `<li class="${c.falta ? 'falta' : c.sobra ? 'sobra' : ''}">${esc(c.nombre)} <i>${esc(c.tipo)}${c.atributos ? ' ' + esc(c.atributos) : ''}</i></li>`).join('')}</ul>`;
    tarjeta.setAttribute('aria-label', `Tabla ${m.nombre}: ${filas}`);
    lienzo.append(tarjeta);
    const previa = antes?.find((x) => x.nombre === m.nombre);
    if (previa && previa.filas !== m.filas) pulso(m.nombre);
  }
  requestAnimationFrame(() => dibujarLineas(comparados));
}

/** Las relaciones: una curva de la tabla que apunta a la tabla apuntada */
function dibujarLineas(comparados) {
  const lienzo = $('#lienzo');
  const caja = lienzo.getBoundingClientRect();
  const rect = (nombre) => lienzo.querySelector(`[data-tabla="${nombre}"]`)?.getBoundingClientRect();
  let html = '';
  for (const m of comparados) {
    for (const destino of m.apunta) {
      const a = rect(m.nombre);
      const b = rect(destino);
      if (!a || !b) continue;
      const abajo = a.top > b.bottom;
      const x1 = a.left + a.width / 2 - caja.left;
      const y1 = (abajo ? a.top : a.bottom) - caja.top;
      const x2 = b.left + b.width / 2 - caja.left;
      const y2 = (abajo ? b.bottom : b.top) - caja.top;
      const medio = (y1 + y2) / 2;
      const falta = m.falta || comparados.find((x) => x.nombre === destino)?.falta;
      html += `<path class="${falta ? 'falta' : ''}" d="M${x1} ${y1} C${x1} ${medio} ${x2} ${medio} ${x2} ${y2}"/>`;
    }
  }
  $('#lineas').innerHTML = html;
}

function pulso(tabla) {
  const tarjeta = document.querySelector(`[data-tabla="${tabla}"]`);
  if (!tarjeta) return;
  tarjeta.classList.add('pulso');
  setTimeout(() => tarjeta.classList.remove('pulso'), 1200);
}

/** Las tablas y columnas que quedan después de cada migración, leídas de su SQL, en orden */
function simular(migraciones) {
  const tablas = new Map();
  return migraciones.map((m) => {
    const antes = new Map([...tablas].map(([t, c]) => [t, new Set(c)]));
    for (const sentencia of m.sql.replace(/--.*$/gm, '').split(';')) {
      const crea = sentencia.match(/CREATE TABLE "(\w+)"\s*\(([\s\S]*)\)/);
      const agrega = sentencia.match(/ALTER TABLE "(\w+)" ADD COLUMN "(\w+)"/);
      const renombra = sentencia.match(/ALTER TABLE "(\w+)" RENAME TO "(\w+)"/);
      const borra = sentencia.match(/DROP TABLE "(\w+)"/);
      if (crea) tablas.set(crea[1], new Set([...crea[2].matchAll(/^\s*"(\w+)"/gm)].map((x) => x[1])));
      else if (agrega) tablas.get(agrega[1])?.add(agrega[2]);
      else if (renombra) {
        tablas.set(renombra[2], tablas.get(renombra[1]));
        tablas.delete(renombra[1]);
      } else if (borra) tablas.delete(borra[1]);
    }
    const partes = [];
    for (const [t, columnas] of tablas) {
      const previas = antes.get(t);
      if (!previas) partes.push(`crea ${t}`);
      else {
        const mas = [...columnas].filter((c) => !previas.has(c));
        const menos = [...previas].filter((c) => !columnas.has(c));
        if (mas.length) partes.push(`${t} + ${mas.join(', ')}`);
        if (menos.length) partes.push(`${t} − ${menos.join(', ')}`);
      }
    }
    for (const t of antes.keys()) if (!tablas.has(t)) partes.push(`borra ${t}`);
    return partes.join(' · ') || 'sin cambios en las tablas';
  });
}

function dibujarMigraciones(migraciones, comparados) {
  const pendienteEsquema = comparados.some((m) => m.falta || m.columnas.some((c) => c.falta || c.sobra));
  const lista = $('#migraciones');
  const resumenes = simular(migraciones);
  lista.innerHTML = migraciones.map((m, i) => {
    const [, sello, nombre] = m.nombre.match(/^(\d{14})_(.*)$/) ?? [null, '', m.nombre];
    const cuando = sello ? `${Number(sello.slice(6, 8))}/${Number(sello.slice(4, 6))} ${sello.slice(8, 10)}:${sello.slice(10, 12)}` : '';
    const mano = /Editado a mano/i.test(m.sql) ? '<span class="mano">editada a mano</span>' : '';
    return `<li><button type="button" class="m ${m.aplicada ? 'hecha' : 'pendiente'}" data-nombre="${esc(m.nombre)}" aria-expanded="${estado.abierta === m.nombre}">
      <b>${esc(nombre)}</b>${esc(resumenes[i])}<small>${cuando} · ${m.aplicada ? 'aplicada' : 'sin aplicar'}</small>${mano}</button></li>`;
  }).join('');
  if (pendienteEsquema) {
    lista.insertAdjacentHTML('beforeend', `<li><div class="m falta"><b>la que sigue</b>el esquema cambió y la base no<small>npx prisma migrate dev --name …</small></div></li>`);
  } else if (!migraciones.length) {
    lista.innerHTML = '<li><div class="m">todavía ninguna<small>las crea npx prisma migrate dev</small></div></li>';
  }
  const abierta = migraciones.find((m) => m.nombre === estado.abierta);
  $('#sql').hidden = !abierta;
  if (abierta) $('#sql').innerHTML = `<span class="c">-- prisma/migrations/${esc(abierta.nombre)}/migration.sql</span>\n${colorearSql(abierta.sql.trim())}`;
}

$('#migraciones').addEventListener('click', (evento) => {
  const boton = evento.target.closest('button.m');
  if (!boton) return;
  estado.abierta = estado.abierta === boton.dataset.nombre ? null : boton.dataset.nombre;
  if (estado.vista) dibujarMigraciones(estado.vista.migraciones, estado.comparados);
});

async function mirarEsquema() {
  let vista;
  try {
    const r = await api('/api/esquema');
    if (r.estado !== 200) throw new Error('sin esquema');
    vista = r.datos;
    $('#caido').hidden = true;
  } catch {
    $('#caido').hidden = false;
    return;
  }
  // Mientras falten rutas de la app (los pasos 4 y 6), se vuelve a preguntar: el servidor pudo cambiar
  if (!estado.libros || !estado.cuentas) await refrescarApp();
  const firma = JSON.stringify(vista);
  if (firma === estado.firma) return;
  const tablasAntes = estado.comparados;
  const textoAntes = estado.vista?.esquema;
  const cambioLaBase = estado.vista && JSON.stringify(estado.vista.tablas.map((t) => t.columnas)) !== JSON.stringify(vista.tablas.map((t) => t.columnas));
  estado.firma = firma;
  estado.vista = vista;
  estado.comparados = comparar(leerModelos(vista.esquema), vista.tablas);
  dibujarEsquema(vista.esquema, estado.comparados, textoAntes);
  dibujarTablas(estado.comparados, tablasAntes);
  dibujarMigraciones(vista.migraciones, estado.comparados);
  // Si una migración cambió las columnas, la app vuelve a preguntar (puede haber rutas nuevas, o datos)
  if (cambioLaBase) await refrescarApp();
}

// ── Lo que corrió ─────────────────────────────────────────────

async function mirarConsultas(accion) {
  const r = await api('/api/consultas').catch(() => null);
  if (!r || r.estado !== 200) return;
  const nuevas = r.datos.filter((c) => c.n > estado.ultimaConsulta);
  if (r.datos.length) estado.ultimaConsulta = Math.max(estado.ultimaConsulta, ...r.datos.map((c) => c.n));
  // Al abrir la página, lo que corrió para leer el catálogo
  if (!accion && nuevas.length && !$('#consultas').children.length) accion = 'leer el catálogo';
  if (!accion || !nuevas.length) return;
  $('#corrio-que').innerHTML = `Para <b>${esc(accion)}</b>, Prisma mandó ${nuevas.length} ${nuevas.length === 1 ? 'consulta' : 'consultas'}:`;
  $('#consultas').innerHTML = nuevas.slice(0, 8).reverse().map((c) => `<li class="nueva"><code class="cod">${colorearSql(c.sql)}</code><small>valores ${esc(c.valores)} · ${c.ms} ms</small></li>`).join('');
}

// ── La app ────────────────────────────────────────────────────

function avisar(texto, bien = false) {
  $('#aviso').textContent = texto;
  $('#aviso').classList.toggle('bien', bien);
}

async function refrescarApp() {
  const [libros, yo] = await Promise.all([api('/api/libros').catch(() => null), api('/api/yo').catch(() => null)]);
  // Las consultas de leer los libros no son de ninguna acción: se dan por vistas
  await mirarConsultas();
  estado.libros = libros?.estado === 200 ? libros.datos : null;
  estado.cuentas = yo && yo.estado !== 404;
  estado.yo = yo?.estado === 200 ? yo.datos : null;
  dibujarApp(libros?.estado);
}

function dibujarCuenta() {
  const cuenta = $('#cuenta');
  $('#sin-cuentas').hidden = estado.cuentas;
  if (!estado.cuentas) return (cuenta.innerHTML = '');
  if (estado.yo) {
    cuenta.innerHTML = `<div class="yo"><span class="av" aria-hidden="true">${esc(iniciales(estado.yo.nombre))}</span><div><b>${esc(estado.yo.nombre)}</b><small>${esc(estado.yo.correo)}</small></div><button type="button" class="boton suave" id="salir">Salir</button></div>`;
    return;
  }
  // El formulario se arma una sola vez, para no borrar lo que estás escribiendo
  if (cuenta.querySelector('form')) return;
  cuenta.innerHTML = `<form id="entrar">
    <label>Correo <input name="correo" type="email" autocomplete="username" value="ana@barrio.pe" required></label>
    <label>Contraseña <input name="clave" type="password" autocomplete="current-password" required></label>
    <button class="boton" type="submit">Entrar</button>
    <p class="pista-clave">Socios de prueba: ana, beto, caro, dani y eli <code>@barrio.pe</code>, con la contraseña <code>leer-mucho</code>.</p>
  </form>`;
}

function dibujarApp(estadoLibros) {
  dibujarCuenta();
  const mios = estado.yo?.prestamos ?? [];
  $('#mios-caja').hidden = !estado.yo;
  $('#mios-n').textContent = estado.yo ? `· ${mios.length} de 3` : '';
  const hoy = Date.now();
  $('#mios').innerHTML = mios.length ? mios.map((p) => {
    const vencido = p.vence && new Date(p.vence) < hoy;
    const renovar = 'renovaciones' in p ? `<button type="button" class="boton suave" data-renovar="${p.id}" ${vencido ? 'disabled' : ''}>Renovar${p.renovaciones ? ` (${p.renovaciones})` : ''}</button>` : '';
    return `<li class="fila"><div class="portada">${portada(p.libro)}</div><div><b>${esc(p.libro.titulo)}</b><span>${p.vence ? (vencido ? `venció el ${fecha(p.vence)}` : `hasta el ${fecha(p.vence)}`) : `desde el ${fecha(p.creado)}`}</span></div>
      <div class="lado"><button type="button" class="boton" data-devolver="${p.id}" data-titulo="${esc(p.libro.titulo)}">Devolver</button>${renovar}</div></li>`;
  }).join('') : '<li class="vacio-app">No tienes libros: pide uno del catálogo.</li>';

  if (!estado.libros) {
    $('#catalogo-n').textContent = '';
    $('#catalogo').innerHTML = estadoLibros === 404
      ? '<li class="vacio-app">Todavía no existe <code>GET /api/libros</code> (paso 4).</li>'
      : '<li class="vacio-app">La app no puede leer los libros todavía.</li>';
    return;
  }
  const afuera = estado.libros.filter((l) => l.prestamo).length;
  $('#catalogo-n').textContent = `· ${estado.libros.length} libros, ${afuera} afuera`;
  $('#catalogo').innerHTML = estado.libros.map((l) => {
    const p = l.prestamo;
    let lado;
    if (!p) lado = estado.yo ? `<button type="button" class="boton" data-llevar="${l.id}" data-titulo="${esc(l.titulo)}">Llevar</button>` : '<span class="etiqueta">disponible</span>';
    else if (p.vence && new Date(p.vence) < hoy) lado = '<span class="etiqueta mal">vencido</span>';
    else lado = `<span class="etiqueta fuera">${p.vence ? `hasta ${fecha(p.vence)}` : 'prestado'}</span>`;
    const quien = p ? (p.socioId === estado.yo?.id ? 'lo tienes tú' : `lo tiene ${esc(p.socio?.nombre ?? '')}`) : esc(l.autor);
    return `<li class="fila"><div class="portada">${portada(l)}</div><div><b>${esc(l.titulo)}</b><span>${quien}</span></div><div class="lado">${lado}</div></li>`;
  }).join('');
}

/** Hace una acción de la app y después mira qué cambió (las tablas, las consultas, la app) */
async function hacer(accion, ruta, cuerpo, { bien, tabla = 'Prestamo' } = {}) {
  const r = await api(ruta, { method: 'POST', body: cuerpo ?? {} }).catch(() => null);
  if (!r) return avisar('El servidor no contesta.');
  if (r.estado === 404 && !r.datos) avisar(`Todavía no existe POST ${ruta.replace(/\/\d+\//, '/:id/')} en el servidor.`);
  else if (r.estado >= 400) avisar(r.datos?.error ?? `El servidor contestó ${r.estado}`);
  else avisar(bien ?? '', true);
  // Primero las consultas de la acción; después se vuelve a leer todo
  await mirarConsultas(accion);
  await refrescarApp();
  await mirarEsquema();
  if (r.estado < 400) pulso(tabla);
  return r;
}

document.addEventListener('submit', async (evento) => {
  if (evento.target.id !== 'entrar') return;
  evento.preventDefault();
  const datos = Object.fromEntries(new FormData(evento.target));
  const r = await hacer(`entrar como ${datos.correo}`, '/api/entrar', datos, { tabla: 'Sesion' });
  if (r?.estado === 200) {
    $('#cuenta').innerHTML = '';
    await refrescarApp();
    avisar(`Hola, ${r.datos.nombre.split(' ')[0]}.`, true);
  }
});

document.addEventListener('click', async (evento) => {
  const b = evento.target.closest('button');
  if (!b) return;
  if (b.id === 'salir') {
    await hacer('salir', '/api/salir', null, { tabla: 'Sesion' });
    $('#cuenta').innerHTML = '';
    await refrescarApp();
  } else if (b.dataset.llevar) {
    await hacer(`llevar «${b.dataset.titulo}»`, '/api/prestamos', { libroId: Number(b.dataset.llevar) }, { bien: `Te llevas «${b.dataset.titulo}».` });
  } else if (b.dataset.devolver) {
    await hacer(`devolver «${b.dataset.titulo}»`, `/api/prestamos/${b.dataset.devolver}/devolver`, null, { bien: `Devolviste «${b.dataset.titulo}».` });
  } else if (b.dataset.renovar) {
    await hacer('renovar', `/api/prestamos/${b.dataset.renovar}/renovar`, null, { bien: 'Renovado: 7 días más.' });
  }
});

window.addEventListener('resize', () => estado.comparados && dibujarLineas(estado.comparados));

await mirarEsquema();
await mirarConsultas();
setInterval(mirarEsquema, 1500);
