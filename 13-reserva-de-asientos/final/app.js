// ─────────────────────────────────────────────────────────────
// Reserva de asientos: Boletos
// Proyecto 13 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: la sala, los formatos y los elementos
// La platea tiene 10 filas (A a J) de 16 butacas, con un pasillo al medio.
// Cada butaca se llama por su fila y su número: 'F7'. El precio va por zonas.

const FILAS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'];
const POR_FILA = 16;
const ZONAS = [
  { filas: 'ABCD', nombre: 'Platea preferente', precio: 120 },
  { filas: 'EFG', nombre: 'Platea', precio: 90 },
  { filas: 'HIJ', nombre: 'Platea alta', precio: 60 },
];
const MAXIMO = 6; // butacas por reserva
const MINUTOS = 5; // cuánto se guarda una butaca elegida
const FUNCION = { nombre: 'Noche de marinera', cuando: 'sáb 21 mar · 8:00 p. m.' };
// Lo que ya estaba vendido cuando abrió la venta
const VENDIDAS_INICIALES = [
  'A1', 'A5', 'A6', 'A7', 'A8', 'A10', 'A11', 'A12', 'A13', 'A14', 'B1', 'B2', 'B3', 'B11', 'B13', 'B16',
  'C1', 'C2', 'C3', 'C4', 'C11', 'C13', 'C14', 'C15', 'C16', 'D1', 'D2', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9',
  'D10', 'D11', 'D14', 'E1', 'E2', 'E6', 'E7', 'E11', 'E13', 'E15', 'F3', 'F10', 'F11', 'F13', 'F14', 'F15',
  'G3', 'G6', 'G7', 'G9', 'G11', 'G13', 'H1', 'H8', 'H9', 'H13', 'H16', 'I3', 'I4', 'I5', 'I7', 'I9', 'I12',
  'I14', 'J2', 'J4', 'J6', 'J8', 'J11', 'J12',
];

/** 'F7' → { fila: 'F', num: 7 } */
const partes = (id) => ({ fila: id[0], num: Number(id.slice(1)) });
/** La zona de una fila */
const zonaDe = (fila) => ZONAS.find((zona) => zona.filas.includes(fila));
/** ¿Es el nombre de una butaca de la sala? */
const esButaca = (id) => typeof id === 'string' && /^[A-J](?:[1-9]|1[0-6])$/.test(id);

