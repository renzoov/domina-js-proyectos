// ─────────────────────────────────────────────────────────────
// Dividir la cuenta: La boleta
// Proyecto 12 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: los datos de ejemplo, los formatos y los elementos
// La plata se guarda en céntimos, en números enteros: 18 soles con 60 son 1860.
// Una persona se guarda por su posición en la lista de personas (0 es Ana).
// Cada gasto del ejemplo es un array corto:
//   [concepto, céntimos, quién pagó, categoría, foto]

const CATEGORIAS = {
  comida: 'Comida',
  alojamiento: 'Alojamiento',
  transporte: 'Transporte',
  paseos: 'Paseos',
  entradas: 'Entradas',
};
// Las únicas fotos que puede pedir un gasto, además de las de las categorías
const FOTOS = ['dunas', 'torta', 'ceviche', 'pisco-sour', 'taxi', 'lomo-saltado'];
const MAXIMO_PERSONAS = 12;

const EJEMPLO = {
  nombre: 'Viaje a Huacachina',
  personas: ['Ana', 'Beto', 'Carla', 'Diego', 'Elena'],
  gastos: [
    ['Hostal en Huacachina', 48000, 0, 'alojamiento', null],
    ['Tubulares en las dunas', 30000, 0, 'paseos', 'dunas'],
    ['Torta de cumpleaños', 22000, 1, 'comida', 'torta'],
    ['Ceviche para cinco', 18600, 1, 'comida', 'ceviche'],
    ['Pisco sour', 9600, 2, 'comida', 'pisco-sour'],
    ['Taxi al hostal', 7000, 3, 'transporte', 'taxi'],
    ['Lomo saltado', 15000, 4, 'comida', 'lomo-saltado'],
  ],
};

/** 150200 céntimos → 'S/ 1,502.00' */
const formatoDinero = new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' });
const dinero = (centimos) => formatoDinero.format(centimos / 100);
/** 150200 → '1,502.00', como en la boleta */
const formatoBoleta = new Intl.NumberFormat('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const montoBoleta = (centimos) => formatoBoleta.format(centimos / 100);
/** -20440 → '−204.40'; 47960 → '+479.60' */
const conSigno = (centimos) => (centimos > 0 ? '+' : centimos < 0 ? '−' : '') + montoBoleta(Math.abs(centimos));
/** ['Ana', 'Beto', 'Carla'] → 'Ana, Beto y Carla' */
const formatoLista = new Intl.ListFormat('es', { type: 'conjunction' });
/** Elige la palabra en singular o en plural: cuantos(1, 'gasto', 'gastos') → '1 gasto' */
const reglasPlural = new Intl.PluralRules('es');
const cuantos = (n, singular, plural) => `${n} ${reglasPlural.select(n) === 'one' ? singular : plural}`;
const formatoFecha = new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeStyle: 'short' });

const $ = (selector) => document.querySelector(selector);
const nombre = $('#nombre');
const meta = $('#boleta-meta');
const fecha = $('#fecha');
const lineas = $('#lineas');
const sinGastos = $('#sin-gastos');
const totalTexto = $('#total');
const porPersona = $('#por-persona');
const saldosLista = $('#saldos');
const personasLista = $('#personas');
const formPersona = $('#form-persona');
const formGasto = $('#form-gasto');
const campos = formGasto.elements;
const tituloForm = $('#titulo-form');
const pagoSelect = $('#pago');
const categoriasCampo = $('#categorias');
const chipsEntre = $('#chips-entre');
const errorGasto = $('#error-gasto');
const guardarBoton = $('#guardar-gasto');
const cancelarBoton = $('#cancelar');
const fotos = $('#fotos');
const plantillaFoto = $('#plantilla-foto');
const resumen = $('#resumen');
const cupones = $('#cupones');
const copiarBoton = $('#copiar');
const enlaceInfo = $('#enlace-info');
const enlace = $('#enlace');
const nuevaBoton = $('#nueva');
const aviso = $('#aviso');
const anuncio = $('#anuncio');

/** Crea un elemento con sus propiedades (y su dataset) y le agrega sus hijos */
function crear(etiqueta, { dataset, ...propiedades } = {}, ...hijos) {
  const elemento = document.createElement(etiqueta);
  Object.assign(elemento, propiedades);
  Object.assign(elemento.dataset, dataset);
  elemento.append(...hijos);
  return elemento;
}

