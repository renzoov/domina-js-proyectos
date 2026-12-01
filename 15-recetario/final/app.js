// ─────────────────────────────────────────────────────────────
// Recetario en modo cocina: Mantel de hule
// Proyecto 15 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: las recetas, el estado y los elementos
// Cada ingrediente guarda su cantidad para las porciones de la receta, su
// unidad (gramos, mililitros, tazas, cucharadas… o ninguna, si se cuenta) y el
// pasillo del mercado donde se compra. Los pasos que necesitan esperar dicen
// cuántos minutos y cómo se llama su temporizador.

const RECETAS = [
  {
    id: 'lomo-saltado',
    nombre: 'Lomo saltado',
    origen: 'Perú · 40 minutos',
    foto: 'fotos/lomo-saltado.jpg',
    alt: 'Lomo saltado servido con arroz y papas fritas',
    porciones: 4,
    ingredientes: [
      { cantidad: 600, unidad: 'g', nombre: 'lomo fino', pasillo: 'Carnes y pescados' },
      { cantidad: 2, nombre: ['cebolla roja', 'cebollas rojas'], pasillo: 'Verduras y frutas' },
      { cantidad: 3, nombre: ['tomate', 'tomates'], pasillo: 'Verduras y frutas' },
      { cantidad: 1, nombre: ['ají amarillo', 'ajíes amarillos'], pasillo: 'Verduras y frutas' },
      { cantidad: 1000, unidad: 'g', nombre: 'papas amarillas', pasillo: 'Verduras y frutas' },
      { cantidad: 0.5, unidad: 'taza', nombre: 'culantro picado', pasillo: 'Verduras y frutas' },
      { cantidad: 2, unidad: 'taza', nombre: 'arroz', pasillo: 'Abarrotes' },
      { cantidad: 3, unidad: 'cda', nombre: 'sillao', pasillo: 'Abarrotes' },
      { cantidad: 1, unidad: 'cda', nombre: 'vinagre tinto', pasillo: 'Abarrotes' },
      { cantidad: 4, unidad: 'cda', nombre: 'aceite vegetal', pasillo: 'Abarrotes' },
    ],
    pasos: [
      { texto: 'Corta el lomo en tiras gruesas y sazónalo', consejo: 'Con sal y pimienta. Tiras del grosor de un dedo: así quedan jugosas por dentro.' },
      { texto: 'Pon a cocinar el arroz', consejo: 'Con el doble de agua, sal y un chorrito de aceite. Cuando hierva, tapa la olla y baja el fuego al mínimo.', minutos: 18, temporizador: 'Arroz' },
      { texto: 'Fríe las papas en bastones', consejo: 'En aceite bien caliente y en tandas, para que no se peguen. Escúrrelas sobre papel.', minutos: 8, temporizador: 'Papas fritas' },
      { texto: 'Saltea la carne a fuego muy alto, en dos tandas', consejo: 'Que la sartén humee antes de echarla. Si la echas toda junta, se cuece en su jugo en vez de dorarse.', minutos: 2, temporizador: 'Carne' },
      { texto: 'Agrega la cebolla, el tomate y el ají', consejo: 'Echa el sillao y el vinagre por el borde de la sartén. Solo un minuto: la cebolla tiene que quedar crocante.', minutos: 1, temporizador: 'Verduras' },
      { texto: 'Sirve con las papas, el culantro y el arroz', consejo: 'Mezcla las papas al final, justo antes de servir, para que no se ablanden.' },
    ],
  },
  {
    id: 'ceviche',
    nombre: 'Ceviche',
    origen: 'Perú · 30 minutos',
    foto: 'fotos/ceviche.jpg',
    alt: 'Ceviche con cebolla roja, camote y choclo',
    porciones: 4,
    ingredientes: [
      { cantidad: 800, unidad: 'g', nombre: 'pescado blanco', pasillo: 'Carnes y pescados' },
      { cantidad: 15, nombre: ['limón', 'limones'], pasillo: 'Verduras y frutas' },
      { cantidad: 1, nombre: ['cebolla roja', 'cebollas rojas'], pasillo: 'Verduras y frutas' },
      { cantidad: 1, nombre: ['ají limo', 'ajíes limo'], pasillo: 'Verduras y frutas' },
      { cantidad: 0.25, unidad: 'taza', nombre: 'culantro picado', pasillo: 'Verduras y frutas' },
      { cantidad: 2, nombre: ['camote', 'camotes'], pasillo: 'Verduras y frutas' },
      { cantidad: 1, nombre: ['choclo', 'choclos'], pasillo: 'Verduras y frutas' },
      { cantidad: 1, unidad: 'cdta', nombre: 'sal', pasillo: 'Abarrotes' },
    ],
    pasos: [
      { texto: 'Pon a cocinar el camote y el choclo', consejo: 'En agua con sal, en ollas separadas. El camote está listo cuando un cuchillo entra sin esfuerzo.', minutos: 20, temporizador: 'Camote y choclo' },
      { texto: 'Corta el pescado en cubos y guárdalo en frío', consejo: 'Cubos de dos centímetros. El frío es lo que hace un buen ceviche.' },
      { texto: 'Corta la cebolla en pluma y lávala', consejo: 'En tiras finas, a lo largo. Lavarla con agua fría le quita lo picante.' },
      { texto: 'Sazona el pescado y exprime los limones encima', consejo: 'Sal, el ají picado y el culantro. Exprime los limones sin apretar demasiado: si sueltan la cáscara, amargan.' },
      { texto: 'Deja que el limón «cocine» el pescado', consejo: 'Mueve con cuidado. Cuando el pescado se pone blanco por fuera, está listo.', minutos: 3, temporizador: 'Ceviche' },
      { texto: 'Sirve con la cebolla encima, el camote y el choclo', consejo: 'Sírvelo enseguida: el ceviche no espera.' },
    ],
  },
  {
    id: 'churros',
    nombre: 'Churros con chocolate',
    origen: 'España · 45 minutos',
    foto: 'fotos/churros.jpg',
    alt: 'Churros de lazo junto a una taza de chocolate caliente',
    porciones: 4,
    ingredientes: [
      { cantidad: 250, unidad: 'ml', nombre: 'agua', pasillo: 'Abarrotes' },
      { cantidad: 150, unidad: 'g', nombre: 'harina', pasillo: 'Abarrotes' },
      { cantidad: 1, unidad: 'pizca', nombre: 'sal', pasillo: 'Abarrotes' },
      { cantidad: 500, unidad: 'ml', nombre: 'aceite para freír', pasillo: 'Abarrotes' },
      { cantidad: 200, unidad: 'g', nombre: 'chocolate para taza', pasillo: 'Abarrotes' },
      { cantidad: 4, unidad: 'cda', nombre: 'azúcar', pasillo: 'Abarrotes' },
      { cantidad: 1000, unidad: 'ml', nombre: 'leche', pasillo: 'Lácteos' },
    ],
    pasos: [
      { texto: 'Hierve el agua con la sal', consejo: 'En una olla mediana, a fuego alto.' },
      { texto: 'Echa la harina de golpe y mueve hasta que se despegue', consejo: 'Fuera del fuego, con una cuchara de palo. La masa tiene que quedar lisa y sin grumos.' },
      { texto: 'Deja reposar la masa', consejo: 'Tapada con un paño. Mientras tanto, calienta el aceite.', minutos: 10, temporizador: 'Masa' },
      { texto: 'Calienta la leche con el chocolate', consejo: 'A fuego bajo y sin dejar de mover, hasta que espese.', minutos: 8, temporizador: 'Chocolate' },
      { texto: 'Fríe los churros de a pocos', consejo: 'Con la manga, directo al aceite caliente. Dales la vuelta cuando estén dorados por abajo.', minutos: 4, temporizador: 'Churros' },
      { texto: 'Pasa los churros por azúcar y sirve', consejo: 'Calientes, con el chocolate en taza para mojarlos.' },
    ],
  },
];

