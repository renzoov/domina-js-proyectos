// ─────────────────────────────────────────────────────────────
// Bitácora de paseos con GPS: Contra tu fantasma
// Proyecto 16 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: los datos, las pantallas y los formatos
// Un paseo es una lista de puntos: latitud, longitud, el momento (t, en ms
// desde que empezó) y la precisión del GPS en metros. Para los paseos de
// ejemplo guardamos solo las «paradas» por donde pasan y el ritmo de cada km;
// el paso 6 arma los puntos. La app tiene tres pantallas: en el teléfono se
// ve una a la vez, con las pestañas de abajo.

// Tu código va aquí

// FIN PASO 1


// PASO 2: el tiempo, con Temporal
// Un instante (el momento en que empezaste) es un Temporal.Instant; para
// mostrarlo, se pasa a tu zona horaria. Una duración (48 minutos y 12
// segundos) es un Temporal.Duration, que sabe repartir los milisegundos en
// horas, minutos y segundos. Si el navegador no trae Temporal, Date hace lo mismo.

// Tu código va aquí

// FIN PASO 2


// PASO 3: la distancia entre dos puntos, con la fórmula de Haversine
// La Tierra es (casi) una esfera: entre dos puntos no se mide en línea
// recta, sino por el arco de un círculo máximo. La fórmula de Haversine da
// ese arco a partir de las latitudes y longitudes, en radianes.

// Tu código va aquí

// FIN PASO 3


// PASO 4: el recorrido en SVG, sin mapas
// Para dibujar, cada punto (latitud, longitud) se convierte en (x, y). Un
// grado de longitud mide menos a medida que te alejas del ecuador, así que la
// longitud se multiplica por el coseno de la latitud. Después todo se escala
// para que entre en el SVG. Un ResizeObserver vuelve a dibujar cuando el SVG
// cambia de tamaño: al girar el teléfono, o al cambiar de pestaña.

// Tu código va aquí

// FIN PASO 4


// PASO 5: grabar con watchPosition
// navigator.geolocation.watchPosition(recibir, error, opciones) le pide al
// GPS una posición cada vez que te mueves, hasta que llames a clearWatch.
// Cada posición trae su precisión: los puntos con mucho error, o que casi no
// se movieron del anterior, se ignoran. El tiempo descuenta las pausas.

// Tu código va aquí

// FIN PASO 5


// PASO 6: un paseo de ejemplo, para probar sin salir a caminar
// trazar() arma un recorrido con un punto cada 10 m entre las paradas, y a
// cada punto le pone su tiempo según el ritmo del km en que cae. simular() lo
// reproduce: con un reloj que corre 30 veces más rápido, le pasa a recibir()
// cada punto cuando llega su hora, como si viniera del GPS.

// Tu código va aquí

// FIN PASO 6


// PASO 7: la pantalla siempre encendida
// En el navegador, el GPS solo trabaja mientras la página está a la vista: si
// la pantalla se apaga, el paseo deja de grabarse. Por eso, mientras grabas,
// la app pide un candado de Wake Lock. Al cambiar de pestaña el candado se
// suelta solo; al volver, se pide otra vez.

// Tu código va aquí

// FIN PASO 7


// PASO 8: guardar los paseos en IndexedDB
// Cada paseo, con todos sus puntos, se guarda en el almacén «paseos». La
// primera vez se siembran los ejemplos. Y como el navegador puede borrar los
// datos de un sitio si se queda sin espacio, navigator.storage.persist() le
// pide que no lo haga. La lista de Paseos muestra cada uno con su foto o, si
// no tiene, con su recorrido en miniatura.

// Tu código va aquí

// FIN PASO 8


// PASO 9: el fantasma
// El fantasma es un paseo guardado. Para saber si vas adelante, la pregunta
// es: ¿cuánto tardó el fantasma en llegar a la distancia que llevas tú? Se
// busca entre qué dos puntos suyos cae esa distancia y se interpola el
// tiempo. Si tardó más que tú, vas adelante. Y para dibujarlo, se busca dónde
// estaba el fantasma en el mismo minuto del paseo.

// Tu código va aquí

// FIN PASO 9


// PASO 10: el resultado, kilómetro por kilómetro
// parciales() calcula cuánto tardó un paseo en cada km, con tiempoEn() del
// paso anterior: el km 2 es el tiempo hasta los 2000 m menos el tiempo hasta
// los 1000 m. Al terminar, la tabla pone tus km al lado de los del fantasma,
// y el más rápido de cada fila se pinta de amarillo.

// Tu código va aquí

// FIN PASO 10


// PASO 11: exportar a GPX, con un template tag
// GPX es el formato de recorridos que entienden casi todas las apps: un XML
// con un <trkpt> por punto. Al armar XML con texto, lo que viene de afuera
// (el nombre del paseo) hay que escaparlo: un & o un < lo romperían. La
// etiqueta xml`` escapa cada valor que va en ${}, salvo lo que ya es xml``.

// Tu código va aquí

// FIN PASO 11


// PASO 12: que funcione sin conexión y se instale
// sw.js (ya viene hecho) es un Service Worker: guarda los archivos de la app
// en una caché y los entrega aunque no haya internet. Aquí se registra. Solo
// funciona servido por http (con Live Server, por ejemplo), no con file://.
// Con el manifest, el navegador ofrece instalar la app; en Chrome y Edge,
// beforeinstallprompt deja mostrar un botón propio para eso.

// Tu código va aquí

// FIN PASO 12