/** Lo lee un lector de pantalla, sin mostrarse */
function anunciar(texto) {
  anuncio.textContent = texto;
}

/** Un aviso abajo, que se va solo a los 4 segundos */
let avisoTimer = 0;
function avisar(texto) {
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(avisoTimer);
  avisoTimer = setTimeout(() => (aviso.hidden = true), 4000);
}
// FIN PASO 1


// PASO 2: la plata, en céntimos
// 0.1 + 0.2 da 0.30000000000000004: con decimales, las sumas se desvían. En
// céntimos enteros, las cuentas son exactas. aCentimos lee lo que escribiste sin
// pasar por un número con decimales, y repartir divide sin perder ni un céntimo.

/** '18.6' → 1860; '18,60' → 1860; '18' → 1800. Si no se puede leer, null */
function aCentimos(texto) {
  const partes = String(texto).trim().match(/^(\d{1,7})(?:[.,](\d{1,2}))?$/);
  if (!partes) return null;
  const [, soles, decimales = ''] = partes;
  const centimos = Number(soles) * 100 + Number(decimales.padEnd(2, '0'));
  return centimos > 0 ? centimos : null;
}

/** Reparte en n partes que suman exacto: repartir(1000, 3) → [334, 333, 333] */
function repartir(centimos, n) {
  const base = Math.floor(centimos / n);
  const sobran = centimos % n; // los céntimos que sobran van uno a uno a los primeros
  return Array.from({ length: n }, (_, i) => base + (i < sobran ? 1 : 0));
}
// FIN PASO 2


// PASO 3: los saldos, con reduce
// El saldo de cada uno es lo que pagó menos lo que le toca. Si es positivo, le
// deben; si es negativo, debe. Como todo va en céntimos enteros, los saldos de
// todos suman exactamente cero.

/** Lo que pagó y lo que le toca a cada persona, y los saldos, en céntimos */
function calcular(cuenta) {
  const ceros = () => cuenta.personas.map(() => 0);
  const total = cuenta.gastos.reduce((suma, gasto) => suma + gasto.centimos, 0);
  const pagado = cuenta.gastos.reduce((suma, gasto) => {
    suma[gasto.pago] += gasto.centimos;
    return suma;
  }, ceros());
  const toca = cuenta.gastos.reduce((suma, gasto) => {
    repartir(gasto.centimos, gasto.entre.length).forEach((parte, k) => {
      suma[gasto.entre[k]] += parte;
    });
    return suma;
  }, ceros());
  const saldos = pagado.map((p, i) => p - toca[i]);
  return { total, pagado, toca, saldos };
}
// FIN PASO 3


// PASO 4: la cuenta y la boleta
// La cuenta vive en un objeto: el nombre, las personas, los gastos y las
// transferencias ya pagadas. expandir() la arma desde la forma corta (la del
// ejemplo, y en el paso 10 la del enlace). actualizar() vuelve a pintar todo.

/** De la forma corta a la cuenta: cada gasto con su id y entre quiénes se divide */
function expandir({ nombre: titulo, personas, gastos, pagadas = [] }) {
  return {
    nombre: titulo,
    personas: [...personas],
    gastos: gastos.map(([concepto, centimos, pago, categoria, foto, entre]) => ({
      id: crypto.randomUUID(),
      concepto,
      centimos,
      pago,
      categoria,
      foto,
      entre: entre ?? personas.map((_, i) => i), // sin lista, entre todos
    })),
    pagadas: [...pagadas],
  };
}

let cuenta = expandir(EJEMPLO);

/** 'entre todos' o 'entre Ana y Beto' */
function entreQuienes(gasto) {
  if (gasto.entre.length === cuenta.personas.length) return 'entre todos';
  return `entre ${formatoLista.format(gasto.entre.map((i) => cuenta.personas[i]))}`;
}

