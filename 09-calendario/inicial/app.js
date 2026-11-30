// ─────────────────────────────────────────────────────────────
// Calendario con eventos: Cartelera
// Proyecto 9 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────


// PASO 1: el estado, las categorías y los elementos
// Las fechas se guardan como texto 'AAAA-MM-DD' (por ejemplo '2026-12-24').
// Así se ordenan y se comparan con < y > sin convertir nada: '2026-12-09' < '2026-12-24'.

// Tu código va aquí

// FIN PASO 1


// PASO 2: las fechas, con Temporal y con Date como plan B
// Temporal.PlainDate es una fecha de calendario, sin hora ni zona horaria:
// justo lo que es un día del calendario. Si el navegador todavía no trae
// Temporal, cada función hace lo mismo con Date, pero en UTC, para que la
// zona horaria no corra el día (con Date, «medianoche en Lima» es otro día en UTC).

// Tu código va aquí

// FIN PASO 2


// PASO 3: Intl, los nombres y el día en que empieza la semana
// Intl.DateTimeFormat escribe fechas en el idioma que le pidas. Con timeZone
// 'UTC' lee la medianoche UTC de comoDate sin correrla de día.
// En qué día empieza la semana también depende del idioma y del país: en Perú
// y en México, el domingo; en España, el lunes. Intl.Locale lo sabe (weekInfo).

// Tu código va aquí

// FIN PASO 3


// PASO 4: IndexedDB, una base de datos dentro del navegador
// localStorage solo guarda texto y bloquea la página mientras lee. IndexedDB
// guarda objetos de verdad (incluso archivos, como las fotos) y trabaja con
// pedidos que avisan cuando terminan. Aquí se envuelven en promesas para
// poder usar await.

// Tu código va aquí

// FIN PASO 4


// PASO 5: los eventos de cada día, con Object.groupBy
// Un evento de varios días aparece en cada uno de sus días. ocurrencias()
// arma una lista con una entrada por día y evento, y Object.groupBy la
// agrupa por día: { '2026-12-27': [...], '2026-12-28': [...] }.
// Dentro de cada día, el primero es la cabeza de cartel.

// Tu código va aquí

// FIN PASO 5


// PASO 6: la grilla del mes, con roving tabindex
// Una grilla de 42 días con Tab en cada uno sería un tormento. Con «roving
// tabindex» solo un día tiene tabindex="0" (el elegido) y los demás -1:
// Tab entra y sale de la grilla de una vez, y adentro se recorre con las
// flechas. role="grid", "row" y "gridcell" le dicen al lector de pantalla qué es.

// Tu código va aquí

// FIN PASO 6


// PASO 7: el cartel de la semana
// Cada día es una columna hecha con un <template>: la cabeza de cartel arriba,
// con su foto (o la inicial enorme si no tiene), y el resto del line-up abajo.
// Las columnas solo se animan cuando cambia la semana, no con cada clic.

// Tu código va aquí

// FIN PASO 7


// PASO 8: el formulario, en un <dialog>
// showModal() abre el diálogo encima de todo, atrapa el foco adentro y lo
// devuelve al cerrar. Con method="dialog", cualquier botón submit lo cierra
// y deja su value en dialogo.returnValue: 'guardar', 'cancelar' o 'eliminar'.
// Escape y el clic afuera (closedby="any") lo cierran con returnValue vacío.

// Tu código va aquí

// FIN PASO 8


// PASO 9: arrastrar y soltar
// Los eventos llevan draggable="true". Todo lo que tiene data-dia (las
// columnas, los días del mes, los de la rueda, la tarjeta de hoy) es un
// destino: dragover con preventDefault() le dice al navegador que ahí se
// puede soltar. Al soltar, el evento se corre los días que hay entre el día
// de origen y el de destino, así un viaje de cuatro días se mueve entero.

// Tu código va aquí

// FIN PASO 9


// PASO 10: las pulseras, hoy, la luna y las preferencias
// Las pulseras son botones con aria-pressed: prendidas o apagadas. Cuentan
// los eventos del mes por categoría con Object.groupBy. La luna se calcula:
// cada 29,53 días se repite una luna nueva, así que basta saber cuándo hubo una.

// Tu código va aquí

// FIN PASO 10


// PASO 11: la rueda del mes
// Cada día va en un ángulo: el día n del mes, en (n - 1) × 360° / días.
// El CSS los ubica con rotate(ángulo) translateY(-radio). Toda la rueda
// comparte --giro, un ángulo registrado con @property: al cambiarlo, la
// transición de CSS hace girar todo hasta dejar el día elegido arriba.

// Tu código va aquí

// FIN PASO 11


// PASO 12: exportar a .ics
// .ics (iCalendar) es el formato que entienden Google Calendar, Outlook y el
// calendario del teléfono. Es texto: una línea por dato, con saltos \r\n.
// Se arma el texto, se mete en un Blob y se descarga con un enlace temporal.
// Se exporta lo que dejan ver las pulseras.

// Tu código va aquí

// FIN PASO 12