const PASILLOS = ['Verduras y frutas', 'Carnes y pescados', 'Lácteos', 'Abarrotes'];
const MIN_PORCIONES = 1;
const MAX_PORCIONES = 24;

const estado = {
  receta: null,           // la receta en la hoja
  porciones: 4,           // para cuántas personas
  paso: 0,                // el paso en pantalla, desde 0
  temporizadores: new Map(), // id → temporizador (paso 7)
  quierePantalla: false,  // si pediste mantener la pantalla encendida (paso 10)
};

const reglasPlural = new Intl.PluralRules('es');
const cuantasPorciones = (n) => `${n} ${reglasPlural.select(n) === 'one' ? 'porción' : 'porciones'}`;

const $ = (selector) => document.querySelector(selector);
const recetasNav = $('#recetas');
const titulo = $('#titulo');
const origen = $('#origen');
const foto = $('#foto');
const menosBoton = $('#menos');
const masBoton = $('#mas');
const porcionesSalida = $('#porciones');
const pantallaBoton = $('#pantalla');
const abrirComprasBoton = $('#abrir-compras');
const para = $('#para');
const ingredientesLista = $('#ingredientes');
const pasoTexto = $('#paso-texto');
const pasoNumero = $('#paso-numero');
const consejo = $('#consejo');
const temporizarBoton = $('#temporizar');
const puntos = $('#puntos');
const anteriorBoton = $('#anterior');
const leerBoton = $('#leer');
const siguienteBoton = $('#siguiente');
const listaImanes = $('#lista-imanes');
const sinImanes = $('#sin-imanes');
const comprasDialogo = $('#compras');
const comprasPara = $('#compras-para');
const comprasLista = $('#compras-lista');
const desmarcarBoton = $('#desmarcar');
const imprimirBoton = $('#imprimir');
const aviso = $('#aviso');
const plantillaIman = $('#plantilla-iman');