function pintarBoleta(nuevo) {
  const { total, saldos } = calcular(cuenta);
  if (document.activeElement !== nombre) nombre.value = cuenta.nombre;
  meta.textContent = `${cuantos(cuenta.personas.length, 'persona', 'personas')} · ${cuantos(cuenta.gastos.length, 'gasto', 'gastos')}`;
  fecha.textContent = formatoFecha.format(new Date());
  lineas.replaceChildren(...cuenta.gastos.map((gasto) => crear('li', { className: gasto.id === nuevo ? 'nueva' : '' },
    crear('p', { className: 'linea-gasto' }, crear('span', { textContent: gasto.concepto }), crear('span', { textContent: montoBoleta(gasto.centimos) })),
    crear('p', { className: 'linea-detalle', textContent: `  pagó ${cuenta.personas[gasto.pago]}, ${entreQuienes(gasto)}` }))));
  sinGastos.hidden = cuenta.gastos.length > 0;
  totalTexto.textContent = montoBoleta(total);
  // si todos los gastos son entre todos, a cada uno le toca lo mismo
  const n = cuenta.personas.length;
  const parejo = n > 0 && cuenta.gastos.every((gasto) => gasto.entre.length === n);
  porPersona.replaceChildren(
    crear('span', { textContent: parejo ? `Por persona (÷${n})` : 'A cada uno, su parte' }),
    crear('span', { textContent: parejo ? montoBoleta(total / n) : '' }));
  saldosLista.replaceChildren(...cuenta.personas.map((persona, i) => crear('li',
    { className: saldos[i] > 0 ? 'positivo' : saldos[i] < 0 ? 'negativo' : '' },
    crear('span', { textContent: persona }), crear('span', { textContent: conSigno(saldos[i]) }))));
}

function pintar(nuevo) {
  pintarBoleta(nuevo);
  pintarFotos(); // PASO 5
  pintarPersonas(); // PASO 6
  pintarOpciones(); // PASO 7
  pintarCupones(); // PASO 8
}

/** Después de cada cambio: pintar (y guardar) */
function actualizar({ nuevo } = {}) {
  pintar(nuevo);
  guardar(); // PASO 9
  actualizarEnlace(); // PASO 10
}

nombre.addEventListener('input', () => {
  cuenta.nombre = nombre.value.trim() || 'Cuenta sin nombre';
  actualizar();
});
// FIN PASO 4


// PASO 5: las fotos de los gastos
// Cada gasto se muestra con su foto: la suya, si es del ejemplo, o la de su
// categoría. El más reciente va primero, y más grande (eso lo hace el CSS).

/** La foto de un gasto: la suya o la de su categoría */
const fotoDe = (gasto) => (gasto.foto ? `fotos/${gasto.foto}.jpg` : `fotos/categoria-${gasto.categoria}.jpg`);

function pintarFotos() {
  fotos.replaceChildren(...cuenta.gastos.toReversed().map((gasto) => {
    const foto = plantillaFoto.content.firstElementChild.cloneNode(true);
    foto.dataset.id = gasto.id;
    foto.querySelector('[data-foto]').src = fotoDe(gasto);
    foto.querySelector('[data-concepto]').textContent = gasto.concepto;
    foto.querySelector('[data-monto]').textContent = dinero(gasto.centimos);
    foto.querySelector('[data-detalle]').textContent = `Pagó ${cuenta.personas[gasto.pago]}, ${entreQuienes(gasto)}`;
    foto.classList.toggle('editando', gasto.id === editando); // PASO 7
    return foto;
  }));
}

function alTocarFoto(evento) {
  const boton = evento.target.closest('[data-accion]');
  if (!boton) return;
  const id = boton.closest('.foto').dataset.id;
  const gasto = cuenta.gastos.find((g) => g.id === id);
  if (boton.dataset.accion === 'editar') editarGasto(gasto); // PASO 7
  if (boton.dataset.accion !== 'borrar') return;
  cuenta.gastos = cuenta.gastos.filter((g) => g.id !== id);
  if (editando === id) terminarEdicion(); // PASO 7
  actualizar();
  avisar(`Borraste «${gasto.concepto}».`);
}

fotos.addEventListener('click', alTocarFoto);
// FIN PASO 5


// PASO 6: las personas
// Se puede agregar a alguien (sin repetir nombres) y quitar a quien no pagó
// ningún gasto: sale de los repartos. Como los gastos guardan a las personas por
// su posición, al quitar una hay que correr un lugar a las que estaban después.

/** ¿Se la puede quitar? No, si pagó algo o si es la única en algún reparto */
const esNecesaria = (i) => cuenta.gastos.some((gasto) => gasto.pago === i || (gasto.entre.length === 1 && gasto.entre[0] === i));

