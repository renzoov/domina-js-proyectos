// Tambo: un chat en tiempo real.
// Parte A (pasos 1 a 7): entre las pestañas de un mismo navegador, sin servidor.
// Parte B (pasos 8 a 12): el mismo chat con un servidor hecho con Node, sin librerías (servidor.js).
// guion.js ya viene hecho: PERSONAS, SALAS, historialInicial(), correrGuion()…

const $ = (selector) => document.querySelector(selector);
const lista = $('#mensajes');
const formulario = $('#formulario');
const entrada = $('#entrada');
const plantillaMensaje = $('#tpl-mensaje');
const plantillaPersona = $('#tpl-persona');

const estado = {
  yo: sessionStorage.getItem('tambo:yo') ?? 'ana', // sessionStorage es de cada pestaña: cada una puede ser otra persona
  sala: SALA_INICIAL,
  mensajes: historialInicial(),
  leidos: {}, // sala → hora del último mensaje que viste en ella
  pestanas: new Map(), // 'pestaña/persona' → hora de su último latido (PASO 4)
  escribiendo: new Map(), // persona → { sala, hasta } (PASO 5)
  conexion: 'local', // 'local', 'pestanas', 'servidor' o 'reconectando'
  lider: false, // ¿esta pestaña es la líder? (PASO 6)
};

/** Marca como leído todo menos los últimos SIN_LEER[sala] mensajes de cada sala, como en una primera visita */
function marcarLeidos() {
  for (const sala of SALAS) {
    const deLaSala = estado.mensajes.filter((m) => m.sala === sala);
    estado.leidos[sala] = deLaSala.at(-SIN_LEER[sala] - 1)?.hora ?? 0;
  }
}
marcarLeidos();

// Mientras no haya otro, el «transporte» se habla a sí mismo: lo que envías se procesa aquí mismo.
// En el PASO 3 lo cambias por uno entre pestañas, y en el PASO 12, por uno que habla con el servidor.
let transporte = { enviar: (dato) => procesar(dato) };

// PASO 1: pintar la sala y el marcador
// Cada mensaje sale de la plantilla <template id="tpl-mensaje">. Su texto va con textContent, nunca
// con innerHTML: lo escribió otra persona, y si trae <img onerror=…>, se ve como texto y no se ejecuta.
// El marcador muestra, en cada sala, cuántos mensajes tienes sin leer.
const hora = new Intl.DateTimeFormat('es', { hour: '2-digit', minute: '2-digit' });

function avatar(nodo, persona) {
  const { nombre, color, foto } = PERSONAS[persona];
  nodo.style.background = color;
  if (foto) {
    const img = new Image();
    img.src = foto;
    img.alt = '';
    nodo.replaceChildren(img);
  } else {
    nodo.textContent = nombre[0];
  }
}

function crearMensaje(m) {
  const nodo = plantillaMensaje.content.firstElementChild.cloneNode(true);
  avatar(nodo.querySelector('.av'), m.persona);
  nodo.querySelector('.q').textContent = PERSONAS[m.persona].nombre;
  const t = nodo.querySelector('.t');
  t.textContent = hora.format(m.hora);
  t.dateTime = new Date(m.hora).toISOString();
  nodo.querySelector('.x').textContent = m.texto;
  if (m.foto) {
    const img = new Image();
    img.className = 'ft';
    img.src = `fotos/${m.foto}.jpg`;
    img.alt = m.texto;
    nodo.querySelector('.cuerpo').append(img);
  }
  nodo.classList.toggle('mio', m.persona === estado.yo);
  return nodo;
}

const mensajesDe = (sala) => estado.mensajes.filter((m) => m.sala === sala);

function sinLeer(sala) {
  return mensajesDe(sala).filter((m) => m.hora > estado.leidos[sala] && m.persona !== estado.yo).length;
}

/** La línea chica de una sala en el marcador */
function resumen(sala) {
  const escriben = quienesEscriben(sala); // PASO 5
  if (escriben.length) return `${conjuncion.format(escriben)} ${escriben.length === 1 ? 'escribe' : 'escriben'}…`; // PASO 5
  const ultimo = mensajesDe(sala).at(-1);
  if (!ultimo) return '';
  const quien = PERSONAS[ultimo.persona].nombre;
  if (ultimo.foto) return `${quien} mandó una foto`;
  if (Date.now() - ultimo.hora > 15 * 60_000) return `${quien} · ${haceCuanto(ultimo.hora)}`; // PASO 7
  return `${quien}: ${ultimo.texto}`;
}