const formatoSoles = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' });
const soles = (monto) => formatoSoles.format(monto);
const reglasPlural = new Intl.PluralRules('es');
const cuantos = (n, singular, plural) => `${n} ${reglasPlural.select(n) === 'one' ? singular : plural}`;
const formatoLista = new Intl.ListFormat('es', { type: 'conjunction' });
/** 272 segundos → '4:32' */
const reloj = (segundos) => `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;

const $ = (selector) => document.querySelector(selector);
const plano = $('#plano');
const contador = $('#contador');
const precios = $('#precios');
const pila = $('#pila');
const vacio = $('#vacio');
const total = $('#total');
const reservarBoton = $('#reservar');
const otraPestanaBoton = $('#otra-pestana');
const vaciarBoton = $('#vaciar');
const aviso = $('#aviso');
const plantillaBoleto = $('#plantilla-boleto');

/** Crea un elemento HTML con sus propiedades y sus hijos */
function crear(etiqueta, propiedades = {}, ...hijos) {
  const elemento = Object.assign(document.createElement(etiqueta), propiedades);
  elemento.append(...hijos);
  return elemento;
}

/** Crea un elemento SVG: necesita su espacio de nombres, y sus atributos van con setAttribute */
function crearSvg(etiqueta, atributos = {}, ...hijos) {
  const elemento = document.createElementNS('http://www.w3.org/2000/svg', etiqueta);
  for (const [nombre, valor] of Object.entries(atributos)) elemento.setAttribute(nombre, valor);
  elemento.append(...hijos);
  return elemento;
}

/** Un aviso abajo, que se va solo a los 4 segundos (y lo lee un lector de pantalla) */
let avisoTimer = 0;
function avisar(texto) {
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(avisoTimer);
  avisoTimer = setTimeout(() => (aviso.hidden = true), 4000);
}

precios.textContent = ZONAS.map((zona) => `Filas ${zona.filas[0]}–${zona.filas.at(-1)}: ${soles(zona.precio)}`).join(' · ');
// FIN PASO 1


// PASO 2: el plano, en SVG
// Las filas se curvan un poco, como en un teatro: cada butaca baja más cuanto
// más lejos está del centro. Cada butaca es un <g> con su círculo; para el
// teclado y los lectores de pantalla es una casilla (role="checkbox").

const ANCHO = 740;
const ALTO_FILA = 46;
const PASO = ANCHO / (POR_FILA + 1.5); // el pasillo ocupa una butaca y media
const butacas = new Map(); // 'F7' → su <g>

/** Dónde va una butaca en el plano */
function posicion(i, num) {
  const columna = num - 1 + (num > POR_FILA / 2 ? 1.5 : 0);
  const x = 30 + PASO * (columna + 0.5);
  const y = 24 + ALTO_FILA * i + 0.00012 * (x - 30 - ANCHO / 2) ** 2;
  return { x, y };
}

function dibujarSala() {
  plano.setAttribute('viewBox', `0 0 ${ANCHO + 60} ${ALTO_FILA * FILAS.length + 20}`);
  FILAS.forEach((fila, i) => {
    const { y } = posicion(i, 1);
    plano.append(crearSvg('text', { x: 10, y }, fila), crearSvg('text', { x: ANCHO + 50, y }, fila));
    for (let num = 1; num <= POR_FILA; num++) {
      const id = `${fila}${num}`;
      const { x, y: yButaca } = posicion(i, num);
      const butaca = crearSvg('g', {
        class: 'butaca',
        role: 'checkbox',
        tabindex: id === 'A1' ? 0 : -1, // solo una butaca entra en el orden del Tab (paso 4)
        'data-id': id,
        'aria-label': `Fila ${fila}, butaca ${num}, ${soles(zonaDe(fila).precio)}`,
      },
      crearSvg('circle', { class: 'foco', cx: x, cy: yButaca, r: 18 }),
      crearSvg('circle', { cx: x, cy: yButaca, r: 13 }));
      butacas.set(id, butaca);
      plano.append(butaca);
    }
  });
}
// FIN PASO 2


// PASO 3: el estado de cada butaca
// Una butaca puede estar vendida, ser tuya (la elegiste en esta pestaña), estar
// en otra pestaña o estar libre. pintarPlano() se lo pone a cada <g> en
// data-estado, y el CSS hace el resto.

const estado = {
  vendidas: new Set(VENDIDAS_INICIALES),
  mias: new Map(), // 'F7' → { hasta }: hasta cuándo te la guardamos
  otras: new Set(), // las que eligieron otras pestañas
  reservadas: [], // las de tu última reserva, para mostrar sus boletos sellados
};

function estadoDe(id) {
  if (estado.vendidas.has(id)) return 'vendida';
  if (estado.mias.has(id)) return 'mia';
  if (estado.otras.has(id)) return 'otra';
  return 'libre';
}

function pintarPlano() {
  for (const [id, butaca] of butacas) {
    const actual = estadoDe(id);
    butaca.dataset.estado = actual;
    butaca.setAttribute('aria-checked', String(actual === 'mia'));
    butaca.setAttribute('aria-disabled', String(actual === 'vendida' || actual === 'otra'));
  }
  const libres = [...butacas.keys()].filter((id) => estadoDe(id) === 'libre').length;
  const enOtras = estado.otras.size ? `, ${cuantos(estado.otras.size, 'elegida', 'elegidas')} en otra pestaña` : '';
  contador.textContent = `Quedan ${cuantos(libres, 'butaca libre', 'butacas libres')}${enOtras}.`;
}

/** Después de cada cambio */
function actualizar() {
  pintarPlano();
  pintarBoletos(); // PASO 5
}
// FIN PASO 3


// PASO 4: elegir, con el mouse o con el teclado
// Un clic (o Enter, o la barra) elige o suelta una butaca. Con el teclado, las
// flechas se mueven por el plano: solo la butaca con el foco tiene tabindex 0
// («roving tabindex»), así el Tab entra al plano una vez y no 160.

async function alternar(id) {
  const actual = estadoDe(id);
  if (actual === 'vendida') return avisar(`La ${id} ya está vendida.`);
  if (actual === 'otra') return avisar(`La ${id} la está eligiendo otra pestaña. Si la suelta, vuelve a estar libre.`);
  if (actual === 'mia') {
    estado.mias.delete(id);
    await soltar(id); // PASO 6
  } else {
    if (estado.mias.size >= MAXIMO) return avisar(`Puedes reservar hasta ${MAXIMO} butacas a la vez.`);
    if (!(await apartar(id))) return perdida(id); // PASO 6
    estado.mias.set(id, { hasta: Date.now() + MINUTOS * 60_000 });
    estado.reservadas = [];
  }
  actualizar();
  avisarOtras(); // PASO 8
}

/** Mueve el foco: df filas y dc butacas desde la butaca id */
function moverFoco(id, df, dc) {
  const { fila, num } = partes(id);
  const i = Math.min(Math.max(FILAS.indexOf(fila) + df, 0), FILAS.length - 1);
  const n = Math.min(Math.max(num + dc, 1), POR_FILA);
  const siguiente = butacas.get(`${FILAS[i]}${n}`);
  butacas.get(id).setAttribute('tabindex', -1);
  siguiente.setAttribute('tabindex', 0);
  siguiente.focus();
}

const FLECHAS = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };

plano.addEventListener('click', (evento) => {
  const butaca = evento.target.closest('.butaca');
  if (butaca) alternar(butaca.dataset.id);
});
plano.addEventListener('keydown', (evento) => {
  const butaca = evento.target.closest('.butaca');
  if (!butaca) return;
  if (FLECHAS[evento.key]) {
    evento.preventDefault();
    moverFoco(butaca.dataset.id, ...FLECHAS[evento.key]);
  } else if (evento.key === 'Enter' || evento.key === ' ') {
    evento.preventDefault();
    alternar(butaca.dataset.id);
  }
});
// FIN PASO 4


// PASO 5: los boletos
// Cada butaca elegida se imprime como un boleto, con la plantilla <template>.
// Los boletos que ya están no se vuelven a crear (si no, la animación de
// imprimir se repetiría con cada cambio): se guardan en un Map por butaca.

const boletos = new Map(); // 'F7' → su <li>

function crearBoleto(id) {
  const { fila, num } = partes(id);
  const boleto = plantillaBoleto.content.firstElementChild.cloneNode(true);
  boleto.dataset.id = id;
  boleto.querySelector('[data-funcion]').textContent = FUNCION.nombre;
  boleto.querySelector('[data-cuando]').textContent = FUNCION.cuando;
  boleto.querySelector('[data-fila]').textContent = fila;
  boleto.querySelector('[data-num]').textContent = num;
  boleto.querySelector('[data-precio]').textContent = zonaDe(fila).precio;
  return boleto;
}

/** Las butacas en orden de sala: F7 antes que F12, y la fila A antes que la B */
const enOrden = (ids) => ids.toSorted((a, b) => a[0].localeCompare(b[0]) || partes(a).num - partes(b).num);

function pintarBoletos() {
  const ids = enOrden(estado.mias.size ? [...estado.mias.keys()] : estado.reservadas);
  for (const [id, boleto] of boletos) {
    if (!ids.includes(id)) {
      boleto.remove();
      boletos.delete(id);
    }
  }
  for (const id of ids) {
    if (!boletos.has(id)) boletos.set(id, crearBoleto(id));
    const boleto = boletos.get(id);
    boleto.classList.toggle('reservado', !estado.mias.size);
    pila.append(boleto); // append mueve al final: así quedan en orden
  }
  const suma = [...estado.mias.keys()].reduce((s, id) => s + zonaDe(id[0]).precio, 0);
  vacio.hidden = ids.length > 0;
  total.hidden = !estado.mias.size;
  total.replaceChildren(crear('span', { textContent: 'Total' }), crear('b', { textContent: soles(suma) }));
  reservarBoton.disabled = !estado.mias.size;
  reservarBoton.lastChild.textContent = estado.mias.size
    ? `Reservar ${cuantos(estado.mias.size, 'boleto', 'boletos')} · ${soles(suma)}`
    : 'Reservar';
  pintarTiempos(); // PASO 9
}
// FIN PASO 5


// PASO 6: apartar una butaca con Web Locks
// navigator.locks.request(nombre, callback) le da el candado a una sola pestaña
// a la vez. Con ifAvailable: true no espera en la fila: si otra pestaña ya lo
// tiene, el callback recibe null. El candado dura mientras dure la promesa que
// devuelve el callback, así que lo guardamos abierto hasta que se suelte la butaca.
// Y si cierras la pestaña, el navegador suelta sus candados solo.

const candados = new Map(); // 'F7' → { soltarCandado, liberado }

/** Intenta apartar la butaca. Devuelve una promesa con true si es tuya */
function apartar(id) {
  return new Promise((listo) => {
    // request devuelve una promesa que se cumple cuando el candado ya se soltó
    const liberado = navigator.locks.request(`butaca:${id}`, { ifAvailable: true }, (candado) => {
      if (!candado) {
        listo(false); // la tiene otra pestaña
        return;
      }
      return new Promise((soltarCandado) => {
        candados.set(id, { soltarCandado, liberado });
        listo(true);
      });
    });
  });
}

/** Suelta el candado de una butaca. La promesa se cumple cuando ya está libre */
async function soltar(id) {
  const candado = candados.get(id);
  if (!candado) return;
  candados.delete(id);
  candado.soltarCandado();
  await candado.liberado;
}

/** Otra pestaña ganó la butaca: su boleto se imprime roto, y se va */
function perdida(id) {
  estado.otras.add(id);
  const roto = crearBoleto(id);
  roto.classList.add('roto');
  roto.querySelector('.boleto-cuerpo').dataset.motivo = 'Lo apartó otra pestaña';
  pila.prepend(roto);
  setTimeout(() => roto.remove(), 4200);
  vacio.hidden = true;
  pintarPlano();
  avisar(`La ${id} la apartó otra pestaña justo antes. Elige otra butaca.`);
}
// FIN PASO 6


// PASO 7: qué butacas eligieron las otras pestañas
// navigator.locks.query() cuenta qué candados hay tomados en todo el sitio, en
// todas sus pestañas. Los de butacas que no son tuyas son de otras pestañas.

async function refrescar() {
  estado.vendidas = leerVendidas(); // PASO 10
  const { held } = await navigator.locks.query();
  estado.otras = new Set(held
    .map((candado) => candado.name)
    .filter((nombre) => nombre.startsWith('butaca:'))
    .map((nombre) => nombre.slice('butaca:'.length))
    .filter((id) => !estado.mias.has(id)));
  actualizar();
}
// FIN PASO 7


// PASO 8: avisarles a las otras pestañas, con BroadcastChannel
// Un BroadcastChannel une a todas las pestañas del sitio que abren un canal con
// el mismo nombre: lo que una manda con postMessage les llega a las demás (no a
// ella misma). Cada vez que esta pestaña cambia algo, avisa, y las otras se
// refrescan. Al cerrarse, avisa que se va: sus candados se sueltan un instante después.

const canal = new BroadcastChannel('teatro-del-malecon');

function avisarOtras(tipo = 'cambio') {
  canal.postMessage({ tipo });
  localStorage.setItem('teatro-pulso', `${tipo}:${Date.now()}`); // PASO 11
}

canal.addEventListener('message', (evento) => {
  // si la otra pestaña se está cerrando, sus candados se sueltan apenas después
  setTimeout(refrescar, evento.data?.tipo === 'adios' ? 300 : 0);
});
window.addEventListener('pagehide', () => avisarOtras('adios'));
// FIN PASO 8


// PASO 9: cinco minutos para decidir
// Una butaca elegida no puede quedar apartada para siempre: a los 5 minutos se
// suelta sola. Cada segundo se actualiza la cuenta regresiva de cada boleto.

function pintarTiempos() {
  const ahora = Date.now();
  for (const [id, { hasta }] of estado.mias) {
    const quedan = Math.max(0, Math.ceil((hasta - ahora) / 1000));
    const boleto = boletos.get(id);
    if (!boleto) continue;
    boleto.querySelector('[data-tiempo] span').textContent = reloj(quedan);
    boleto.classList.toggle('apurado', quedan <= 60);
  }
}

async function vencer() {
  const vencidas = [...estado.mias].filter(([, { hasta }]) => hasta <= Date.now()).map(([id]) => id);
  if (!vencidas.length) return pintarTiempos();
  for (const id of vencidas) estado.mias.delete(id);
  actualizar();
  await Promise.all(vencidas.map(soltar));
  avisarOtras();
  avisar(`Pasaron ${MINUTOS} minutos: soltamos ${formatoLista.format(enOrden(vencidas))}.`);
}

setInterval(vencer, 1000);
// FIN PASO 9


// PASO 10: reservar, con un candado para escribir
// Las butacas vendidas se guardan en localStorage, que comparten todas las
// pestañas. Leer, sumar las tuyas y guardar tiene que pasar de a una pestaña por
// vez: si dos lo hicieran al mismo tiempo, una pisaría lo que guardó la otra.
// Por eso va dentro de otro candado, 'teatro:venta', que espera su turno.

const CLAVE = 'teatro-vendidas';

/** Las vendidas guardadas, revisadas; o las del principio */
function leerVendidas() {
  try {
    const guardadas = JSON.parse(localStorage.getItem(CLAVE));
    if (Array.isArray(guardadas) && guardadas.every(esButaca)) return new Set(guardadas);
  } catch {
    // guardado roto: se ignora
  }
  return new Set(VENDIDAS_INICIALES);
}

async function reservar() {
  const ids = enOrden([...estado.mias.keys()]);
  if (!ids.length) return;
  reservarBoton.disabled = true;
  const vendio = await navigator.locks.request('teatro:venta', () => {
    const vendidas = leerVendidas();
    if (ids.some((id) => vendidas.has(id))) return false; // no debería pasar: estaban apartadas
    for (const id of ids) vendidas.add(id);
    localStorage.setItem(CLAVE, JSON.stringify([...vendidas]));
    return true;
  });
  if (!vendio) {
    avisar('Alguna butaca ya no estaba libre. Revisa el plano y elige otra vez.');
    estado.mias.clear();
    await Promise.all(ids.map(soltar));
    await refrescar();
    return;
  }
  estado.mias.clear();
  await Promise.all(ids.map(soltar));
  estado.reservadas = ids;
  estado.vendidas = leerVendidas();
  actualizar();
  avisarOtras();
  avisar(`¡Listo! Reservaste ${formatoLista.format(ids)}. Te esperamos en la función.`);
}

reservarBoton.addEventListener('click', reservar);
// FIN PASO 10


// PASO 11: probar la carrera
// «Abrir otra pestaña» abre la misma página al lado, para probar que solo una
// se lleva cada butaca. «Vaciar la sala» devuelve las vendidas al principio.
// Y un respaldo: algunos navegadores no comparten el BroadcastChannel cuando la
// página se abre como archivo (file://); el evento storage, que avisa cuando
// otra pestaña cambia localStorage, cubre ese caso.

otraPestanaBoton.addEventListener('click', () => window.open(location.href, '_blank'));

vaciarBoton.addEventListener('click', async () => {
  if (!confirm('¿Vaciar la sala? Las ventas vuelven a como estaban al abrir la función.')) return;
  await navigator.locks.request('teatro:venta', () => localStorage.removeItem(CLAVE));
  estado.reservadas = [];
  await refrescar();
  avisarOtras();
  avisar('La sala volvió a como estaba al abrir la venta.');
});

window.addEventListener('storage', (evento) => {
  if (evento.key === 'teatro-pulso' || evento.key === CLAVE) refrescar();
});
// FIN PASO 11


// ARRANQUE (desde el PASO 2): el plano, y lo que ya eligieron las otras pestañas
dibujarSala();
pintarPlano(); // PASO 3
refrescar(); // PASO 7
