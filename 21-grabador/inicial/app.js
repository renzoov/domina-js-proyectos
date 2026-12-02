// ─────────────────────────────────────────────────────────────
// Grabador de pantalla y cámara: Cabina
// Proyecto 21 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';

const $ = (selector) => document.querySelector(selector);
const avisar = (texto) => { $('#estado').textContent = texto; };

const estado = {
  pantalla: null,   // la Fuente que va de fondo
  camara: null,     // la Fuente de tu cara
  microfono: null,  // la Fuente de tu voz
  // Dónde va tu cara: su centro, en fracciones del lienzo, y su tamaño, en fracciones del alto
  cara: { x: 0.83, y: 0.7, tam: 0.36, forma: 'circulo' },
  grabando: false,  // mientras graba, el lienzo no muestra ayudas
};


// PASO 1: un reloj que no se duerme, y las fuentes de ejemplo

// Tu código va aquí

// FIN PASO 1


// PASO 2: tu pantalla y tu cámara de verdad

// Tu código va aquí

// FIN PASO 2


// PASO 3: juntar la pantalla y tu cara en el lienzo

// Tu código va aquí

// FIN PASO 3


// PASO 4: mover tu cara

// Tu código va aquí

// FIN PASO 4


// PASO 5: tu voz y el audio de la pestaña

// Tu código va aquí

// FIN PASO 5


// PASO 6: la cuenta regresiva

// Tu código va aquí

// FIN PASO 6


// PASO 7: grabar con MediaRecorder

// Tu código va aquí

// FIN PASO 7


// PASO 8: las tiras de fotos

// Tu código va aquí

// FIN PASO 8


// PASO 9: atajos, y que no se pierda nada

// Tu código va aquí

// FIN PASO 9