function pintarPersonas() {
  personasLista.replaceChildren(...cuenta.personas.map((persona, i) => {
    const necesaria = esNecesaria(i);
    const quitar = crear('button', {
      type: 'button',
      disabled: necesaria,
      title: necesaria ? `${persona} pagó algún gasto (o es la única en uno): bórralo primero` : `Quitar a ${persona}`,
      dataset: { indice: i },
      innerHTML: '<svg class="icono" aria-hidden="true"><use href="#i-cerrar" /></svg>',
    });
    quitar.ariaLabel = `Quitar a ${persona}`;
    return crear('li', { className: 'persona' }, persona, quitar);
  }));
}

function agregarPersona(texto) {
  const nuevo = texto.trim().replace(/\s+/g, ' ');
  if (!nuevo) return 'Escribe un nombre.';
  // sin distinguir mayúsculas ni tildes: «Ana» y «ána» son la misma persona
  if (cuenta.personas.some((p) => p.localeCompare(nuevo, 'es', { sensitivity: 'base' }) === 0)) return `${nuevo} ya está en la cuenta.`;
  if (cuenta.personas.length >= MAXIMO_PERSONAS) return `Una cuenta tiene hasta ${MAXIMO_PERSONAS} personas.`;
  cuenta.personas.push(nuevo);
  for (const gasto of cuenta.gastos) {
    // quien se divide entre todos sigue entre todos
    if (gasto.entre.length === cuenta.personas.length - 1) gasto.entre.push(cuenta.personas.length - 1);
  }
  actualizar();
  return '';
}

function quitarPersona(i) {
  if (esNecesaria(i)) return;
  const persona = cuenta.personas[i];
  cuenta.personas.splice(i, 1);
  const correr = (j) => (j > i ? j - 1 : j);
  for (const gasto of cuenta.gastos) {
    gasto.pago = correr(gasto.pago);
    gasto.entre = gasto.entre.filter((j) => j !== i).map(correr);
  }
  actualizar();
  anunciar(`Quitaste a ${persona}.`);
}

formPersona.addEventListener('submit', (evento) => {
  evento.preventDefault();
  const campo = formPersona.elements.persona;
  const error = agregarPersona(campo.value);
  if (error) {
    avisar(error);
    return;
  }
  anunciar(`Agregaste a ${campo.value.trim()}.`);
  campo.value = '';
});
personasLista.addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-indice]');
  if (boton) quitarPersona(Number(boton.dataset.indice));
});
// FIN PASO 6


// PASO 7: el formulario del gasto
// El mismo formulario agrega un gasto nuevo o edita uno. Las personas del
// <select> y de los chips cambian con la cuenta, así que se vuelven a pintar,
// pero sin perder lo que estabas marcando.

let editando = null; // el id del gasto que se edita, o null

function armarCategorias() {
  categoriasCampo.append(...Object.entries(CATEGORIAS).map(([clave, texto], i) => crear('label', { className: 'categoria' },
    crear('input', { type: 'radio', name: 'categoria', value: clave, defaultChecked: i === 0 }),
    crear('span', {}, crear('img', { src: `fotos/categoria-${clave}.jpg`, alt: '' }), texto))));
}

function pintarOpciones() {
  const elegido = pagoSelect.value;
  const marcados = new Set([...chipsEntre.querySelectorAll(':checked')].map((c) => c.value));
  const habia = chipsEntre.children.length;
  pagoSelect.replaceChildren(...cuenta.personas.map((persona, i) => crear('option', { value: i, textContent: persona })));
  if (elegido !== '' && Number(elegido) < cuenta.personas.length) pagoSelect.value = elegido;
  chipsEntre.replaceChildren(...cuenta.personas.map((persona, i) => crear('label', { className: 'chip' },
    // la primera vez, o si llega alguien nuevo, va marcado
    crear('input', { type: 'checkbox', name: 'entre', value: i, checked: !habia || i >= habia || marcados.has(String(i)) }),
    crear('span', { textContent: persona }))));
}

/** Lee el formulario: los datos del gasto, o el error que hay que mostrar */
function leerFormulario() {
  if (!cuenta.personas.length) return { error: 'Primero agrega a las personas de la cuenta.' };
  const concepto = campos.concepto.value.trim();
  const centimos = aCentimos(campos.monto.value);
  const entre = [...chipsEntre.querySelectorAll(':checked')].map((c) => Number(c.value));
  if (!concepto) return { error: 'Ponle un nombre al gasto.', campo: campos.concepto };
  if (!centimos) return { error: 'Escribe el monto en soles, como 18.50.', campo: campos.monto };
  if (!entre.length) return { error: 'Marca al menos a una persona.', campo: chipsEntre.querySelector('input') };
  return { datos: { concepto, centimos, pago: Number(pagoSelect.value), categoria: campos.categoria.value, entre } };
}