/** Crea un elemento HTML con sus propiedades y sus hijos */
function crear(etiqueta, propiedades = {}, ...hijos) {
  const elemento = Object.assign(document.createElement(etiqueta), propiedades);
  elemento.append(...hijos);
  return elemento;
}

/** Vuelve a lanzar una animación de CSS: se quita la clase, se fuerza un dibujo y se pone otra vez */
function latir(elemento, clase) {
  elemento.classList.remove(clase);
  void elemento.offsetWidth;
  elemento.classList.add(clase);
}

/** Un aviso abajo, que se va solo a los 5 segundos (y lo lee un lector de pantalla) */
let avisoTimer = 0;
function avisar(texto) {
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(avisoTimer);
  avisoTimer = setTimeout(() => (aviso.hidden = true), 5000);
}
// FIN PASO 1


// PASO 2: las cantidades, con fracciones y unidades
// En la cocina se dice «1 ½ tazas», no «1,5 tazas». enFraccion() busca la
// fracción de cocina más cercana (¼, ⅓, ½, ⅔, ¾); si no se parece a ninguna,
// deja el número con un decimal. Los gramos y los mililitros los escribe
// Intl.NumberFormat con style: 'unit', que además sabe pasar a kilos y litros.

const FRACCIONES = [[0, ''], [1 / 4, '¼'], [1 / 3, '⅓'], [1 / 2, '½'], [2 / 3, '⅔'], [3 / 4, '¾'], [1, '']];
const decimal = new Intl.NumberFormat('es', { maximumFractionDigits: 1 });

/** 1.5 → '1 ½', 0.75 → '¾', 3 → '3', 2.4 → '2,4' */
function enFraccion(n) {
  const entero = Math.floor(n);
  const resto = n - entero;
  const [valor, simbolo] = FRACCIONES.reduce((mejor, fraccion) =>
    (Math.abs(fraccion[0] - resto) < Math.abs(mejor[0] - resto) ? fraccion : mejor));
  if (Math.abs(valor - resto) > 0.04) return decimal.format(n); // no se parece a ninguna fracción
  const total = entero + (valor === 1 ? 1 : 0);
  if (!simbolo) return String(total);
  return total ? `${total} ${simbolo}` : simbolo;
}

