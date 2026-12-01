// ─────────────────────────────────────────────────────────────
// Control de gastos con reactividad propia: Gastos del viaje
// Proyecto 10 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict'; // modo estricto: escribir en un objeto congelado da error en vez de fallar callado


// PASO 1: los datos fijos, los formatos y los elementos
// Las categorías tienen su tope en soles, y la suma de los topes es el
// presupuesto del viaje. Las monedas se convierten a soles con una tasa:
// cuántos soles vale una unidad. Las fechas van como texto 'AAAA-MM-DD'.

// Tu código va aquí

// FIN PASO 1


// PASO 2: un objeto reactivo, con Proxy y Reflect
// Un Proxy envuelve un objeto y deja interceptar lo que se le hace: leer
// (get), escribir (set), borrar (deleteProperty) o listar sus claves
// (ownKeys). Cada trampa hace lo normal con Reflect, que tiene un método
// por cada operación, y además avisa. Los objetos de adentro se envuelven
// recién cuando alguien los lee, y cada objeto tiene un solo Proxy.

// Tu código va aquí

// FIN PASO 2


// PASO 3: los efectos, y redibujar una sola vez con queueMicrotask
// Un efecto es una función que lee el estado y pinta algo. Mientras corre,
// cada lectura queda anotada: qué objeto y qué clave leyó. Cuando una de
// esas claves cambia, el efecto vuelve a correr. No corre al instante:
// queueMicrotask lo deja para cuando termine el código de ahora, así diez
// cambios seguidos dan un solo redibujo.

// Tu código va aquí

// FIN PASO 3


// PASO 4: el estado, un descriptor y localStorage
// Cada gasto guarda su monto en su moneda. Lo que vale en soles depende de
// la tasa del día, así que no se guarda: es un getter que se calcula al
// leerlo. Object.defineProperty lo agrega con enumerable: false, y así no
// aparece en JSON.stringify, ni en Object.keys, ni en structuredClone.

// Tu código va aquí

// FIN PASO 4


// PASO 5: las tasas de cambio, con fetch y una caché
// open.er-api.com da las tasas del día, gratis y sin clave. Se guardan en
// localStorage con la hora: durante 12 horas no se vuelven a pedir. Sin
// internet, quedan las últimas guardadas o, si no hay, las fijas.

// Tu código va aquí

// FIN PASO 5


// PASO 6: el resumen, con Object.groupBy
// Object.groupBy reparte los gastos por categoría. Cada categoría suma sus
// soles y se compara con su tope. El total se escribe en tres partes con
// formatToParts: el símbolo, los enteros y los centavos, cada uno a su tamaño.

// Tu código va aquí

// FIN PASO 6


// PASO 7: el anillo guilloché, en SVG
// El anillo es el gráfico: cada categoría ocupa un arco proporcional a lo
// que gastó dentro del presupuesto. Cada arco no es una línea sino cuatro
// ondas cruzadas, como las de un billete. Una onda es un camino de puntos
// alrededor del círculo cuyo radio sube y baja con un seno.

// Tu código va aquí

// FIN PASO 7


// PASO 8: los sellos, ordenados sin mutar
// Cada gasto es un sello con su foto, hecho con un <template>. El orden sale
// de toSorted, que ordena una copia: sort() cambiaría el array del estado y
// dispararía todos los efectos que lo leen.

// Tu código va aquí

// FIN PASO 8


// PASO 9: filtros que se combinan, con currificación
// Cada filtro es una función que recibe su configuración y devuelve OTRA
// función, que recibe un gasto y dice si pasa: porMonedas(['EUR']) es «pasa
// si es en euros». todos(...) las compone en una sola, que pasa si pasan
// todas. Agregar un filtro nuevo es escribir una función más.

// Tu código va aquí

// FIN PASO 9


// PASO 10: deshacer, con structuredClone y Object.freeze
// Antes de cada cambio, recordar() guarda una copia profunda de los gastos:
// structuredClone copia el objeto de verdad (un Proxy no se puede copiar).
// En desarrollo, la copia se congela con Object.freeze: si algún código
// intenta cambiarla por error, el modo estricto lo avisa con un TypeError.

// Tu código va aquí

// FIN PASO 10


// PASO 11: agregar, editar y borrar, en un <dialog>
// El formulario es el mismo para agregar y para editar. Al editar,
// Object.assign cambia varias propiedades del gasto: son varios avisos,
// pero los efectos corren una sola vez, gracias a queueMicrotask.
// La fecha se escribe como día/mes/año. La foto es opcional: si no eliges
// una, el gasto lleva la de su categoría.

// Tu código va aquí

// FIN PASO 11


// PASO 12: la vista Metro
// Los mismos datos, en un plano de metro: cada categoría es una línea, cada
// gasto una estación en el día en que fue y cada tramo del viaje una zona
// con la foto de su ciudad. El plano se arma con SVG desde los datos. Los
// filtros no se copian: el mismo elemento se muda al panel de la derecha.

// Tu código va aquí

// FIN PASO 12


// PASO 13: exportar e importar CSV
// CSV es texto: una fila por línea y las celdas separadas por comas. Si una
// celda tiene una coma, un salto o comillas, va entre comillas, y sus
// comillas se escriben dobles. Leerlo es recorrer el texto letra por letra
// recordando si se está dentro de unas comillas.

// Tu código va aquí

// FIN PASO 13