function editarGasto(gasto) {
  editando = gasto.id;
  campos.concepto.value = gasto.concepto;
  campos.monto.value = (gasto.centimos / 100).toFixed(2);
  pagoSelect.value = gasto.pago;
  campos.categoria.value = gasto.categoria;
  for (const chip of chipsEntre.querySelectorAll('input')) chip.checked = gasto.entre.includes(Number(chip.value));
  tituloForm.textContent = `Editar «${gasto.concepto}»`;
  guardarBoton.lastChild.textContent = 'Guardar cambios';
  cancelarBoton.hidden = false;
  pintarFotos();
  formGasto.scrollIntoView({ behavior: 'smooth', block: 'center' });
  campos.concepto.focus({ preventScroll: true });
}

function terminarEdicion() {
  editando = null;
  formGasto.reset();
  for (const chip of chipsEntre.querySelectorAll('input')) chip.checked = true;
  tituloForm.textContent = 'Nuevo gasto';
  guardarBoton.lastChild.textContent = 'Agregar gasto';
  cancelarBoton.hidden = true;
  errorGasto.hidden = true;
  pintarFotos();
}

formGasto.addEventListener('submit', (evento) => {
  evento.preventDefault();
  const { datos, error, campo } = leerFormulario();
  errorGasto.hidden = !error;
  if (error) {
    errorGasto.textContent = error;
    campo?.focus();
    return;
  }
  let id = editando;
  if (editando) {
    // la foto propia del ejemplo se queda solo si no cambió la categoría
    const gasto = cuenta.gastos.find((g) => g.id === editando);
    if (gasto.categoria !== datos.categoria) gasto.foto = null;
    Object.assign(gasto, datos);
    anunciar(`Guardaste «${datos.concepto}».`);
  } else {
    id = crypto.randomUUID();
    cuenta.gastos.push({ id, foto: null, ...datos });
    anunciar(`Agregaste «${datos.concepto}», ${dinero(datos.centimos)}.`);
  }
  terminarEdicion();
  actualizar({ nuevo: id });
  campos.concepto.focus();
});
cancelarBoton.addEventListener('click', terminarEdicion);
// FIN PASO 7


// PASO 8: la menor cantidad de transferencias
// Con los saldos, el que más debe le paga al que más le deben: tanto como pueda,
// y el que queda en cero sale de la lista. Así, con n personas nunca hacen falta
// más de n − 1 transferencias. Cada cupón se puede marcar como pagado.

/** Quién le paga a quién, en céntimos: [{ de, a, centimos }] */
function transferencias(saldos) {
  const deudores = [];
  const acreedores = [];
  saldos.forEach((saldo, i) => {
    if (saldo < 0) deudores.push({ i, falta: -saldo });
    if (saldo > 0) acreedores.push({ i, falta: saldo });
  });
  deudores.sort((x, y) => y.falta - x.falta);
  acreedores.sort((x, y) => y.falta - x.falta);
  const salida = [];
  let d = 0;
  let a = 0;
  while (d < deudores.length && a < acreedores.length) {
    const centimos = Math.min(deudores[d].falta, acreedores[a].falta);
    salida.push({ de: deudores[d].i, a: acreedores[a].i, centimos });
    deudores[d].falta -= centimos;
    acreedores[a].falta -= centimos;
    if (deudores[d].falta === 0) d++;
    if (acreedores[a].falta === 0) a++;
  }
  return salida;
}

/** Sin simplificar: cuántos pares de personas tendrían que pasarse plata, gasto por gasto */
function sinSimplificar() {
  const deudas = new Map(); // 'menor>mayor' → lo que el menor le debe al mayor (o al revés, si es negativo)
  for (const gasto of cuenta.gastos) {
    repartir(gasto.centimos, gasto.entre.length).forEach((parte, k) => {
      const quien = gasto.entre[k];
      if (quien === gasto.pago) return;
      const clave = `${Math.min(quien, gasto.pago)}>${Math.max(quien, gasto.pago)}`;
      deudas.set(clave, (deudas.get(clave) ?? 0) + (quien < gasto.pago ? parte : -parte));
    });
  }
  return [...deudas.values()].filter((monto) => monto !== 0).length;
}