const enUnidad = (unidad) => new Intl.NumberFormat('es', { style: 'unit', unit: unidad, unitDisplay: 'short', maximumFractionDigits: 1 });
const GRAMOS = enUnidad('gram');
const KILOS = enUnidad('kilogram');
const MILILITROS = enUnidad('milliliter');
const LITROS = enUnidad('liter');
/** Los gramos y mililitros se redondean de 5 en 5: nadie pesa 937,5 g */
const redondear = (n) => Math.max(5, Math.round(n / 5) * 5);

const METRICAS = {
  g: (n) => (n >= 1000 ? KILOS.format(n / 1000) : GRAMOS.format(redondear(n))),
  ml: (n) => (n >= 1000 ? LITROS.format(n / 1000) : MILILITROS.format(redondear(n))),
};
const CASERAS = { taza: ['taza', 'tazas'], cda: ['cucharada', 'cucharadas'], cdta: ['cucharadita', 'cucharaditas'], pizca: ['pizca', 'pizcas'] };
/** ½ taza y 1 taza, pero 1 ½ tazas: el plural empieza después del 1 */
const enPlural = (n, [uno, varios]) => (n > 1 ? varios : uno);

/** El texto de un ingrediente para un factor de porciones: { cuanto: '1 ½ tazas', que: 'de arroz' } */
function textoIngrediente({ cantidad, unidad, nombre }, factor) {
  const n = cantidad * factor;
  if (METRICAS[unidad]) return { cuanto: METRICAS[unidad](n), que: `de ${nombre}` };
  if (CASERAS[unidad]) return { cuanto: `${enFraccion(n)} ${enPlural(n, CASERAS[unidad])}`, que: `de ${nombre}` };
  return { cuanto: enFraccion(n), que: Array.isArray(nombre) ? enPlural(n, nombre) : nombre };
}
// FIN PASO 2


// PASO 3: la receta en la hoja
// Las pestañas de arriba eligen la receta. pintarReceta() pone el título, la
// foto y los ingredientes, multiplicados por las porciones que pediste sobre
// las de la receta (el factor). La receta elegida se recuerda en localStorage.

function pintarPestanas() {
  recetasNav.replaceChildren(...RECETAS.map((receta) =>
    crear('button', { type: 'button', className: 'receta-pestana', value: receta.id },
      crear('img', { src: receta.foto, alt: '' }), receta.nombre)));
}

function pintarIngredientes(cambiaron = false) {
  const factor = estado.porciones / estado.receta.porciones;
  para.textContent = `Ingredientes para ${cuantasPorciones(estado.porciones)}`;
  ingredientesLista.replaceChildren(...estado.receta.ingredientes.map((ingrediente) => {
    const { cuanto, que } = textoIngrediente(ingrediente, factor);
    return crear('li', { className: cambiaron ? 'cambia' : '' }, crear('b', { textContent: cuanto }), ` ${que}`);
  }));
}

function pintarReceta() {
  const receta = estado.receta;
  titulo.textContent = receta.nombre;
  origen.textContent = receta.origen;
  foto.src = receta.foto;
  foto.alt = receta.alt;
  document.title = `${receta.nombre} · Recetario en modo cocina`;
  for (const pestana of recetasNav.children) pestana.setAttribute('aria-pressed', String(pestana.value === receta.id));
  pintarPorciones(); // PASO 4
  pintarIngredientes();
  pintarPaso(); // PASO 5
}

function elegirReceta(id) {
  estado.receta = RECETAS.find((receta) => receta.id === id) ?? RECETAS[0];
  estado.porciones = estado.receta.porciones;
  estado.porciones = leerPorciones(estado.receta); // PASO 4
  estado.paso = 0;
  localStorage.setItem('recetario-receta', estado.receta.id);
  pintarReceta();
}

recetasNav.addEventListener('click', (evento) => {
  const pestana = evento.target.closest('.receta-pestana');
  if (pestana) elegirReceta(pestana.value);
});