function pintarMarcador() {
  for (const boton of document.querySelectorAll('.f')) {
    const sala = boton.dataset.sala;
    const aqui = sala === estado.sala;
    const n = aqui ? 0 : sinLeer(sala);
    const foco = boton.querySelector('.pt');
    const numero = String(Math.min(n, 99)).padStart(2, '0');
    // El número que sube da un saltito, como en el estadio
    if (Number(numero) > Number(foco.textContent)) {
      foco.classList.add('sube');
      foco.addEventListener('animationend', () => foco.classList.remove('sube'), { once: true });
    }
    foco.textContent = numero;
    foco.classList.toggle('cero', n === 0);
    boton.setAttribute('aria-current', aqui);
    const chico = boton.querySelector('small');
    if (aqui) {
      const vivo = document.createElement('span');
      vivo.className = 'vivo';
      vivo.textContent = 'En vivo';
      chico.replaceChildren(vivo);
      chico.append(` · ${conectados().size} conectados`); // PASO 4
    } else {
      chico.textContent = resumen(sala);
    }
    boton.ariaLabel = `#${sala}: ${n ? `${n} sin leer` : 'nada nuevo'}. ${chico.textContent}`;
  }
}

function pintarGuia() {
  const deLaSala = mensajesDe(estado.sala);
  const guia = $('#guia');
  if (!deLaSala.length) return guia.replaceChildren();
  const negrita = (hora) => Object.assign(document.createElement('b'), { textContent: hora });
  const primera = deLaSala[0].hora;
  const dia = new Date(primera).toDateString() === new Date().toDateString() ? 'hoy' : new Date(primera).toLocaleDateString('es', { weekday: 'long' });
  guia.replaceChildren(negrita(hora.format(primera)), ' — ', negrita(hora.format(deLaSala.at(-1).hora)), ` · ${dia}`);
}

function pintarFotos() {
  const fotos = mensajesDe(estado.sala).filter((m) => m.foto).slice(-4);
  $('#fotos').replaceChildren(...fotos.map((m) => Object.assign(new Image(), { src: `fotos/${m.foto}.jpg`, alt: m.texto })));
}

function pintarSala() {
  const titulo = `#${estado.sala}`;
  $('#titulo-sala').textContent = titulo;
  $('#etiqueta').textContent = `Escribe en ${titulo}`;
  entrada.placeholder = `Escribe en ${titulo}`;
  lista.replaceChildren(...mensajesDe(estado.sala).map(crearMensaje));
  lista.scrollTop = lista.scrollHeight;
  pintarGuia();
  pintarFotos();
}

function pintar() {
  pintarMarcador();
  pintarSala();
  pintarConectados(); // PASO 4
  pintarEscribiendo(); // PASO 5
  pintarCinta(); // PASO 7
}
// FIN PASO 1

// PASO 2: enviar, recibir y cambiar de sala
// enviar() arma el mensaje y se lo da al transporte; procesar() decide qué hacer con lo que llega.
// Cada mensaje lleva un id: más adelante, el tuyo te va a llegar de vuelta desde el servidor, y
// con el id se sabe que ya lo tienes.
function enviar(texto) {
  const mensaje = { tipo: 'mensaje', id: crypto.randomUUID(), sala: estado.sala, persona: estado.yo, texto, foto: null, hora: Date.now() };
  return transporte.enviar(mensaje);
}

function procesar(dato) {
  if (dato.tipo === 'mensaje') recibir(dato);
  if (dato.tipo === 'latido' || dato.tipo === 'adios') verPresencia(dato); // PASO 4
  if (dato.tipo === 'escribiendo') verEscribiendo(dato); // PASO 5
}

function recibir({ tipo, ...m }) {
  if (estado.mensajes.some((x) => x.id === m.id)) return;
  estado.mensajes.push(m);
  estado.escribiendo.delete(m.persona); // PASO 5
  if (m.sala === estado.sala) {
    // Si estabas leyendo más arriba, no te mueve; si estabas al final, baja con el mensaje nuevo
    const alFinal = lista.scrollHeight - lista.scrollTop - lista.clientHeight < 80;
    const nodo = crearMensaje(m);
    nodo.classList.add('nuevo');
    lista.append(nodo);
    if (alFinal || m.persona === estado.yo) lista.scrollTop = lista.scrollHeight;
    estado.leidos[m.sala] = m.hora;
    pintarGuia();
    pintarFotos();
  }
  pintarMarcador();
  pintarConectados(); // PASO 4
  pintarEscribiendo(); // PASO 5
  pintarCinta(); // PASO 7
  if (estado.lider) guardarHistorial(); // PASO 6
}

