// ─────────────────────────────────────────────────────────────
// Galería SPA con compresor: Gris con un acento
// Proyecto 17 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: los datos, los formatos y la lista
// Una foto es un objeto con su nombre, el archivo original (un Blob) y, cuando
// se comprime, su versión WebP. Las fotos de ejemplo vienen en la carpeta
// fotos/. Los pesos se muestran con Intl.NumberFormat y sus unidades: 3,1 MB,
// 402 kB. La lista es una tabla: cada fila sale de un <template>.

// Tu código va aquí

// FIN PASO 1


// PASO 2: traer las fotos de ejemplo con fetch
// Para comprimir una foto hacen falta sus bytes, no solo un <img>. fetch()
// pide el archivo y .blob() entrega su contenido como un Blob, el mismo tipo
// de objeto que es un archivo que sueltas en la página. Se piden todas a la
// vez con Promise.allSettled: si una falla, las demás siguen.

// Tu código va aquí

// FIN PASO 2


// PASO 3: un router propio
// La página nunca se recarga: cada «página» es un hash en la dirección,
// como #/todas, #/favoritas/cusco o #/subir. Al cambiar el hash, el navegador
// avisa con el evento hashchange; el router busca la ruta que coincide,
// saca sus parámetros (:lista, :id) y pinta lo que corresponde. Los enlaces
// son <a href="#/..."> comunes, así que el botón «atrás» funciona solo.

// Tu código va aquí

// FIN PASO 3


// PASO 4: transiciones animadas con View Transitions
// document.startViewTransition(cambio) toma una foto de la página, aplica el
// cambio y anima del antes al después. Lo que tiene view-transition-name
// se anima por separado: la página del medio (en estilos.css) y la miniatura
// de la foto que eliges, que viaja hasta la vista grande. Si el navegador no
// lo conoce, o la persona pidió menos movimiento, animar() devuelve false y
// navegar() hace el cambio sin animación.

// Tu código va aquí

// FIN PASO 4


// PASO 5: el compresor, en un Web Worker
// Comprimir una foto grande tarda: si lo hiciera la página, se congelaría.
// Un Web Worker es otro hilo, con su propio código: recibe la foto con
// postMessage, la comprime y devuelve el resultado. Su código es la función
// compresor(): la convertimos en texto, en un Blob, y el Worker la carga
// desde esa dirección. Por eso no puede usar nada de afuera de la función.
// Allí, createImageBitmap lee la foto, un OffscreenCanvas la dibuja más chica
// y convertToBlob la guarda como WebP. Safari no sabe crear WebP: entonces
// entrega un PNG, y en ese caso usamos JPEG. Un navegador sin OffscreenCanvas
// no puede dibujar dentro del Worker: ahí el plan B comprime en la página,
// con un <canvas> común (la página se traba un poco, pero funciona).

// Tu código va aquí

// FIN PASO 5


// PASO 6: la cola y el total ahorrado
// Las fotos se comprimen de a una: la cola es una lista, y procesarCola()
// saca la primera, la comprime con await y sigue con la siguiente. Mientras
// tanto la página responde, porque el trabajo pesado está en el Worker.
// Cada foto lista suma a «Ahorraste», y la barra muestra qué parte del peso
// original queda.

// Tu código va aquí

// FIN PASO 6


// PASO 7: el antes y el después
// La foto elegida se ve en grande, dos veces, una encima de la otra: abajo el
// original y arriba la versión comprimida, recortada con clip-path desde la
// línea. Un <input type="range"> invisible cubre la foto: arrastrarlo (o usar
// las flechas del teclado) mueve la línea. Las imágenes se muestran con
// URL.createObjectURL(blob), y cada dirección se libera con revokeObjectURL
// cuando ya no se usa: si no, el navegador guarda esos bytes hasta cerrar la
// pestaña. «Descargar» es un <a download> que apunta a esa misma dirección.

// Tu código va aquí

// FIN PASO 7


// PASO 8: la calidad en vivo
// Al mover «Calidad», la foto se vuelve a comprimir y la vista previa cambia
// mientras arrastras. El control manda decenas de eventos por segundo: si
// cada uno pidiera una compresión, la cola del Worker crecería sin parar.
// Por eso hay a lo más un pedido en marcha; si llegan valores nuevos mientras
// tanto, se guarda solo el último, y se comprime al terminar el anterior.

// Tu código va aquí

// FIN PASO 8


// PASO 9: subir fotos arrastrándolas
// Una zona para soltar necesita tres eventos: dragover (con preventDefault,
// para que el navegador deje soltar), dragleave y drop, que trae los archivos
// en dataTransfer.files. El <input type="file"> hace lo mismo con un clic.
// Cada archivo es un File, que es un Blob con nombre: se puede comprimir
// igual que las fotos de ejemplo. Al terminar, la página muestra la primera.

// Tu código va aquí

// FIN PASO 9


// PASO 10: favoritas, guardadas en localStorage
// Las favoritas son un Set de ids. localStorage guarda texto, así que se
// convierte a una lista con JSON. La primera vez, cuatro fotos de ejemplo ya
// vienen marcadas.

// Tu código va aquí

// FIN PASO 10