function arrancar() {
  pintarPestanas();
  elegirReceta(localStorage.getItem('recetario-receta'));
}
// FIN PASO 3


// PASO 4: las porciones
// − y + cambian las porciones de 1 en 1, entre 1 y 24, y los ingredientes se
// vuelven a escribir. Cada receta recuerda sus porciones en localStorage. Lo
// que se lee de localStorage se revisa: puede venir cualquier cosa.

function leerPorciones(receta) {
  const guardadas = Number(localStorage.getItem(`recetario-porciones-${receta.id}`));
  return Number.isInteger(guardadas) && guardadas >= MIN_PORCIONES && guardadas <= MAX_PORCIONES ? guardadas : receta.porciones;
}

function pintarPorciones() {
  porcionesSalida.value = estado.porciones;
  menosBoton.disabled = estado.porciones <= MIN_PORCIONES;
  masBoton.disabled = estado.porciones >= MAX_PORCIONES;
}

function cambiarPorciones(cambio) {
  const porciones = Math.min(MAX_PORCIONES, Math.max(MIN_PORCIONES, estado.porciones + cambio));
  if (porciones === estado.porciones) return;
  estado.porciones = porciones;
  localStorage.setItem(`recetario-porciones-${estado.receta.id}`, porciones);
  pintarPorciones();
  latir(porcionesSalida, 'cambia');
  pintarIngredientes(true);
}

menosBoton.addEventListener('click', () => cambiarPorciones(-1));
masBoton.addEventListener('click', () => cambiarPorciones(1));
// FIN PASO 4


// PASO 5: los pasos, de a uno
// El paso actual va en grande, con su consejo. Los puntos de abajo muestran
// todos los pasos: el actual lleva aria-current="step". Anterior y Siguiente
// (o las flechas del teclado) se mueven entre ellos.

function pintarPaso() {
  const pasos = estado.receta.pasos;
  const paso = pasos[estado.paso];
  pasoTexto.textContent = `${paso.texto}.`;
  pasoNumero.textContent = `Paso ${estado.paso + 1} de ${pasos.length}`;
  consejo.textContent = paso.consejo ?? '';
  puntos.replaceChildren(...pasos.map((otro, i) => crear('li', {},
    crear('button', { type: 'button', value: i, textContent: i + 1, className: i < estado.paso ? 'hecho' : '', ariaLabel: `Paso ${i + 1}: ${otro.texto}` }))));
  puntos.querySelector(`[value="${estado.paso}"]`).setAttribute('aria-current', 'step');
  anteriorBoton.disabled = estado.paso === 0;
  siguienteBoton.disabled = estado.paso === pasos.length - 1;
  pintarTemporizar(); // PASO 7
}

function irAPaso(numero) {
  const nuevo = Math.min(estado.receta.pasos.length - 1, Math.max(0, numero));
  if (nuevo === estado.paso) return;
  estado.paso = nuevo;
  pintarPaso();
  pasoTexto.focus({ preventScroll: true }); // así el lector de pantalla lee el paso nuevo
}

anteriorBoton.addEventListener('click', () => irAPaso(estado.paso - 1));
siguienteBoton.addEventListener('click', () => irAPaso(estado.paso + 1));
puntos.addEventListener('click', (evento) => {
  const boton = evento.target.closest('button');
  if (boton) irAPaso(Number(boton.value));
});

// Con las flechas, salvo que estés escribiendo o con la lista de compras abierta
document.addEventListener('keydown', (evento) => {
  if (comprasDialogo.open || evento.target.closest?.('input, textarea, select')) return;
  if (evento.key === 'ArrowRight') irAPaso(estado.paso + 1);
  if (evento.key === 'ArrowLeft') irAPaso(estado.paso - 1);
});
// FIN PASO 5


// PASO 6: un temporizador es una promesa
// esperar(ms, señal) devuelve una promesa que se cumple cuando pasa el tiempo.
// La señal es de un AbortController: si alguien llama a abort(), se limpia el
// setTimeout y la promesa se rechaza con un AbortError. Así se cancela una
// espera que ya empezó.