function cambiarSala(sala) {
  estado.sala = sala;
  estado.leidos[sala] = mensajesDe(sala).at(-1)?.hora ?? 0;
  pintar();
}

formulario.addEventListener('submit', async (evento) => {
  evento.preventDefault();
  const texto = entrada.value.trim();
  if (!texto) return;
  entrada.value = '';
  // Si el servidor no lo aceptó (PASO 12), el texto vuelve a la caja para que no se pierda
  if ((await enviar(texto)) === false) entrada.value = texto;
});

$('.filas').addEventListener('click', (evento) => {
  const boton = evento.target.closest('.f');
  if (boton) cambiarSala(boton.dataset.sala);
});
// FIN PASO 2

// PASO 3: hablar con las otras pestañas (BroadcastChannel)
// Todas las pestañas de Tambo abren un canal con el mismo nombre. Lo que una publica les llega a
// las demás, pero no a ella misma: por eso enviar() también lo procesa aquí.
function transportePestanas() {
  const canal = new BroadcastChannel('tambo');
  canal.addEventListener('message', (evento) => procesar(evento.data));
  estado.conexion = 'pestanas';
  pintarConexion();
  return {
    enviar(dato) {
      canal.postMessage(dato);
      procesar(dato);
    },
  };
}

function pintarConexion() {
  const textos = { local: 'Solo esta pestaña', pestanas: 'Entre pestañas', servidor: 'Servidor en vivo', reconectando: 'Reconectando…' };
  const nodo = $('#conexion');
  nodo.dataset.conexion = estado.conexion;
  let texto = textos[estado.conexion];
  if (estado.lider) texto += ' · líder'; // PASO 6
  nodo.querySelector('span').textContent = texto;
}

async function conectar() {
  if (await hayServidor()) return conectarServidor(); // PASO 12
  transporte = transportePestanas();
  elegirLider(); // PASO 6
}
// FIN PASO 3

// PASO 4: quién está conectado
// Cada pestaña tiene un id propio y da un «latido» cada 5 segundos: «sigo aquí, soy Ana». Si una
// pestaña no late en 12 segundos, se fue: se cerró, se colgó o se cortó la conexión. Al cerrarse
// avisa con un «adiós», pero no hay que confiar en eso: si se corta la luz, no avisa nadie.
const pestana = crypto.randomUUID().slice(0, 8);
const VIVA = 12_000;

const latir = () => transporte.enviar({ tipo: 'latido', persona: estado.yo, pestana });
const despedirse = () => transporte.enviar({ tipo: 'adios', persona: estado.yo, pestana });

function verPresencia({ tipo, persona, pestana: suya }) {
  const clave = `${suya}/${persona}`;
  const nueva = !estado.pestanas.has(clave);
  if (tipo === 'adios') estado.pestanas.delete(clave);
  else estado.pestanas.set(clave, Date.now());
  // A una pestaña que recién llega se le contesta enseguida, para que no espere 5 segundos para vernos
  if (tipo === 'latido' && nueva && suya !== pestana) latir();
  pintarConectados();
  pintarMarcador();
}

/** Las personas conectadas, con cuántas pestañas tiene abiertas cada una */
function conectados() {
  const cuenta = new Map();
  for (const [clave, hora] of estado.pestanas) {
    if (Date.now() - hora > VIVA) {
      estado.pestanas.delete(clave);
      continue;
    }
    const persona = clave.split('/')[1];
    cuenta.set(persona, (cuenta.get(persona) ?? 0) + 1);
  }
  return cuenta;
}

function pintarConectados() {
  const cuenta = conectados();
  const hoy = new Date().toDateString();
  const personas = Object.keys(PERSONAS).sort((a, b) => cuenta.has(b) - cuenta.has(a));
  $('#titulo-conectados').textContent = `Conectados · ${cuenta.size} de ${personas.length}`;
  $('#conectados').replaceChildren(...personas.map((persona) => {
    const nodo = plantillaPersona.content.firstElementChild.cloneNode(true);
    const pestanas = cuenta.get(persona) ?? 0;
    const suyos = estado.mensajes.filter((m) => m.persona === persona);
    const deHoy = suyos.filter((m) => new Date(m.hora).toDateString() === hoy).length;
    let texto = pestanas ? 'en línea' : 'desconectado';
    if (!pestanas && suyos.length) texto = `escribió ${haceCuanto(suyos.at(-1).hora)}`; // PASO 7
    if (persona === estado.yo) texto = `tú · ${pestanas} ${pestanas === 1 ? 'pestaña' : 'pestañas'}`;
    if (estaEscribiendo(persona)) texto = 'escribiendo…'; // PASO 5
    avatar(nodo.querySelector('.av'), persona);
    nodo.querySelector('.nom').textContent = PERSONAS[persona].nombre;
    nodo.querySelector('small').textContent = texto;
    nodo.classList.toggle('fuera', !pestanas);
    nodo.classList.toggle('escribe', texto === 'escribiendo…');
    nodo.querySelector('.act').style.setProperty('--punto', `${Math.min(3 + deHoy * 1.5, 16)}px`);
    nodo.title = `${deHoy} ${deHoy === 1 ? 'mensaje' : 'mensajes'} hoy`;
    return nodo;
  }));
}

