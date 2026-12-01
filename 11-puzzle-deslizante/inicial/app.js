// ─────────────────────────────────────────────────────────────
// Puzzle deslizante con tu foto: Cromos deslizantes
// Proyecto 11 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: la colección, los formatos y los elementos
// Cada foto es un cromo con su color de borde, como los equipos en los cromos
// de béisbol. El cromo «Tu foto» se agrega en el paso 9, cuando subes una.

// Tu código va aquí

// FIN PASO 1


// PASO 2: el tablero es una matriz
// Una matriz es un array de filas, y cada fila es un array. tablero[fila][col]
// es el número de la pieza que está ahí, y el 0 es el hueco. Armado, un 4 × 4 es
//   [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 0]]
// La pieza que va en (fila, col) es la número fila * n + col + 1.

// Tu código va aquí

// FIN PASO 2


// PASO 3: un desorden que siempre tiene solución
// La mitad de los desórdenes posibles no se pueden armar: deslizar piezas nunca
// cambia la «paridad» del tablero. Se mide con las inversiones, los pares de
// piezas que están en el orden equivocado. Si un desorden sale imposible,
// basta con cambiar dos piezas de lugar para que tenga solución.

// Tu código va aquí

// FIN PASO 3


// PASO 4: el estado y las piezas en pantalla
// Toda la partida vive en un objeto, estado, y pintar() lo pasa a la pantalla.
// Las piezas se crean una vez por partida y después solo cambian de lugar:
// pintar() les pone --fila y --col, y el CSS las mueve (y las anima) con transform.

// Tu código va aquí

// FIN PASO 4


// PASO 5: mover con un toque
// Se puede tocar cualquier pieza que esté en la fila o en la columna del hueco:
// se desliza ella y también las que tiene entre ella y el hueco. Cada pieza que
// se mueve cuenta como un movimiento.

// Tu código va aquí

// FIN PASO 5


// PASO 6: el teclado
// La flecha dice hacia dónde va la pieza: con ←, la que está a la derecha del
// hueco se desliza a la izquierda. Cada flecha es cuánto hay que sumarle a la
// fila y a la columna del hueco para llegar a la pieza que se mueve.

// Tu código va aquí

// FIN PASO 6


// PASO 7: arrastrar, con Pointer Events
// Los Pointer Events son los mismos para el mouse, el dedo y el lápiz. Al apretar
// una pieza que puede moverse, se arrastra con las que tiene hasta el hueco, solo
// hacia el hueco y nunca más de una casilla. setPointerCapture hace que la pieza
// siga recibiendo los eventos aunque el puntero se salga de ella. Al soltar, si
// pasó un tercio de la casilla, la jugada cuenta; si casi no se movió, fue un toque.

// Tu código va aquí

// FIN PASO 7


// PASO 8: los movimientos y el tiempo
// El reloj arranca con el primer movimiento. No suma de a un segundo con
// setInterval: los intervalos se atrasan, y en una pestaña escondida casi no
// corren. Guarda cuándo empezó y, en cada tic, resta con Date.now().

// Tu código va aquí

// FIN PASO 8


// PASO 9: tu foto, con Canvas
// La foto que elijas (o sueltes, o pegues) se recorta al cuadrado, por el centro,
// y se achica a 800 × 800 en un <canvas>. Así todas las fotos se cortan igual en
// piezas, y la tuya pesa poco para guardarla en localStorage como texto (una data URL).

// Tu código va aquí

// FIN PASO 9


// PASO 10: la colección, el tamaño y la partida guardada
// El mazo de la izquierda se arma con la plantilla <template>. La partida se
// guarda en localStorage con cada jugada, y al volver se revisa antes de usarla:
// un tablero roto haría una partida imposible.

// Tu código va aquí

// FIN PASO 10


// PASO 11: completar el cromo
// Al armarlo, el reloj se detiene, la partida se compara con tu récord de esa
// foto en ese tamaño, y el cromo se da vuelta. El récord es el menor tiempo y,
// si empatan, el de menos movimientos. «Ver el cromo entero» deja espiar la foto
// mientras lo mantienes apretado (o la barra espaciadora).

// Tu código va aquí

// FIN PASO 11