function esperar(ms, senal) {
  return new Promise((resolver, rechazar) => {
    if (senal?.aborted) return rechazar(senal.reason);
    const id = setTimeout(resolver, ms);
    senal?.addEventListener('abort', () => {
      clearTimeout(id);
      rechazar(senal.reason);
    }, { once: true });
  });
}

/** 102000 ms → '1:42' (redondea hacia arriba: a los 0,3 s todavía falta 1 s) */
function reloj(ms) {
  const segundos = Math.max(0, Math.ceil(ms / 1000));
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`;
}

const minutosLargos = new Intl.NumberFormat('es', { style: 'unit', unit: 'minute', unitDisplay: 'long' });
// FIN PASO 6


// PASO 7: varios temporizadores a la vez
// Cada temporizador guarda cuándo termina (no cuántos segundos le quedan:
// los setTimeout se atrasan cuando la pestaña está en segundo plano) y su
// AbortController. Se pinta como un imán; los imanes se ordenan con el que
// termina antes arriba. «+1 min» cancela la espera y empieza otra más larga.

const COLORES = [['#d7263d', '#fff'], ['#f4d35e', '#2e294e'], ['#137267', '#fff'], ['#2e294e', '#fff']];
let contador = 0;
const imanes = new Map(); // id → su <li>

/** Espera hasta que termine; si se cancela con abort(), no pasa nada */
function correr(temporizador) {
  temporizador.control = new AbortController();
  esperar(temporizador.termina - Date.now(), temporizador.control.signal)
    .then(() => terminar(temporizador))
    .catch((error) => {
      if (error.name !== 'AbortError') throw error;
    });
}

function ponerTemporizador(nombre, minutos) {
  prepararSonido(); // PASO 8
  const [color, letra] = COLORES[contador % COLORES.length];
  const temporizador = { id: ++contador, nombre, termina: Date.now() + minutos * 60_000, listo: false, color, letra };
  estado.temporizadores.set(temporizador.id, temporizador);
  correr(temporizador);
  pintarImanes();
  avisar(`Temporizador de ${minutosLargos.format(minutos)}: ${nombre}.`);
  return temporizador;
}

function terminar(temporizador) {
  temporizador.listo = true;
  pintarImanes();
  sonar(temporizador); // PASO 8
}

function sumarMinuto(temporizador) {
  temporizador.control.abort();
  temporizador.termina = (temporizador.listo ? Date.now() : temporizador.termina) + 60_000;
  temporizador.listo = false;
  correr(temporizador);
  pintarImanes();
}

function quitar(temporizador) {
  temporizador.control.abort();
  estado.temporizadores.delete(temporizador.id);
  imanes.get(temporizador.id)?.remove();
  imanes.delete(temporizador.id);
  pintarImanes();
}

function pintarImanes() {
  const ordenados = [...estado.temporizadores.values()].toSorted((a, b) => (b.listo - a.listo) || (a.termina - b.termina));
  for (const temporizador of ordenados) {
    if (!imanes.has(temporizador.id)) {
      const iman = plantillaIman.content.firstElementChild.cloneNode(true);
      iman.dataset.id = temporizador.id;
      iman.style.setProperty('--color', temporizador.color);
      iman.style.setProperty('--letra', temporizador.letra);
      iman.querySelector('[data-nombre]').textContent = temporizador.nombre;
      imanes.set(temporizador.id, iman);
    }
    listaImanes.append(imanes.get(temporizador.id)); // append mueve al final: así quedan en orden
  }
  sinImanes.hidden = estado.temporizadores.size > 0;
  pintarTiempos();
  pintarTemporizar();
}

/** Cada cuarto de segundo: el tiempo de cada imán (no reordena) */
function pintarTiempos() {
  const ahora = Date.now();
  for (const temporizador of estado.temporizadores.values()) {
    const iman = imanes.get(temporizador.id);
    const queda = temporizador.termina - ahora;
    iman.classList.toggle('listo', temporizador.listo);
    iman.classList.toggle('pronto', !temporizador.listo && queda <= 60_000);
    iman.querySelector('[data-tiempo]').textContent = temporizador.listo ? '¡Listo!' : reloj(queda);
    iman.setAttribute('aria-label', `${temporizador.nombre}: ${temporizador.listo ? 'listo' : `quedan ${reloj(queda)}`}`);
  }
}

/** El botón del paso: «Poner 8 minutos · Papas fritas», o apagado si ya corre */
function pintarTemporizar() {
  const paso = estado.receta.pasos[estado.paso];
  temporizarBoton.hidden = !paso.minutos;
  if (!paso.minutos) return;
  const corriendo = [...estado.temporizadores.values()].some((t) => t.nombre === paso.temporizador && !t.listo);
  temporizarBoton.disabled = corriendo;
  temporizarBoton.lastChild.textContent = corriendo
    ? `${paso.temporizador}: ya está corriendo`
    : `Poner ${minutosLargos.format(paso.minutos)} · ${paso.temporizador}`;
}

temporizarBoton.addEventListener('click', () => {
  const paso = estado.receta.pasos[estado.paso];
  ponerTemporizador(paso.temporizador, paso.minutos);
});

listaImanes.addEventListener('click', (evento) => {
  const boton = evento.target.closest('[data-accion]');
  if (!boton) return;
  const temporizador = estado.temporizadores.get(Number(boton.closest('.iman').dataset.id));
  if (boton.dataset.accion === 'mas') sumarMinuto(temporizador);
  else quitar(temporizador);
});

setInterval(pintarTiempos, 250);
// FIN PASO 7


// PASO 8: cuando suena
// El sonido se hace con Web Audio: tres pitidos de un oscilador, con un
// volumen que sube y baja rápido para que no chasquee. Los navegadores solo
// dejan sonar audio después de un clic, así que el AudioContext se crea (o
// se despierta) al poner el temporizador. En el teléfono, además, vibra.

let audio = null;

function prepararSonido() {
  const Contexto = window.AudioContext ?? window.webkitAudioContext;
  if (!Contexto) return;
  audio ??= new Contexto();
  if (audio.state === 'suspended') audio.resume();
}

function pitar() {
  if (!audio) return;
  const inicio = audio.currentTime;
  for (let i = 0; i < 3; i++) {
    const t = inicio + i * 0.35;
    const oscilador = audio.createOscillator();
    const volumen = audio.createGain();
    oscilador.frequency.value = 880;
    volumen.gain.setValueAtTime(0.0001, t);
    volumen.gain.exponentialRampToValueAtTime(0.3, t + 0.02);
    volumen.gain.exponentialRampToValueAtTime(0.0001, t + 0.25);
    oscilador.connect(volumen).connect(audio.destination);
    oscilador.start(t);
    oscilador.stop(t + 0.3);
  }
}

function sonar(temporizador) {
  pitar();
  navigator.vibrate?.([200, 100, 200]);
  avisar(`¡Listo: ${temporizador.nombre}!`);
  hablar(`¡Listo! ${temporizador.nombre}.`); // PASO 9
}
// FIN PASO 8


// PASO 9: leer en voz alta
// speechSynthesis lee el paso con una voz en español, para seguir la receta
// sin mirar la pantalla. También avisa en voz alta qué temporizador sonó.
// Si el navegador no puede hablar, el botón se esconde.

const sintesis = window.speechSynthesis; // undefined si el navegador no habla
let voces = [];
const cargarVoces = () => (voces = sintesis.getVoices());
/** Primero una voz de Perú, si hay; si no, cualquiera en español */
const vozEspanol = () => voces.find((voz) => voz.lang === 'es-PE') ?? voces.find((voz) => voz.lang.startsWith('es')) ?? null;

function hablar(texto) {
  if (!sintesis) return;
  sintesis.cancel(); // si estaba leyendo otra cosa, se calla
  const dicho = new SpeechSynthesisUtterance(texto);
  dicho.lang = 'es';
  dicho.voice = vozEspanol();
  dicho.rate = 0.95;
  sintesis.speak(dicho);
}

leerBoton.addEventListener('click', () => {
  const paso = estado.receta.pasos[estado.paso];
  hablar(`Paso ${estado.paso + 1}. ${paso.texto}. ${paso.consejo ?? ''}`);
});

if (sintesis) {
  cargarVoces();
  sintesis.addEventListener('voiceschanged', cargarVoces); // las voces llegan un rato después
} else {
  leerBoton.hidden = true;
}
// FIN PASO 9


// PASO 10: la pantalla siempre encendida
// navigator.wakeLock.request('screen') le pide al sistema que no apague la
// pantalla. Devuelve un «candado» que se suelta solo cuando cambias de
// pestaña o minimizas: al volver, si lo habías pedido, se pide otra vez.

let candado = null;

async function encenderPantalla() {
  try {
    candado = await navigator.wakeLock.request('screen');
    candado.addEventListener('release', () => {
      candado = null;
      pintarPantalla();
    });
  } catch (error) {
    estado.quierePantalla = false;
    avisar(`No se pudo mantener la pantalla encendida (${error.message}).`);
  }
  pintarPantalla();
}

function pintarPantalla() {
  // presionado (aria-pressed) mientras el candado está tomado
  pantallaBoton.setAttribute('aria-pressed', String(Boolean(candado)));
}

pantallaBoton.addEventListener('click', async () => {
  if (candado) {
    estado.quierePantalla = false;
    await candado.release();
  } else {
    estado.quierePantalla = true;
    await encenderPantalla();
  }
});

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && estado.quierePantalla && !candado) encenderPantalla();
});

if (!('wakeLock' in navigator)) pantallaBoton.hidden = true;
// FIN PASO 10


// PASO 11: la lista de compras, por pasillo
// Object.groupBy agrupa los ingredientes por su pasillo: { 'Abarrotes': [...],
// 'Lácteos': [...] }. Se recorren en el orden de PASILLOS, el del mercado. Lo
// que ya compraste queda marcado en localStorage. «Imprimir» usa la hoja de
// estilos @media print, que esconde todo menos la lista.

const claveCompras = () => `recetario-compras-${estado.receta.id}`;

function leerMarcadas() {
  try {
    const guardadas = JSON.parse(localStorage.getItem(claveCompras()));
    return new Set(Array.isArray(guardadas) ? guardadas : []);
  } catch {
    return new Set();
  }
}

function pintarCompras() {
  const factor = estado.porciones / estado.receta.porciones;
  const marcadas = leerMarcadas();
  const porPasillo = Object.groupBy(estado.receta.ingredientes, (ingrediente) => ingrediente.pasillo);
  comprasPara.textContent = `${estado.receta.nombre}, para ${cuantasPorciones(estado.porciones)}`;
  comprasLista.replaceChildren(...PASILLOS.filter((pasillo) => porPasillo[pasillo]).map((pasillo) =>
    crear('section', { className: 'pasillo' },
      crear('h3', { textContent: pasillo }),
      ...porPasillo[pasillo].map((ingrediente) => {
        const { cuanto, que } = textoIngrediente(ingrediente, factor);
        const clave = estado.receta.ingredientes.indexOf(ingrediente);
        return crear('label', {},
          crear('input', { type: 'checkbox', value: clave, checked: marcadas.has(clave) }),
          crear('span', {}, crear('b', { textContent: cuanto }), ` ${que}`));
      }))));
}

comprasLista.addEventListener('change', () => {
  const marcadas = [...comprasLista.querySelectorAll('input:checked')].map((casilla) => Number(casilla.value));
  localStorage.setItem(claveCompras(), JSON.stringify(marcadas));
});

abrirComprasBoton.addEventListener('click', () => {
  pintarCompras();
  comprasDialogo.showModal();
});

desmarcarBoton.addEventListener('click', () => {
  localStorage.removeItem(claveCompras());
  pintarCompras();
});

imprimirBoton.addEventListener('click', () => window.print());
// FIN PASO 11


// ARRANQUE (desde el PASO 3): las pestañas y la última receta que usaste
arrancar();