/** Un cupón se recuerda por quién, a quién y cuánto: si cambia la cuenta, ya es otro */
const claveCupon = (t) => `${cuenta.personas[t.de]}>${cuenta.personas[t.a]}:${t.centimos}`;

function pintarCupones() {
  const lista = transferencias(calcular(cuenta).saldos);
  const claves = new Set(lista.map(claveCupon));
  cuenta.pagadas = cuenta.pagadas.filter((clave) => claves.has(clave)); // las de otra cuenta, se olvidan
  const antes = sinSimplificar();
  resumen.textContent = lista.length
    ? `${cuantos(lista.length, 'transferencia', 'transferencias')}${antes > lista.length ? ` en vez de ${antes}` : ''}, y todos quedan en cero.`
    : 'Nadie le debe nada a nadie.';
  cupones.title = lista.length ? 'Toca un cupón cuando ya se pagó' : '';
  cupones.replaceChildren(...lista.map((t) => {
    const clave = claveCupon(t);
    const pagada = cuenta.pagadas.includes(clave);
    const boton = crear('button', { type: 'button', className: 'cupon', dataset: { clave } },
      crear('span', { className: 'cupon-quien', textContent: `${cuenta.personas[t.de]} → ${cuenta.personas[t.a]}` }),
      crear('span', { className: 'cupon-monto', textContent: dinero(t.centimos) }),
      crear('span', { className: 'cupon-estado', textContent: pagada ? 'pagado ✓' : 'pendiente' }));
    boton.ariaPressed = String(pagada);
    return crear('li', {}, boton);
  }));
}

cupones.addEventListener('click', (evento) => {
  const boton = evento.target.closest('.cupon');
  if (!boton) return;
  const { clave } = boton.dataset;
  const pagada = cuenta.pagadas.includes(clave);
  cuenta.pagadas = pagada ? cuenta.pagadas.filter((c) => c !== clave) : [...cuenta.pagadas, clave];
  actualizar();
  anunciar(pagada ? 'Marcada como pendiente.' : 'Marcada como pagada.');
});
// FIN PASO 8


// PASO 9: guardar, en la forma corta
// En localStorage se guarda la forma corta: los gastos como arrays, sin ids, y
// sin la lista de «entre» cuando es entre todos. Lo que se lee de afuera (de
// localStorage, o de un enlace en el paso 10) puede venir roto o armado a mano,
// así que se revisa entero antes de usarlo: si algo no cuadra, no se usa.

const CLAVE = 'boleta-cuenta';

/** De la cuenta a la forma corta */
function compactar(c) {
  const todos = c.personas.length;
  return {
    nombre: c.nombre,
    personas: c.personas,
    gastos: c.gastos.map((g) => {
      const corto = [g.concepto, g.centimos, g.pago, g.categoria, g.foto];
      return g.entre.length === todos ? corto : [...corto, g.entre];
    }),
    pagadas: c.pagadas,
  };
}

const esTexto = (valor, maximo) => typeof valor === 'string' && valor.trim().length > 0 && valor.length <= maximo;

/** ¿Es una cuenta que se puede usar? Revisa cada campo, cada gasto y cada índice */
function esCuentaValida(c) {
  if (!c || typeof c !== 'object' || !esTexto(c.nombre, 60)) return false;
  const { personas, gastos, pagadas = [] } = c;
  if (!Array.isArray(personas) || personas.length > MAXIMO_PERSONAS || !personas.every((p) => esTexto(p, 30))) return false;
  if (new Set(personas).size !== personas.length) return false;
  const esPersona = (i) => Number.isInteger(i) && i >= 0 && i < personas.length;
  const gastoValido = (g) => Array.isArray(g)
    && esTexto(g[0], 60)
    && Number.isInteger(g[1]) && g[1] > 0 && g[1] < 1e11
    && esPersona(g[2])
    && Object.hasOwn(CATEGORIAS, g[3])
    && (g[4] === null || FOTOS.includes(g[4]))
    && (g[5] === undefined || (Array.isArray(g[5]) && g[5].length > 0 && g[5].every(esPersona) && new Set(g[5]).size === g[5].length));
  return Array.isArray(gastos) && gastos.every(gastoValido) && Array.isArray(pagadas) && pagadas.every((p) => esTexto(p, 120));
}

function guardar() {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(compactar(cuenta)));
  } catch {
    // sin espacio o sin permiso: la cuenta sigue en pantalla y en el enlace
  }
}

