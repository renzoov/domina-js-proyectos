// ─────────────────────────────────────────────────────────────
// Dividir la cuenta: La boleta
// Proyecto 12 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: los datos de ejemplo, los formatos y los elementos
// La plata se guarda en céntimos, en números enteros: 18 soles con 60 son 1860.
// Una persona se guarda por su posición en la lista de personas (0 es Ana).
// Cada gasto del ejemplo es un array corto:
//   [concepto, céntimos, quién pagó, categoría, foto]

// Tu código va aquí

// FIN PASO 1


// PASO 2: la plata, en céntimos
// 0.1 + 0.2 da 0.30000000000000004: con decimales, las sumas se desvían. En
// céntimos enteros, las cuentas son exactas. aCentimos lee lo que escribiste sin
// pasar por un número con decimales, y repartir divide sin perder ni un céntimo.

// Tu código va aquí

// FIN PASO 2


// PASO 3: los saldos, con reduce
// El saldo de cada uno es lo que pagó menos lo que le toca. Si es positivo, le
// deben; si es negativo, debe. Como todo va en céntimos enteros, los saldos de
// todos suman exactamente cero.

// Tu código va aquí

// FIN PASO 3


// PASO 4: la cuenta y la boleta
// La cuenta vive en un objeto: el nombre, las personas, los gastos y las
// transferencias ya pagadas. expandir() la arma desde la forma corta (la del
// ejemplo, y en el paso 10 la del enlace). actualizar() vuelve a pintar todo.

// Tu código va aquí

// FIN PASO 4


// PASO 5: las fotos de los gastos
// Cada gasto se muestra con su foto: la suya, si es del ejemplo, o la de su
// categoría. El más reciente va primero, y más grande (eso lo hace el CSS).

// Tu código va aquí

// FIN PASO 5


// PASO 6: las personas
// Se puede agregar a alguien (sin repetir nombres) y quitar a quien no pagó
// ningún gasto: sale de los repartos. Como los gastos guardan a las personas por
// su posición, al quitar una hay que correr un lugar a las que estaban después.

// Tu código va aquí

// FIN PASO 6


// PASO 7: el formulario del gasto
// El mismo formulario agrega un gasto nuevo o edita uno. Las personas del
// <select> y de los chips cambian con la cuenta, así que se vuelven a pintar,
// pero sin perder lo que estabas marcando.

// Tu código va aquí

// FIN PASO 7


// PASO 8: la menor cantidad de transferencias
// Con los saldos, el que más debe le paga al que más le deben: tanto como pueda,
// y el que queda en cero sale de la lista. Así, con n personas nunca hacen falta
// más de n − 1 transferencias. Cada cupón se puede marcar como pagado.

// Tu código va aquí

// FIN PASO 8


// PASO 9: guardar, en la forma corta
// En localStorage se guarda la forma corta: los gastos como arrays, sin ids, y
// sin la lista de «entre» cuando es entre todos. Lo que se lee de afuera (de
// localStorage, o de un enlace en el paso 10) puede venir roto o armado a mano,
// así que se revisa entero antes de usarlo: si algo no cuadra, no se usa.

// Tu código va aquí

// FIN PASO 9


// PASO 10: toda la cuenta en un enlace
// La forma corta, en JSON, se comprime con CompressionStream (deflate) y los
// bytes se pasan a base64url: letras, números, - y _, que van tal cual en una URL.
// El resultado va después del # del enlace: lo que va ahí nunca se manda al
// servidor, así que la cuenta solo la ven quienes tienen el enlace.

// Tu código va aquí

// FIN PASO 10


// PASO 11: abrir un enlace y empezar otra cuenta
// Al abrir la página con #c=… se descomprime, se revisa y, si sirve, reemplaza a
// la cuenta guardada. Después se limpia la dirección: la cuenta ya quedó guardada,
// y si la editas, el enlace viejo dejaría de ser cierto.

// Tu código va aquí

// FIN PASO 11
