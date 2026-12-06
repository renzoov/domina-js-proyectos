// Al toque: pasa archivos de un equipo a otro, directo, con WebRTC.
// Nada pasa por un servidor. Los dos navegadores se presentan (con un código, entre pestañas, o con
// una invitación que copias y pegas, entre dos equipos) y después se hablan por un RTCDataChannel.

const $ = (selector) => document.querySelector(selector);
const filas = $('#filas');
const plantilla = $('#tpl-fila');

const TROZO = 16 * 1024; // lo que lleva cada mensaje del canal: 16 KB anda bien en todos los navegadores
const CABECERA = 8; // bytes al principio de cada trozo: el número del vuelo (4) y el número del trozo (4)
const EJEMPLOS = ['machu-picchu.jpg', 'huacachina.jpg', 'boletos-tren.pdf', 'plaza-cusco.webm'];

/** La hora h:m de ayer, para el historial de ejemplo */
function ayerA(h, m) {
  const dia = new Date();
  dia.setDate(dia.getDate() - 1);
  dia.setHours(h, m, 0, 0);
  return dia.getTime();
}

const estado = {
  // sessionStorage es de cada pestaña: así dos pestañas pueden llamarse distinto
  equipo: sessionStorage.getItem('altoque:equipo') ?? (matchMedia('(pointer: coarse)').matches ? 'Teléfono de Ana' : 'Laptop de Ana'),
  otro: null, // el nombre del otro equipo, cuando se conecta (PASO 3)
  vuelos: [], // los archivos de esta visita: los que salen (ida: true) y los que llegan
  historial: [ // lo que aterrizó antes. Son de ejemplo: en el PASO 9 lo cambias por lo que guardaste
    { nombre: 'ceviche.jpg', tipo: 'image/jpeg', peso: 2_900_000, hora: ayerA(18, 40), sale: 'Teléfono de Ana', llega: 'PC de la sala', estado: 'llego', miniatura: 'fotos/ceviche.jpg' },
    { nombre: 'lomo-saltado.jpg', tipo: 'image/jpeg', peso: 3_100_000, hora: ayerA(18, 41), sale: 'Teléfono de Ana', llega: 'PC de la sala', estado: 'llego', miniatura: 'fotos/lomo-saltado.jpg' },
  ],
  siguiente: 1, // el número del próximo vuelo que sale
  conexion: null, // la RTCPeerConnection (PASO 3)
  canal: null, // el RTCDataChannel, cuando se abre (PASO 3)
  llegadas: new Map(), // número de vuelo → el vuelo que está llegando (PASO 7)
  aterrizando: null, // el último vuelo que empezó a llegar, para el panel (PASO 7)
};

let relojAviso;
/** Un aviso corto debajo de los botones, que se borra solo */
function avisar(texto) {
  $('#aviso').textContent = texto;
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => ($('#aviso').textContent = ''), 8_000);
}

/** «pdf», «jpg»… para la miniatura de lo que no es una foto */
const extension = (nombre) => (nombre.includes('.') ? nombre.split('.').pop().slice(0, 4) : '?');

// PASO 1: pintar el horario
// Cada archivo es un vuelo: una fila con su hora, su miniatura, de dónde sale, adónde llega, su peso y
// su estado. Lo de esta visita va arriba; lo de antes, abajo, agrupado por día.

// Tu código va aquí

// FIN PASO 1


// PASO 2: programar los archivos que salen
// Llegan del selector de archivos, de soltarlos sobre el horario o de los ejemplos (con fetch).
// Quedan «Programados» hasta que haya conexión.

// Tu código va aquí

// FIN PASO 2


// PASO 3: la conexión directa (RTCPeerConnection y RTCDataChannel)
// Una pestaña crea la «oferta»: una descripción de cómo encontrarla. La otra la acepta y devuelve
// una «respuesta». Cuando cada una tiene la descripción de la otra, se abre el canal entre las dos.

// Tu código va aquí

// FIN PASO 3


// PASO 4: presentarse con un código (entre pestañas del mismo navegador)
// Las dos pestañas se pasan la oferta y la respuesta por un BroadcastChannel. El código de 6 cifras
// dice cuál de todas las pestañas abiertas es la que buscas.

// Tu código va aquí

// FIN PASO 4


// PASO 5: una invitación para copiar y pegar (entre dos equipos)
// Entre tu teléfono y tu laptop no hay un BroadcastChannel que los una. La oferta viaja como texto, por
// donde quieras: comprimida con CompressionStream y en base64url, para que sea más corta.

// Tu código va aquí

// FIN PASO 5


// PASO 6: trocear el archivo y mandarlo
// Primero un aviso con los datos del archivo; después los trozos de 16 KB, cada uno con una cabecera
// binaria (DataView) que dice de qué vuelo es y qué número de trozo lleva.

// Tu código va aquí

// FIN PASO 6


// PASO 7: recibir los trozos y armar el archivo
// Del otro lado, cada trozo se guarda en su lugar según su cabecera. Cuando están todos, se arman en
// un Blob, y se le avisa al que lo mandó. Lo que llega puede venir mal hecho: todo se revisa.

// Tu código va aquí

// FIN PASO 7


// PASO 8: la huella SHA-256 (¿llegó igual que salió?)
// El que manda calcula la huella del archivo y la manda en el aviso de salida. El que recibe calcula
// la del archivo armado: si un solo byte cambió, las huellas no se parecen en nada.

// Tu código va aquí

// FIN PASO 8


// PASO 9: ver lo que aterrizó, guardarlo y recordarlo
// La foto o el video se ven en el panel con una URL de Blob; «Guardar» lo descarga con su nombre.
// El historial guarda en localStorage solo los datos (y una miniatura chiquita), nunca el archivo.

// Tu código va aquí

// FIN PASO 9


// PASO 10: cuando se corta la conexión
// Si el otro cierra su pestaña o se va de la red, lo que estaba saliendo vuelve a «Programado» (sale
// otra vez al reconectarse) y lo que estaba llegando queda «Perdido».

// Tu código va aquí

// FIN PASO 10
