// ─────────────────────────────────────────────────────────────
// Terminal en el navegador: Caracol
// Proyecto 25 de domina-js: https://domina-js.pages.dev/proyectos
//
// Una terminal que guarda los archivos en el disco privado del navegador (OPFS).
// Cada comando es un generador asíncrono: en una tubería, las líneas pasan de a una.
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';

const $ = (selector) => document.querySelector(selector);
const pantalla = $('#pantalla');
const salida = $('#salida');
const entrada = $('#entrada');

const estado = {
  cwd: [],          // la carpeta actual, en partes: ['viajes', 'fotos'] es ~/viajes/fotos
  ocupada: false,   // hay un comando corriendo
  cortar: false,    // apretaste Ctrl+C mientras corría
  historial: [],    // los comandos que escribiste (PASO 7)
  enHistorial: 0,   // dónde estás al recorrerlo con las flechas (PASO 7)
  borrador: '',     // lo que estabas escribiendo antes de subir con ↑ (PASO 7)
  tabs: 0,          // cuántas veces seguidas apretaste Tab (PASO 8)
  familia: null,    // la familia del manual que está abierta (PASO 9)
};

/** Un error de la terminal: se muestra en rojo, sin más detalles */
class ErrorCaracol extends Error {}

const escapar = (texto) => String(texto).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** ~/viajes/fotos, a partir de las partes */
const rutaTexto = (partes) => (partes.length ? `~/${partes.join('/')}` : '~');

/**
 * Lo que entrega un comando es un texto, o un objeto con su html (con colores) y su texto.
 * En una tubería, el comando siguiente usa el texto.
 */
const textoDe = (linea) => (typeof linea === 'string' ? linea : linea.texto);

/** Agrega una línea a la pantalla */
function imprimir(linea, clase) {
  const div = document.createElement('div');
  if (typeof linea === 'string') div.textContent = linea;
  else if (linea.nodo) div.append(linea.nodo);
  else div.innerHTML = linea.html;
  if (clase) div.className = clase;
  salida.append(div);
  if (salida.childElementCount > 3000) salida.firstElementChild.remove();
}

const bajar = () => (pantalla.scrollTop = pantalla.scrollHeight);

function pintarPrompt() {
  const ruta = rutaTexto(estado.cwd);
  $('#prompt').innerHTML = `<span class="pr">ana@caracol</span><span class="dim">:</span><span class="pa">${escapar(ruta)}</span><span class="dim">$</span>`;
  $('#donde').textContent = ruta;
}

/** 2,1 KB */
function tamano(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const [valor, unidad] = bytes < 1024 ** 2 ? [bytes / 1024, 'KB'] : bytes < 1024 ** 3 ? [bytes / 1024 ** 2, 'MB'] : [bytes / 1024 ** 3, 'GB'];
  return `${valor.toLocaleString('es', { maximumFractionDigits: 1 })} ${unidad}`;
}

/** 28 nov 18:02 */
function fecha(ms) {
  const d = new Date(ms);
  const mes = d.toLocaleString('es', { month: 'short' }).replace('.', '');
  return `${String(d.getDate()).padStart(2, '0')} ${mes} ${d.toTimeString().slice(0, 5)}`;
}

function avisar(texto) {
  const aviso = $('#aviso');
  aviso.textContent = texto;
  aviso.hidden = false;
  clearTimeout(avisar.espera);
  avisar.espera = setTimeout(() => (aviso.hidden = true), 5000);
}

// ── El teclado ──
$('#linea').addEventListener('submit', (evento) => {
  evento.preventDefault();
  enviar(entrada.value); // PASO 3
});

entrada.addEventListener('keydown', alTeclear);

function alTeclear(evento) {
  if (evento.key === 'ArrowUp' || evento.key === 'ArrowDown') moverHistorial(evento.key === 'ArrowUp' ? -1 : 1, evento); // PASO 7
  if (evento.key === 'Tab') tabular(evento); // PASO 8
  else estado.tabs = 0; // PASO 8
  const letra = evento.key.toLowerCase();
  if (evento.ctrlKey && letra === 'l') {
    evento.preventDefault();
    salida.replaceChildren();
  }
  // Ctrl+C sin nada elegido: corta el comando que corre, o deja la línea y empieza otra
  if (evento.ctrlKey && letra === 'c' && entrada.selectionStart === entrada.selectionEnd) {
    evento.preventDefault();
    if (estado.ocupada) estado.cortar = true;
    else {
      imprimir({ html: `${$('#prompt').innerHTML} ${escapar(entrada.value)}<span class="dim">^C</span>` });
      entrada.value = '';
      bajar();
    }
  }
}

// Un clic en la pantalla lleva al teclado (salvo que estés eligiendo texto para copiar)
pantalla.addEventListener('click', () => {
  if (!getSelection().toString()) entrada.focus();
});

// Las teclas que faltan en el teléfono: escriben un signo o hacen de Tab y de flechas
const teclas = document.querySelector('.teclas');
teclas.addEventListener('pointerdown', (evento) => evento.preventDefault()); // que el teclado no se cierre
teclas.addEventListener('click', (evento) => {
  const boton = evento.target.closest('button');
  if (!boton) return;
  if (boton.dataset.texto) entrada.setRangeText(boton.dataset.texto, entrada.selectionStart, entrada.selectionEnd, 'end');
  else alTeclear({ key: boton.dataset.tecla, ctrlKey: false, preventDefault() {} });
  entrada.focus();
});


// PASO 1: El disco del navegador

// Tu código va aquí

// FIN PASO 1


// PASO 2: Leer la línea

// Tu código va aquí

// FIN PASO 2


// PASO 3: Los comandos son generadores

// Tu código va aquí

// FIN PASO 3


// PASO 4: Filtros para las tuberías

// Tu código va aquí

// FIN PASO 4


// PASO 5: Moverse por las carpetas

// Tu código va aquí

// FIN PASO 5


// PASO 6: Permisos, bit a bit

// Tu código va aquí

// FIN PASO 6


// PASO 7: El historial

// Tu código va aquí

// FIN PASO 7


// PASO 8: Completar con Tab

// Tu código va aquí

// FIN PASO 8


// PASO 9: El manual al costado

// Tu código va aquí

// FIN PASO 9


// PASO 10: Fotos y espacio

// Tu código va aquí

// FIN PASO 10
