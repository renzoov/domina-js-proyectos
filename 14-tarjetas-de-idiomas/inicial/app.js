// ─────────────────────────────────────────────────────────────
// Tarjetas de idiomas con voz: Karaoke
// Proyecto 14 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: el mazo de ejemplo, el estado y los elementos
// Cada tarjeta tiene la palabra en el idioma que aprendes, su traducción, cómo
// se pronuncia y una foto. Las cinco cajas son las de Leitner: las tarjetas que
// sabes suben de caja y vuelven cada vez más espaciadas.

// Tu código va aquí

// FIN PASO 1


// PASO 2: las fechas, con Temporal y con Date como plan B
// Una repetición cae en un día del calendario, sin hora: eso es un
// Temporal.PlainDate. Las fechas se guardan como texto ISO ('2026-12-01'), que
// además se ordena bien al compararlo. Si el navegador todavía no trae
// Temporal, cada función hace lo mismo con Date, en UTC.

// Tu código va aquí

// FIN PASO 2


// PASO 3: el Mazo, un objeto iterable
// Un mazo guarda sus tarjetas en un campo privado. Para recorrerlas desde
// afuera no hace falta exponer el array: el mazo es iterable, porque tiene un
// método [Symbol.iterator] que es un generador. Así funcionan for…of, el
// spread [...mazo] y Array.from(mazo). pendientes() es otro generador: da las
// tarjetas que tocan hoy, de a una y recién cuando se las piden.

// Tu código va aquí

// FIN PASO 3


// PASO 4: guardar los mazos en IndexedDB
// Cada mazo se guarda entero, con sus tarjetas y en qué caja está cada una.
// La primera vez que se abre la base, se siembra el mazo de ejemplo. Los
// pedidos de IndexedDB avisan con eventos: se envuelven en promesas para usar await.

// Tu código va aquí

// FIN PASO 4


// PASO 5: la sesión, con un generador
// Una sesión de repaso es un generador: da una tarjeta con yield y se queda en
// pausa hasta que le contestan con next(true) (la sabías) o next(false). La que
// fallas vuelve a la caja 1 y al final de la cola; cuando la cola se vacía, el
// generador termina y devuelve el resumen con return.

// Tu código va aquí

// FIN PASO 5


// PASO 6: la tarjeta en pantalla
// La foto va de fondo, como el video de un karaoke. La palabra empieza borrosa:
// primero intentas decirla de memoria. Encima de la palabra apagada hay una
// copia con el degradado, recortada hasta --avance (de 0 a 1): cuando avanza,
// la palabra se pinta de izquierda a derecha.

// Tu código va aquí

// FIN PASO 6


// PASO 7: «La sabía» y «No la sabía»
// Contestar revela la palabra, la deja un momento en pantalla y le pasa la
// respuesta al generador. Después se guarda el mazo: la tarjeta cambió de caja.
// Mientras tanto, los botones quedan desactivados (estado.ocupado).

// Tu código va aquí

// FIN PASO 7


// PASO 8: escuchar la palabra, como en un karaoke
// speechSynthesis lee en voz alta un SpeechSynthesisUtterance, con la voz del
// idioma del mazo. Mientras suena, la palabra se pinta: --avance sube con el
// tiempo, y si la voz avisa por qué letra va (el evento boundary), salta ahí.

// Tu código va aquí

// FIN PASO 8


// PASO 9: «Cantarla»: el navegador te escucha
// SpeechRecognition convierte lo que dices en texto, con varias alternativas.
// Solo lo traen Chrome, Edge y Safari (Chrome con el prefijo webkit), y necesita
// internet. El plan B: si no está o falla, los botones «La sabía» y «No la sabía»
// pasan al frente. Para comparar lo que oyó con la palabra, Intl.Collator con
// sensitivity: 'base' ignora mayúsculas y tildes: 'Été' y 'ete' son iguales.

// Tu código va aquí

// FIN PASO 9


// PASO 10: el final de la sesión
// Cuando el generador termina, devuelve el resumen. La pantalla del final dice
// cuántas acertaste y cuándo vuelve la próxima tarjeta. Como el generador de
// las tarjetas es un iterador, tiene los métodos de los iteradores (ES2025):
// map, filter y reduce, sin pasar por un array. «Adelantar un día» mueve el
// «hoy» de la aplicación, para ver la repetición espaciada sin esperar.

// Tu código va aquí

// FIN PASO 10


// PASO 11: la lista de palabras, en orden alfabético
// sort() compara los textos por su código Unicode: 'Écouter' quedaría después
// de la z, y 'école' después de 'ecole'. Intl.Collator compara como un
// diccionario del idioma del mazo, y numeric: true pone 'lección 2' antes que 'lección 10'.

// Tu código va aquí

// FIN PASO 11


// PASO 12: importar un mazo desde un archivo CSV
// Un CSV es texto: una tarjeta por línea y los campos separados por comas
// (o por punto y coma, como lo guarda Excel en español). Un campo entre
// comillas puede tener comas adentro, y "" es una comilla. La expresión
// regular encuentra cada campo; se arma con new RegExp para usar el separador.

// Tu código va aquí

// FIN PASO 12
