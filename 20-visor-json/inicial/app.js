// ─────────────────────────────────────────────────────────────
// Visor de JSON gigante: Explorador
// Proyecto 20 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: los archivos de ejemplo y los formatos
// Los ejemplos no vienen en un archivo: se fabrican aquí. crearEjemplo(10000)
// arma 10.000 registros de fotos (cada uno con 10 nodos: 100.004 en total) y
// los convierte en texto con JSON.stringify, con sangría, como un archivo
// de verdad. romper() le quita una coma, para tener un archivo con un error.

// Tu código va aquí

// FIN PASO 1


// PASO 2: leer el archivo en un Web Worker
// JSON.parse de un archivo grande tarda, y mientras tanto la página no
// responde. El Worker lo lee en otro hilo. Su código es la función lector():
// se convierte en texto, junto con las funciones que el paso 3 agregue a
// PARTES_DEL_LECTOR, y con eso se crea el Worker. leer(texto) envía el texto
// y devuelve una promesa que se cumple cuando el Worker contesta.

// Tu código va aquí

// FIN PASO 2


// PASO 3: la línea exacta del error
// El mensaje de JSON.parse cambia en cada navegador, y algunos no dicen
// dónde está el error. buscarError() recorre el texto carácter por carácter,
// con las reglas de JSON, y se detiene en el primero que no cumple: así
// sabe la posición, y con ella la línea, la columna y qué esperaba ahí.
// Corre dentro del Worker: por eso se agrega a PARTES_DEL_LECTOR.

// Tu código va aquí

// FIN PASO 3


// PASO 4: recorrer el árbol con un generador
// nodos() es una función generadora (function*): entrega los nodos de a uno
// con yield, y se pausa hasta que le pidan el siguiente. Para los hijos de
// un objeto o una lista, yield* entrega todo lo que entrega otra llamada a
// nodos(). Cada nodo trae su camino (como $.fotos[3].lugar) y la lista de
// caminos de sus padres. Con un for...of se cuentan los nodos, los niveles
// y los tipos, sin armar ninguna lista enorme.

// Tu código va aquí

// FIN PASO 4


// PASO 5: las filas del árbol, con otro generador
// filas() entrega las filas que se ven: un objeto o una lista abiertos dan una
// fila que abre, las de sus hijos y una que cierra; uno cerrado, una sola
// fila con un resumen. Las ramas abiertas se guardan en el Set
// estado.abiertos, por su camino. Cada fila se dibuja con su número, su
// sangría y sus colores; la flecha abre o cierra la rama.

// Tu código va aquí

// FIN PASO 5


// PASO 6: dibujar solo lo que se ve
// Con 10.000 fotos, el árbol tiene 10.004 filas, y crearlas todas en el DOM
// es lento. La lista virtual dibuja solo las que caben en la pantalla, más
// unas pocas de margen. Un div vacío (#relleno) tiene el alto de todas las
// filas, para que la barra de desplazamiento sea la de verdad, y las filas
// dibujadas se mueven con translateY hasta donde está mirando la persona.

// Tu código va aquí

// FIN PASO 6


// PASO 7: el nodo elegido
// Al tocar una fila, el panel de la derecha muestra el nodo: su camino (listo
// para copiar y usar en JavaScript), su tipo y sus campos. Si tiene un campo
// con una imagen (un texto que termina en .jpg, .png o .webp), la muestra.
// Los botones copian con navigator.clipboard.

// Tu código va aquí

// FIN PASO 7


// PASO 8: buscar sin congelar la página
// Buscar en 100.000 nodos de una vez traba la página. Con el generador del
// paso 4 se puede hacer de a poco: se piden nodos durante unos 8 ms, se
// muestran los resultados que van saliendo y se le da paso al navegador con
// await, para que dibuje y atienda las teclas. Si la persona escribe otra
// cosa, la búsqueda vieja se abandona en su siguiente pausa.

// Tu código va aquí

// FIN PASO 8


// PASO 9: abrir tus propios archivos
// Un <input type="file"> o soltar un archivo en el árbol: file.text()
// devuelve su contenido, y el Worker lo lee como a los de ejemplo.

// Tu código va aquí

// FIN PASO 9


// PASO 10: medir cuánto tarda cada parte
// performance.mark() pone una marca de tiempo (y la devuelve), y
// performance.measure() mide desde el momento de esa marca hasta ahora.
// Cada medida usa su propia marca: si se abren dos archivos seguidos, una
// medida no se confunde con la marca de la otra. Las líneas de los pasos anteriores que
// terminan en «// PASO 10» marcan y miden: leer, contar, armar las filas y
// dibujarlas. Un PerformanceObserver recibe cada medida y el panel de la
// izquierda las muestra, junto con cuántas filas hay dibujadas.

// Tu código va aquí

// FIN PASO 10
