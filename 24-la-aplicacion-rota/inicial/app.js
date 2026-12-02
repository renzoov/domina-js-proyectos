// Sazón: un recetario con 512 recetas. Funciona mal a propósito: tiene 8 fallas escondidas.
// Encuéntralas con las DevTools (F12) y arréglalas. El «Parte de cocina» de la derecha las mide.

performance.mark('sazon:inicio');

const $ = (selector) => document.querySelector(selector);
const grilla = $('#grilla');
const buscador = $('#buscar');
const detalle = $('#detalle');
const botonGuardar = $('#guardar');

const estado = {
  region: '',
  texto: '',
  visibles: [],   // las recetas que se ven en la grilla, en orden
  abierta: null,  // la receta del detalle
};

// ── Ayudantes ──
Array.prototype.sinRepetidos = function () {
  return [...new Set(this)];
};

function sinTildes(texto) {
  return texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

function elemento(etiqueta, clase, texto) {
  const el = document.createElement(etiqueta);
  if (clase) el.className = clase;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

const minutos = (m) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
const estrellas = (e) => `★ ${e.toLocaleString('es', { minimumFractionDigits: 1 })}`;

class Favoritas {
  constructor() {
    this.ids = new Set(JSON.parse(localStorage.getItem('sazon:favoritas') ?? '[]'));
  }

  tiene(id) {
    return this.ids.has(id);
  }

  alternar() {
    const id = estado.abierta.id;
    if (this.ids.has(id)) this.ids.delete(id);
    else this.ids.add(id);
    localStorage.setItem('sazon:favoritas', JSON.stringify([...this.ids]));
    pintarGuardar();
    pintarCuentaFavoritas();
  }
}

function pintarGuardar() {
  const guardada = favoritas.tiene(estado.abierta.id);
  botonGuardar.setAttribute('aria-pressed', String(guardada));
  botonGuardar.lastElementChild.textContent = guardada ? 'Guardada' : 'Guardar';
}

function pintarCuentaFavoritas() {
  $('#n-favoritas').textContent = favoritas.ids.size || '';
}

function conectarGuardar() {
  botonGuardar.addEventListener('click', favoritas.alternar);
}

function pintarFavoritas() {
  $('#titulo-favoritas').textContent = `Favoritas · ${guardadas.length}`;
  const guardadas = RECETAS.filter((receta) => favoritas.tiene(receta.id));
  $('#sin-favoritas').hidden = guardadas.length > 0;
  pintarTarjetas($('#lista-favoritas'), guardadas);
}

function mostrarVista() {
  const vista = location.hash === '#favoritas' ? 'favoritas' : 'recetas';
  for (const seccion of document.querySelectorAll('.vista')) seccion.hidden = seccion.id !== `vista-${vista}`;
  for (const enlace of document.querySelectorAll('.riel a')) {
    if (enlace.hash === `#${vista}`) enlace.setAttribute('aria-current', 'page');
    else enlace.removeAttribute('aria-current');
  }
  if (detalle.open) detalle.close();
  if (vista === 'favoritas') pintarFavoritas();
}

function pintarIngredientes(receta) {
  const lista = $('#ingredientes');
  lista.replaceChildren();
  for (const i in receta.ingredientes) {
    const ingrediente = receta.ingredientes[i];
    lista.append(elemento('li', '', ingrediente));
  }
}

async function cargarComentarios(receta) {
  const caja = $('#comentarios');
  caja.setAttribute('aria-busy', 'true');
  caja.replaceChildren(elemento('p', 'cargando', 'Cargando comentarios…'));
  const lista = await pedirComentarios(receta.id);
  // Si mientras esperaba se abrió otra receta, estos comentarios ya no van
  if (estado.abierta !== receta) return;
  caja.removeAttribute('aria-busy');
  if (!lista.length) return caja.replaceChildren(elemento('p', 'vacio', 'Todavía nadie comentó esta receta.'));
  caja.replaceChildren(...lista.map(([quien, texto]) => {
    const comentario = elemento('p', 'comentario');
    comentario.append(elemento('b', '', quien), ` ${texto}`);
    return comentario;
  }));
}

// Las palabras de los ingredientes, para comparar recetas
function palabrasDe(receta) {
  const palabras = sinTildes(receta.ingredientes.join(' ')).split(/[^a-zñ]+/).filter((p) => p.length > 3);
  return palabras.sinRepetidos();
}

// Cuántas palabras de ingredientes comparten dos recetas
function parecido(a, b) {
  const deA = palabrasDe(a);
  return palabrasDe(b).filter((palabra) => deA.includes(palabra)).length;
}

// Las 3 recetas de otros platos que más ingredientes comparten con esta
function parecidasDe(receta) {
  return RECETAS.filter((otra) => otra.plato !== receta.plato)
    .map((otra) => ({ receta: otra, comunes: parecido(receta, otra) }))
    .sort((x, y) => y.comunes - x.comunes)
    .filter(({ receta: otra }, i, todas) => todas.findIndex((x) => x.receta.plato === otra.plato) === i) // un plato distinto cada una
    .slice(0, 3);
}

// Calcula de una vez las parecidas de las 512 recetas
function calcularTodasLasParecidas() {
  return new Map(RECETAS.map((receta) => [receta.id, parecidasDe(receta)]));
}

function pintarParecidas(parecidas) {
  $('#parecidas').replaceChildren(...parecidas.map(({ receta, comunes }) => {
    const li = elemento('li');
    const boton = elemento('button', 'parecida');
    boton.type = 'button';
    boton.append(elemento('b', '', receta.plato), elemento('span', '', `de ${receta.cocinera} · ${comunes} ingredientes en común`));
    boton.addEventListener('click', () => mostrarReceta(receta));
    li.append(boton);
    return li;
  }));
}

// Cada foto ocupa el ancho de su tarjeta, con la proporción de su plato (alto ÷ ancho)
function ajustarFotos(lista) {
  performance.mark('sazon:ajustar');
  const tarjetas = [...lista.children];
  for (const tarjeta of tarjetas) {
    const ancho = tarjeta.offsetWidth;
    tarjeta.querySelector('.foto').style.height = `${ancho * tarjeta.dataset.proporcion}px`;
  }
  performance.measure('sazon:ajustar', 'sazon:ajustar');
}

// Abre el detalle desde la grilla
function abrirReceta(receta) {
  mostrarReceta(receta);
  detalle.show();
  $('#d-plato').focus();
  // Con las flechas se pasa a la receta de al lado, y con Esc se cierra
  document.addEventListener('keydown', (evento) => alTeclear(evento));
}

// Se llama cuando el detalle se cierra (con la ✕, con Esc o al cambiar de vista)
function alCerrar() {
  if (detalle.open) return; // el aviso llega tarde: ya se abrió otra
  estado.abierta = null;
  grilla.querySelector(`[data-id="${detalle.dataset.id}"] .tarjeta`)?.focus();
}

function alTeclear(evento) {
  if (!detalle.open) return;
  if (evento.key === 'Escape') detalle.close();
  if (evento.key === 'ArrowRight') mostrarReceta(vecina(estado.abierta, 1));
  if (evento.key === 'ArrowLeft') mostrarReceta(vecina(estado.abierta, -1));
}

function vecina(receta, paso) {
  const lista = estado.visibles.length ? estado.visibles : RECETAS;
  const i = lista.indexOf(receta);
  return lista[(i + paso + lista.length) % lista.length];
}

// Llena el detalle con una receta
function mostrarReceta(receta) {
  estado.abierta = receta;
  detalle.dataset.id = receta.id;
  $('#d-foto').src = `fotos/${receta.foto}.jpg`;
  $('#d-plato').textContent = receta.plato;
  $('#d-de').textContent = `La versión de ${receta.cocinera} · ${receta.ciudad}`;
  $('#d-meta').textContent = `${minutos(receta.minutos)} · ${receta.porciones} porciones · ${receta.region} · ${estrellas(receta.estrellas)}`;
  pintarIngredientes(receta);
  $('#pasos').replaceChildren(...receta.pasos.map((texto) => elemento('li', '', texto)));
  pintarParecidas(parecidas.get(receta.id));
  pintarGuardar();
  cargarComentarios(receta);
  detalle.scrollTop = 0;
}

// Para saber de qué receta es cada tarjeta cuando se hace clic
const recetaDe = new Map();

function tarjeta(receta) {
  const li = elemento('li');
  li.dataset.id = receta.id;
  li.dataset.proporcion = receta.proporcion;
  const boton = elemento('button', 'tarjeta');
  boton.type = 'button';
  const foto = elemento('span', 'foto');
  const img = elemento('img');
  img.src = `fotos/${receta.foto}.jpg`;
  img.alt = '';
  img.loading = 'lazy';
  foto.append(img);
  boton.append(foto, elemento('span', 't-plato', receta.plato), elemento('span', 't-de', `de ${receta.cocinera} · ${receta.ciudad}`),
    elemento('span', 't-meta', `${minutos(receta.minutos)} · ${estrellas(receta.estrellas)}`));
  li.append(boton);
  recetaDe.set(li, receta);
  return li;
}

function pintarTarjetas(lista, recetas) {
  lista.replaceChildren(...recetas.map(tarjeta));
  ajustarFotos(lista);
}

function pintarLista() {
  const texto = sinTildes(estado.texto.trim());
  estado.visibles = RECETAS.filter((receta) =>
    (!estado.region || receta.region === estado.region) &&
    (!texto || sinTildes(`${receta.plato} ${receta.cocinera} ${receta.ciudad}`).includes(texto)));
  $('#cuantas').textContent = `${estado.visibles.length.toLocaleString('es', { useGrouping: 'always' })} recetas`;
  $('#vacio').hidden = estado.visibles.length > 0;
  pintarTarjetas(grilla, estado.visibles);
}

function alHacerClic(evento) {
  const li = evento.target.closest('li[data-id]');
  if (li && evento.target.closest('.tarjeta')) abrirReceta(recetaDe.get(li));
}

const favoritas = new Favoritas();
const parecidas = calcularTodasLasParecidas();
performance.mark('sazon:preparada');
performance.measure('sazon:preparar', 'sazon:inicio', 'sazon:preparada');

conectarGuardar();
buscador.addEventListener('input', () => {
  estado.texto = buscador.value;
  pintarLista();
});
for (const filtro of document.querySelectorAll('.fil button')) {
  filtro.addEventListener('click', () => {
    estado.region = filtro.dataset.region;
    for (const otro of document.querySelectorAll('.fil button')) otro.setAttribute('aria-pressed', String(otro === filtro));
    pintarLista();
  });
}
grilla.addEventListener('click', alHacerClic);
$('#lista-favoritas').addEventListener('click', alHacerClic);
detalle.addEventListener('close', alCerrar);
window.addEventListener('hashchange', mostrarVista);
// Si cambia el ancho de la grilla, las fotos se vuelven a ajustar
let anchoGrilla = 0;
new ResizeObserver(([cambio]) => {
  if (cambio.contentRect.width === anchoGrilla) return;
  anchoGrilla = cambio.contentRect.width;
  requestAnimationFrame(() => ajustarFotos(grilla)); // en el cuadro siguiente, para no encadenar avisos
}).observe(grilla);

pintarCuentaFavoritas();
pintarLista();
mostrarVista();
performance.mark('sazon:lista');