// Cambiar de persona: la pestaña se despide como la de antes y se presenta como la nueva
const quienSoy = $('#yo');
quienSoy.value = estado.yo;
quienSoy.addEventListener('change', () => {
  despedirse();
  estado.yo = quienSoy.value;
  sessionStorage.setItem('tambo:yo', estado.yo);
  latir();
  pintar();
});
addEventListener('pagehide', despedirse);
// FIN PASO 4

// PASO 5: avisar que alguien está escribiendo
// Mientras escribes, Tambo avisa a los demás, pero como mucho una vez cada 2 segundos: no hace falta
// un aviso por cada tecla. El aviso vence solo a los 5 segundos, si no llega otro antes.
const DURA_EL_AVISO = 5_000;
const conjuncion = new Intl.ListFormat('es', { type: 'conjunction' });
let ultimoAviso = 0;

entrada.addEventListener('input', () => {
  if (!entrada.value.trim() || Date.now() - ultimoAviso < 2_000) return;
  ultimoAviso = Date.now();
  transporte.enviar({ tipo: 'escribiendo', persona: estado.yo, sala: estado.sala });
});

function verEscribiendo({ persona, sala }) {
  if (persona === estado.yo) return;
  estado.escribiendo.set(persona, { sala, hasta: Date.now() + DURA_EL_AVISO });
  setTimeout(pintarAvisos, DURA_EL_AVISO + 50);
  pintarAvisos();
}

const estaEscribiendo = (persona) => (estado.escribiendo.get(persona)?.hasta ?? 0) > Date.now();

function quienesEscriben(sala) {
  return [...estado.escribiendo]
    .filter(([persona, aviso]) => aviso.sala === sala && estaEscribiendo(persona))
    .map(([persona]) => PERSONAS[persona].nombre);
}

function pintarEscribiendo() {
  const nombres = quienesEscriben(estado.sala);
  $('#escribiendo').classList.toggle('on', nombres.length > 0);
  $('#quienes').textContent = nombres.length ? `${conjuncion.format(nombres)} ${nombres.length === 1 ? 'está' : 'están'} escribiendo…` : '';
}

function pintarAvisos() {
  pintarEscribiendo();
  pintarMarcador();
  pintarConectados();
}
// FIN PASO 5

// PASO 6: una sola pestaña líder (Web Locks)
// Si cada pestaña guardara el historial, se pisarían; si cada una corriera el guion de Rosa y Lucho,
// cada frase saldría repetida. Lo hace una sola: la que tiene el candado «tambo-lider». Las demás
// esperan en la fila, y cuando la líder se cierra, el navegador le da el candado a la siguiente.
const CLAVE_HISTORIAL = 'tambo:historial';

function elegirLider() {
  navigator.locks.request('tambo-lider', () => {
    estado.lider = true;
    pintarConexion();
    pintarCinta(); // PASO 7
    correrGuion({
      escribiendo: (persona, sala) => transporte.enviar({ tipo: 'escribiendo', persona, sala }),
      enviar: (mensaje) => transporte.enviar({ tipo: 'mensaje', ...mensaje }),
      latido: (persona) => transporte.enviar({ tipo: 'latido', persona, pestana: 'guion' }),
    });
    // Mientras esta promesa no termine, el candado es nuestro. No termina nunca: se suelta al cerrar la pestaña
    return new Promise(() => {});
  });
}

function guardarHistorial() {
  localStorage.setItem(CLAVE_HISTORIAL, JSON.stringify(estado.mensajes.slice(-500)));
}

function leerHistorial() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_HISTORIAL));
  } catch {
    return null;
  }
}
// FIN PASO 6

