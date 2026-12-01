// ─────────────────────────────────────────────────────────────
// Reserva de asientos: Boletos
// Proyecto 13 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: la sala, los formatos y los elementos
// La platea tiene 10 filas (A a J) de 16 butacas, con un pasillo al medio.
// Cada butaca se llama por su fila y su número: 'F7'. El precio va por zonas.

// Tu código va aquí

// FIN PASO 1


// PASO 2: el plano, en SVG
// Las filas se curvan un poco, como en un teatro: cada butaca baja más cuanto
// más lejos está del centro. Cada butaca es un <g> con su círculo; para el
// teclado y los lectores de pantalla es una casilla (role="checkbox").

// Tu código va aquí

// FIN PASO 2


// PASO 3: el estado de cada butaca
// Una butaca puede estar vendida, ser tuya (la elegiste en esta pestaña), estar
// en otra pestaña o estar libre. pintarPlano() se lo pone a cada <g> en
// data-estado, y el CSS hace el resto.

// Tu código va aquí

// FIN PASO 3


// PASO 4: elegir, con el mouse o con el teclado
// Un clic (o Enter, o la barra) elige o suelta una butaca. Con el teclado, las
// flechas se mueven por el plano: solo la butaca con el foco tiene tabindex 0
// («roving tabindex»), así el Tab entra al plano una vez y no 160.

// Tu código va aquí

// FIN PASO 4


// PASO 5: los boletos
// Cada butaca elegida se imprime como un boleto, con la plantilla <template>.
// Los boletos que ya están no se vuelven a crear (si no, la animación de
// imprimir se repetiría con cada cambio): se guardan en un Map por butaca.

// Tu código va aquí

// FIN PASO 5


// PASO 6: apartar una butaca con Web Locks
// navigator.locks.request(nombre, callback) le da el candado a una sola pestaña
// a la vez. Con ifAvailable: true no espera en la fila: si otra pestaña ya lo
// tiene, el callback recibe null. El candado dura mientras dure la promesa que
// devuelve el callback, así que lo guardamos abierto hasta que se suelte la butaca.
// Y si cierras la pestaña, el navegador suelta sus candados solo.

// Tu código va aquí

// FIN PASO 6


// PASO 7: qué butacas eligieron las otras pestañas
// navigator.locks.query() cuenta qué candados hay tomados en todo el sitio, en
// todas sus pestañas. Los de butacas que no son tuyas son de otras pestañas.

// Tu código va aquí

// FIN PASO 7


// PASO 8: avisarles a las otras pestañas, con BroadcastChannel
// Un BroadcastChannel une a todas las pestañas del sitio que abren un canal con
// el mismo nombre: lo que una manda con postMessage les llega a las demás (no a
// ella misma). Cada vez que esta pestaña cambia algo, avisa, y las otras se
// refrescan. Al cerrarse, avisa que se va: sus candados se sueltan un instante después.

// Tu código va aquí

// FIN PASO 8


// PASO 9: cinco minutos para decidir
// Una butaca elegida no puede quedar apartada para siempre: a los 5 minutos se
// suelta sola. Cada segundo se actualiza la cuenta regresiva de cada boleto.

// Tu código va aquí

// FIN PASO 9


// PASO 10: reservar, con un candado para escribir
// Las butacas vendidas se guardan en localStorage, que comparten todas las
// pestañas. Leer, sumar las tuyas y guardar tiene que pasar de a una pestaña por
// vez: si dos lo hicieran al mismo tiempo, una pisaría lo que guardó la otra.
// Por eso va dentro de otro candado, 'teatro:venta', que espera su turno.

// Tu código va aquí

// FIN PASO 10


// PASO 11: probar la carrera
// «Abrir otra pestaña» abre la misma página al lado, para probar que solo una
// se lleva cada butaca. «Vaciar la sala» devuelve las vendidas al principio.
// Y un respaldo: algunos navegadores no comparten el BroadcastChannel cuando la
// página se abre como archivo (file://); el evento storage, que avisa cuando
// otra pestaña cambia localStorage, cubre ese caso.

// Tu código va aquí

// FIN PASO 11
