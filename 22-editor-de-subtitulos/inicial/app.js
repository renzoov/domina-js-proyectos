// ─────────────────────────────────────────────────────────────
// Editor de subtítulos: Globo
// Proyecto 22 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';

const $ = (selector) => document.querySelector(selector);
const video = $('#video');

let ocultarAviso;
function avisar(texto) {
  const aviso = $('#estado');
  aviso.textContent = texto;
  aviso.classList.add('visible');
  clearTimeout(ocultarAviso);
  ocultarAviso = setTimeout(() => aviso.classList.remove('visible'), 4500);
}

const estado = {
  nombre: '',     // el nombre del video
  clave: '',      // con qué nombre se guardan sus subtítulos en el navegador (PASO 8)
  duracion: 0,    // cuánto dura el video, en segundos
  subs: [],       // los subtítulos, ordenados por cuándo empiezan
  elegido: null,  // el que se está editando
  picos: null,    // el volumen del sonido, para dibujar la onda (PASO 4)
};

// Cada vez que algo cambia se llama a pintar(), y pintar() hace todo lo que hay en este Set.
// Así cada paso agrega lo suyo (la lista, el video, la línea de tiempo…) sin tocar lo anterior.
const alPintar = new Set();
function pintar() {
  for (const tarea of alPintar) tarea();
}


// PASO 1: los subtítulos, sus tiempos y la lista

// Tu código va aquí

// FIN PASO 1


// PASO 2: el video, y los subtítulos encima

// Tu código va aquí

// FIN PASO 2


// PASO 3: la línea de tiempo

// Tu código va aquí

// FIN PASO 3


// PASO 4: las miniaturas y la onda del sonido

// Tu código va aquí

// FIN PASO 4


// PASO 5: mover y estirar los globos

// Tu código va aquí

// FIN PASO 5


// PASO 6: escribir el texto, con negrita y cursiva

// Tu código va aquí

// FIN PASO 6


// PASO 7: los atajos J, K y L, y crear, dividir y borrar

// Tu código va aquí

// FIN PASO 7


// PASO 8: descargar el .vtt, abrir uno, y guardar solo

// Tu código va aquí

// FIN PASO 8