// PASO 7: tiempos relativos y la cinta del estadio
// Intl.RelativeTimeFormat arma «hace 5 min», «hace 2 h» o «ayer» en el idioma que le pidas;
// tú eliges la unidad. La cinta de abajo pasa lo último de las otras salas y el estado de la conexión.
const relativo = new Intl.RelativeTimeFormat('es', { numeric: 'auto', style: 'short' });
const UNIDADES = [['day', 86_400], ['hour', 3_600], ['minute', 60]];

function haceCuanto(hora, ahora = Date.now()) {
  const segundos = Math.round((hora - ahora) / 1000);
  for (const [unidad, cuantos] of UNIDADES) {
    if (Math.abs(segundos) >= cuantos) return relativo.format(Math.round(segundos / cuantos), unidad);
  }
  return 'recién';
}

function pintarCinta() {
  const partes = SALAS.filter((sala) => sala !== estado.sala).flatMap((sala) => {
    const ultimo = mensajesDe(sala).at(-1);
    return ultimo ? [[`#${sala.toUpperCase()}`, `${PERSONAS[ultimo.persona].nombre}: ${ultimo.foto ? 'mandó una foto' : ultimo.texto}`]] : [];
  });
  const guardados = `${estado.mensajes.length.toLocaleString('es')} mensajes`;
  if (estado.conexion === 'servidor') partes.push(['SERVIDOR', `en vivo · ${guardados} guardados`]);
  else partes.push(['PESTAÑAS', `${estado.lider ? 'esta pestaña es la líder' : 'otra pestaña es la líder'} · ${guardados}`]);
  $('#cinta').replaceChildren(...partes.flatMap(([titulo, texto]) => [Object.assign(document.createElement('b'), { textContent: titulo }), `  ${texto}   ·   `]));
}
// FIN PASO 7

// PASO 12: el cliente habla con el servidor
// Si la página la sirvió servidor.js, Tambo deja el canal entre pestañas y usa el servidor:
// recibe todo por un EventSource (Server-Sent Events) y envía con fetch. Si se corta la conexión,
// EventSource vuelve a conectarse solo, y el servidor le manda lo que se perdió.
async function hayServidor() {
  if (location.protocol === 'file:') return false; // abierta con doble clic: no hay servidor que preguntar
  try {
    const respuesta = await fetch('estado', { cache: 'no-store' });
    return respuesta.ok && respuesta.headers.get('Content-Type').startsWith('application/json');
  } catch {
    return false;
  }
}

async function conectarServidor() {
  const { mensajes, ultimo } = await (await fetch('historial')).json();
  estado.mensajes = mensajes;
  marcarLeidos();
  estado.leidos[estado.sala] = mensajesDe(estado.sala).at(-1)?.hora ?? 0;

  // ?desde= es para la primera vez: lo que llegó entre el historial y la conexión no se pierde.
  // Al reconectar, el navegador manda solo el encabezado Last-Event-ID, con el último id que recibió.
  const fuente = new EventSource(`eventos?desde=${ultimo}`);
  fuente.addEventListener('message', (evento) => procesar(JSON.parse(evento.data)));
  fuente.addEventListener('open', () => {
    cambiarConexion('servidor');
    latir(); // recién ahora nos llega nuestro propio latido (y los demás nos contestan)
  });
  fuente.addEventListener('error', () => cambiarConexion('reconectando'));

  transporte = {
    async enviar(dato) {
      try {
        // keepalive: el «adiós» sale aunque la pestaña ya se esté cerrando
        const respuesta = await fetch('enviar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dato), keepalive: true });
        if (respuesta.ok) return true;
        avisar((await respuesta.json()).error);
      } catch {
        avisar('No hay conexión con el servidor. Prueba otra vez en un rato.');
      }
      return false;
    },
  };
  pintar();
}

function cambiarConexion(conexion) {
  estado.conexion = conexion;
  pintarConexion();
  pintarCinta();
}

let relojAviso;
function avisar(texto) {
  $('#aviso').textContent = texto;
  clearTimeout(relojAviso);
  relojAviso = setTimeout(() => ($('#aviso').textContent = ''), 5_000);
}
// FIN PASO 12

// ARRANQUE (desde el PASO 1): pintar Tambo y conectarse
estado.mensajes = leerHistorial() ?? estado.mensajes; // PASO 6
pintar();
const listo = conectar(); // PASO 3
listo.then(latir); // PASO 4
setInterval(() => { // PASO 4
  latir(); // PASO 4
  pintarConectados(); // PASO 4
  pintarMarcador(); // PASO 4
}, 5_000); // PASO 4