/** La cuenta guardada, o null */
function leerGuardada() {
  try {
    const guardada = JSON.parse(localStorage.getItem(CLAVE));
    return esCuentaValida(guardada) ? expandir(guardada) : null;
  } catch {
    return null;
  }
}
// FIN PASO 9


// PASO 10: toda la cuenta en un enlace
// La forma corta, en JSON, se comprime con CompressionStream (deflate) y los
// bytes se pasan a base64url: letras, números, - y _, que van tal cual en una URL.
// El resultado va después del # del enlace: lo que va ahí nunca se manda al
// servidor, así que la cuenta solo la ven quienes tienen el enlace.

/** Bytes → base64url: base64 con - y _ en vez de + y /, y sin = al final */
function aBase64url(bytes) {
  let binario = '';
  for (const byte of bytes) binario += String.fromCharCode(byte);
  return btoa(binario).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

/** base64url → bytes */
function deBase64url(texto) {
  const binario = atob(texto.replaceAll('-', '+').replaceAll('_', '/'));
  return Uint8Array.from(binario, (letra) => letra.charCodeAt(0));
}

/** Texto → bytes comprimidos, en base64url */
async function comprimir(texto) {
  const flujo = new Blob([texto]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  return aBase64url(new Uint8Array(await new Response(flujo).arrayBuffer()));
}

/** Lo contrario: base64url → texto */
async function descomprimir(codigo) {
  const flujo = new Blob([deBase64url(codigo)]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(flujo).text();
}

/** Arma el enlace de la cuenta y dice cuánto se achicó */
async function actualizarEnlace() {
  const json = JSON.stringify(compactar(cuenta));
  const codigo = await comprimir(json);
  enlace.value = `${location.href.split('#')[0]}#c=${codigo}`;
  enlaceInfo.textContent = `El enlace lleva la cuenta entera en ${cuantos(codigo.length, 'letra', 'letras')} (sin comprimir serían ${json.length}).`;
}

async function copiarEnlace() {
  try {
    await navigator.clipboard.writeText(enlace.value);
    avisar('Enlace copiado: mándalo al grupo.');
  } catch {
    // sin permiso para el portapapeles: se selecciona para copiarlo a mano
    enlace.select();
    avisar('Copia el enlace de abajo con Ctrl + C.');
  }
}

copiarBoton.addEventListener('click', copiarEnlace);
// FIN PASO 10


// PASO 11: abrir un enlace y empezar otra cuenta
// Al abrir la página con #c=… se descomprime, se revisa y, si sirve, reemplaza a
// la cuenta guardada. Después se limpia la dirección: la cuenta ya quedó guardada,
// y si la editas, el enlace viejo dejaría de ser cierto.

/** Si la dirección trae una cuenta, la abre. Devuelve true si la abrió */
async function abrirEnlace() {
  const codigo = location.hash.match(/^#c=([\w-]+)$/)?.[1];
  if (!codigo) return false;
  history.replaceState(null, '', location.pathname + location.search);
  try {
    const compartida = JSON.parse(await descomprimir(codigo));
    if (!esCuentaValida(compartida)) throw new Error('cuenta inválida');
    cuenta = expandir(compartida);
  } catch {
    avisar('Ese enlace está roto o incompleto. Pídele a quien lo mandó que lo copie otra vez.');
    return false;
  }
  terminarEdicion();
  actualizar();
  avisar(`Abriste «${cuenta.nombre}», la cuenta que te compartieron.`);
  return true;
}

function nuevaCuenta() {
  const ok = confirm('¿Empezar otra cuenta? La de ahora se borra de este navegador (si la compartiste, sigue en el enlace).');
  if (!ok) return;
  cuenta = { nombre: 'Cuenta nueva', personas: [], gastos: [], pagadas: [] };
  terminarEdicion();
  actualizar();
  formPersona.elements.persona.focus();
  anunciar('Cuenta nueva, vacía. Empieza por las personas.');
}

window.addEventListener('hashchange', abrirEnlace);
nuevaBoton.addEventListener('click', nuevaCuenta);
// FIN PASO 11


// ARRANQUE (desde el PASO 4): la cuenta guardada (o la de ejemplo), y la del enlace si hay
armarCategorias(); // PASO 7
cuenta = leerGuardada() ?? cuenta; // PASO 9
pintar();
actualizarEnlace(); // PASO 10
abrirEnlace(); // PASO 11
