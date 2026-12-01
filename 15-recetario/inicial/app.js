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

// Tu código va aquí

// FIN PASO 1


// PASO 2: las cantidades, con fracciones y unidades
// En la cocina se dice «1 ½ tazas», no «1,5 tazas». enFraccion() busca la
// fracción de cocina más cercana (¼, ⅓, ½, ⅔, ¾); si no se parece a ninguna,
// deja el número con un decimal. Los gramos y los mililitros los escribe
// Intl.NumberFormat con style: 'unit', que además sabe pasar a kilos y litros.

// Tu código va aquí

// FIN PASO 2


// PASO 3: la receta en la hoja
// Las pestañas de arriba eligen la receta. pintarReceta() pone el título, la
// foto y los ingredientes, multiplicados por las porciones que pediste sobre
// las de la receta (el factor). La receta elegida se recuerda en localStorage.

// Tu código va aquí

// FIN PASO 3


// PASO 4: las porciones
// − y + cambian las porciones de 1 en 1, entre 1 y 24, y los ingredientes se
// vuelven a escribir. Cada receta recuerda sus porciones en localStorage. Lo
// que se lee de localStorage se revisa: puede venir cualquier cosa.

// Tu código va aquí

// FIN PASO 4


// PASO 5: los pasos, de a uno
// El paso actual va en grande, con su consejo. Los puntos de abajo muestran
// todos los pasos: el actual lleva aria-current="step". Anterior y Siguiente
// (o las flechas del teclado) se mueven entre ellos.

// Tu código va aquí

// FIN PASO 5


// PASO 6: un temporizador es una promesa
// esperar(ms, señal) devuelve una promesa que se cumple cuando pasa el tiempo.
// La señal es de un AbortController: si alguien llama a abort(), se limpia el
// setTimeout y la promesa se rechaza con un AbortError. Así se cancela una
// espera que ya empezó.

// Tu código va aquí

// FIN PASO 6


// PASO 7: varios temporizadores a la vez
// Cada temporizador guarda cuándo termina (no cuántos segundos le quedan:
// los setTimeout se atrasan cuando la pestaña está en segundo plano) y su
// AbortController. Se pinta como un imán; los imanes se ordenan con el que
// termina antes arriba. «+1 min» cancela la espera y empieza otra más larga.

// Tu código va aquí

// FIN PASO 7


// PASO 8: cuando suena
// El sonido se hace con Web Audio: tres pitidos de un oscilador, con un
// volumen que sube y baja rápido para que no chasquee. Los navegadores solo
// dejan sonar audio después de un clic, así que el AudioContext se crea (o
// se despierta) al poner el temporizador. En el teléfono, además, vibra.

// Tu código va aquí

// FIN PASO 8


// PASO 9: leer en voz alta
// speechSynthesis lee el paso con una voz en español, para seguir la receta
// sin mirar la pantalla. También avisa en voz alta qué temporizador sonó.
// Si el navegador no puede hablar, el botón se esconde.

// Tu código va aquí

// FIN PASO 9


// PASO 10: la pantalla siempre encendida
// navigator.wakeLock.request('screen') le pide al sistema que no apague la
// pantalla. Devuelve un «candado» que se suelta solo cuando cambias de
// pestaña o minimizas: al volver, si lo habías pedido, se pide otra vez.

// Tu código va aquí

// FIN PASO 10


// PASO 11: la lista de compras, por pasillo
// Object.groupBy agrupa los ingredientes por su pasillo: { 'Abarrotes': [...],
// 'Lácteos': [...] }. Se recorren en el orden de PASILLOS, el del mercado. Lo
// que ya compraste queda marcado en localStorage. «Imprimir» usa la hoja de
// estilos @media print, que esconde todo menos la lista.

// Tu código va aquí

// FIN PASO 11
