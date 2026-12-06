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
const formatoHora = new Intl.DateTimeFormat('es', { hour: '2-digit', minute: '2-digit' });
const formatoDia = new Intl.DateTimeFormat('es', { weekday: 'long', day: 'numeric' });
const formatoPorcentaje = new Intl.NumberFormat('es', { style: 'percent' });
const relativo = new Intl.RelativeTimeFormat('es', { numeric: 'auto' });
const UNIDADES = ['byte', 'kilobyte', 'megabyte', 'gigabyte'];

/** 812 kB, 4,2 MB… De a 1000, como dicen los nombres de las unidades */
function formatoPeso(bytes) {
  let i = 0;
  while (bytes >= 1000 && i < UNIDADES.length - 1) {
    bytes /= 1000;
    i++;
  }
  return new Intl.NumberFormat('es', { style: 'unit', unit: UNIDADES[i], maximumFractionDigits: i < 2 ? 0 : 1 }).format(bytes);
}

function textoEstado(v) {
  if (v.estado === 'vuelo') {
    const hechos = v.ida ? v.enviados : v.recibidos;
    return `En vuelo · ${formatoPorcentaje.format(v.trozos ? hechos / v.trozos : 1)}`;
  }
  return { programado: 'Programado', embarcando: 'Embarcando', llego: 'Llegó', danado: 'Dañado', perdido: 'Perdido' }[v.estado];
}

function crearMiniatura(v) {
  if (v.miniatura) {
    const foto = document.createElement('img');
    foto.src = v.miniatura;
    foto.alt = '';
    foto.width = 80;
    foto.height = 54;
    return foto;
  }
  const tipo = document.createElement('span');
  tipo.className = 'tipo';
  tipo.textContent = extension(v.nombre);
  return tipo;
}

function crearFila(v) {
  const fila = plantilla.content.firstElementChild.cloneNode(true);
  fila.querySelector('.hora').textContent = formatoHora.format(v.hora);
  fila.querySelector('.mini').append(crearMiniatura(v));
  // textContent, nunca innerHTML: el nombre lo eligió el otro equipo, y puede traer cualquier cosa
  fila.querySelector('.nombre').textContent = v.nombre;
  fila.querySelector('.sale').textContent = v.sale;
  fila.querySelector('.sale').dataset.llega = v.llega;
  fila.querySelector('.llega').textContent = v.llega;
  fila.querySelector('.peso').textContent = formatoPeso(v.peso);
  const est = fila.querySelector('.est');
  est.textContent = textoEstado(v);
  est.classList.toggle('ok', v.estado === 'llego');
  est.classList.toggle('mal', v.estado === 'danado' || v.estado === 'perdido');
  if (v.estado === 'vuelo') {
    fila.classList.add('vuelo');
    const barra = document.createElement('div');
    barra.className = 'barra';
    barra.setAttribute('aria-hidden', 'true');
    const avance = document.createElement('i');
    avance.style.width = est.textContent.match(/\d+/)[0] + '%';
    barra.append(avance);
    fila.append(barra);
  }
  return fila;
}

/** Cuántos días pasaron desde esa hora: 0 es hoy, 1 es ayer */
function diasAtras(hora) {
  const hoy = new Date().setHours(0, 0, 0, 0);
  const aquel = new Date(hora).setHours(0, 0, 0, 0);
  return Math.round((hoy - aquel) / 86_400_000);
}

function nombreDelDia(hora) {
  const dias = diasAtras(hora);
  if (dias === 0) return `Más temprano · ${formatoDia.format(hora)}`;
  if (dias === 1) return `${relativo.format(-1, 'day')} · ${formatoDia.format(hora)}`;
  return formatoDia.format(hora);
}

function pintarHorario() {
  $('#fecha').textContent = `Horario de salidas · ${formatoDia.format(Date.now())}`;
  const hoy = estado.vuelos.map(crearFila);
  if (!hoy.length) {
    const vacio = document.createElement('div');
    vacio.className = 'vacio';
    vacio.setAttribute('role', 'row');
    vacio.innerHTML = '<span role="cell">Nada programado todavía. Elige archivos, o suéltalos aquí.</span>';
    hoy.push(vacio);
  }
  const antes = [];
  const porDia = Map.groupBy(estado.historial.toSorted((a, b) => b.hora - a.hora), (v) => nombreDelDia(v.hora));
  for (const [dia, vuelos] of porDia) {
    const cabecera = document.createElement('div');
    cabecera.className = 'dia';
    cabecera.setAttribute('role', 'row');
    const celda = document.createElement('span');
    celda.setAttribute('role', 'cell');
    celda.textContent = dia;
    cabecera.append(celda);
    const grupo = document.createElement('div');
    grupo.className = 'antes';
    grupo.append(...vuelos.toSorted((a, b) => a.hora - b.hora).map(crearFila));
    antes.push(cabecera, grupo);
  }
  filas.replaceChildren(...hoy, ...antes);
}

let pintura = 0;
function pintar() {
  cancelAnimationFrame(pintura);
  pintura = 0;
  pintarHorario();
  pintarAterrizando(); // PASO 7
}
/** Mientras llegan trozos, pinta como mucho una vez por cuadro, no una vez por trozo */
function pintarPronto() {
  pintura ||= requestAnimationFrame(pintar);
}

const campoEquipo = $('#equipo');
campoEquipo.value = estado.equipo;
campoEquipo.addEventListener('change', () => {
  estado.equipo = campoEquipo.value.trim() || estado.equipo;
  campoEquipo.value = estado.equipo;
  sessionStorage.setItem('altoque:equipo', estado.equipo);
  for (const v of estado.vuelos) {
    if (v.ida) v.sale = estado.equipo;
    else v.llega = estado.equipo;
  }
  mandar({ tipo: 'hola', equipo: estado.equipo }); // PASO 3
  pintar();
});
// FIN PASO 1

// PASO 2: programar los archivos que salen
// Llegan del selector de archivos, de soltarlos sobre el horario o de los ejemplos (con fetch).
// Quedan «Programados» hasta que haya conexión.
function programar(archivos) {
  for (const archivo of archivos) {
    estado.vuelos.push({
      id: estado.siguiente++,
      ida: true,
      archivo,
      nombre: archivo.name,
      tipo: archivo.type,
      peso: archivo.size,
      hora: Date.now(),
      sale: estado.equipo,
      llega: estado.otro ?? 'El otro equipo',
      estado: 'programado',
      trozos: Math.ceil(archivo.size / TROZO),
      enviados: 0,
      miniatura: archivo.type.startsWith('image/') ? URL.createObjectURL(archivo) : null,
    });
  }
  pintar();
  despegar(); // PASO 6
}

const entradaArchivos = $('#archivos');
$('#elegir').addEventListener('click', () => entradaArchivos.click());
entradaArchivos.addEventListener('change', () => {
  programar([...entradaArchivos.files]);
  entradaArchivos.value = '';
});

const tabla = $('#tabla');
tabla.addEventListener('dragover', (evento) => {
  if (!evento.dataTransfer.types.includes('Files')) return;
  evento.preventDefault(); // sin esto, el navegador abre el archivo en vez de dejarlo caer aquí
  tabla.classList.add('encima');
});
tabla.addEventListener('dragleave', (evento) => {
  if (!tabla.contains(evento.relatedTarget)) tabla.classList.remove('encima');
});
tabla.addEventListener('drop', (evento) => {
  evento.preventDefault();
  tabla.classList.remove('encima');
  programar([...evento.dataTransfer.files]);
});

$('#ejemplos').addEventListener('click', async () => {
  const boton = $('#ejemplos');
  boton.disabled = true;
  try {
    const archivos = await Promise.all(EJEMPLOS.map(async (nombre) => {
      const respuesta = await fetch(`ejemplos/${nombre}`);
      if (!respuesta.ok) throw new Error(`${nombre}: ${respuesta.status}`);
      const blob = await respuesta.blob();
      return new File([blob], nombre, { type: blob.type });
    }));
    programar(archivos);
  } catch {
    avisar('No pude leer los ejemplos. ¿Abriste la página con un servidor local, como Live Server?');
  }
  boton.disabled = false;
});
// FIN PASO 2

// PASO 3: la conexión directa (RTCPeerConnection y RTCDataChannel)
// Una pestaña crea la «oferta»: una descripción de cómo encontrarla. La otra la acepta y devuelve
// una «respuesta». Cuando cada una tiene la descripción de la otra, se abre el canal entre las dos.
function nuevaConexion() {
  estado.canal = null; // la conexión vieja se cierra sin avisar: ya no es la de esta pestaña
  estado.conexion?.close();
  const conexion = new RTCPeerConnection();
  conexion.addEventListener('connectionstatechange', () => {
    if (conexion !== estado.conexion) return;
    if (conexion.connectionState === 'failed') cortado(); // PASO 10
    pintarConexion();
  });
  estado.conexion = conexion;
  pintarConexion();
  return conexion;
}

/** Espera a que el navegador junte sus «candidatos»: las direcciones por donde lo pueden encontrar */
function esperarCandidatos(conexion) {
  return new Promise((listo) => {
    if (conexion.iceGatheringState === 'complete') return listo();
    conexion.addEventListener('icegatheringstatechange', () => {
      if (conexion.iceGatheringState === 'complete') listo();
    });
    setTimeout(listo, 3_000); // si alguno tarda demasiado, sigue con los que tenga
  });
}

/** La descripción como un objeto simple, que se puede mandar a otra pestaña o convertir en texto */
const descripcion = ({ type, sdp }) => ({ type, sdp });

async function crearOferta() {
  const conexion = nuevaConexion();
  prepararCanal(conexion.createDataChannel('al-toque'));
  await conexion.setLocalDescription();
  await esperarCandidatos(conexion);
  return descripcion(conexion.localDescription);
}

async function aceptarOferta(oferta) {
  const conexion = nuevaConexion();
  conexion.addEventListener('datachannel', (evento) => prepararCanal(evento.channel));
  await conexion.setRemoteDescription(oferta);
  await conexion.setLocalDescription();
  await esperarCandidatos(conexion);
  return descripcion(conexion.localDescription);
}

async function aceptarRespuesta(respuesta) {
  await estado.conexion.setRemoteDescription(respuesta);
}

function prepararCanal(canal) {
  canal.binaryType = 'arraybuffer'; // los trozos llegan como ArrayBuffer, no como Blob
  canal.addEventListener('open', () => {
    estado.canal = canal;
    mandar({ tipo: 'hola', equipo: estado.equipo });
    pintarConexion();
    despegar(); // PASO 6
  });
  canal.addEventListener('message', (evento) => recibir(evento.data));
  canal.addEventListener('close', () => estado.canal === canal && cortado()); // PASO 10
}

/** Los avisos van como texto JSON; los trozos de archivo, como bytes */
function mandar(dato) {
  if (estado.canal?.readyState === 'open') estado.canal.send(JSON.stringify(dato));
}

function recibir(dato) {
  if (dato instanceof ArrayBuffer) return recibirTrozo(dato); // PASO 7
  if (typeof dato !== 'string') return;
  let mensaje;
  try {
    mensaje = JSON.parse(dato);
  } catch {
    return;
  }
  if (mensaje.tipo === 'hola' && typeof mensaje.equipo === 'string') {
    const nombre = mensaje.equipo.slice(0, 40);
    estado.otro = nombre === estado.equipo ? `${nombre} (otra pestaña)` : nombre;
    for (const v of estado.vuelos) if (v.ida && v.estado === 'programado') v.llega = estado.otro;
    pintarConexion();
    pintar();
  }
  if (mensaje.tipo === 'salida') anunciarLlegada(mensaje); // PASO 7
  if (mensaje.tipo === 'llego') confirmarLlegada(mensaje); // PASO 7
}

function pintarConexion() {
  const abierto = estado.canal?.readyState === 'open';
  const intentando = estado.conexion && !['closed', 'failed'].includes(estado.conexion.connectionState);
  const conexion = $('#conexion');
  conexion.textContent = abierto ? `Conectado con ${estado.otro ?? 'otro equipo'}` : intentando ? 'Conectando…' : 'Sin conexión';
  conexion.classList.toggle('si', abierto);
  $('#sin-conexion').hidden = abierto;
  $('#con-conexion').hidden = !abierto;
  $('#otro').textContent = estado.otro ?? 'otro equipo';
}
// FIN PASO 3

// PASO 4: presentarse con un código (entre pestañas del mismo navegador)
// Las dos pestañas se pasan la oferta y la respuesta por un BroadcastChannel. El código de 6 cifras
// dice cuál de todas las pestañas abiertas es la que buscas.
const senales = new BroadcastChannel('al-toque');
const puerta = { abierta: null, esperando: null, buscada: null };

function nuevoCodigo() {
  const [numero] = crypto.getRandomValues(new Uint32Array(1));
  return String(numero % 1_000_000).padStart(6, '0');
}
const conEspacio = (codigo) => `${codigo.slice(0, 3)} ${codigo.slice(3)}`;

$('#abrir').addEventListener('click', () => {
  puerta.abierta = nuevoCodigo();
  const codigo = $('#codigo');
  codigo.textContent = conEspacio(puerta.abierta);
  codigo.hidden = false;
  $('#ayuda-codigo').textContent = 'Escribe este código en la otra pestaña o ventana. O, si la otra abrió su puerta, escribe aquí el suyo:';
});

$('#unirse').addEventListener('submit', (evento) => {
  evento.preventDefault();
  const codigo = $('#codigo-otro').value.replace(/\D/g, '');
  if (codigo.length !== 6) return avisar('El código tiene 6 cifras.');
  if (codigo === puerta.abierta) return avisar('Ese es el código de esta pestaña: escríbelo en la otra.');
  puerta.buscada = codigo;
  senales.postMessage({ tipo: 'busco', codigo });
  setTimeout(() => {
    if (puerta.buscada === codigo) avisar('Nadie abrió esa puerta en este navegador. ¿Sigue abierta la otra pestaña?');
  }, 4_000);
});

senales.addEventListener('message', async ({ data }) => {
  if (data.tipo === 'busco' && data.codigo === puerta.abierta) {
    puerta.abierta = null; // la puerta es para una sola pestaña
    puerta.esperando = data.codigo;
    const oferta = await crearOferta();
    senales.postMessage({ tipo: 'oferta', codigo: data.codigo, oferta });
  }
  if (data.tipo === 'oferta' && data.codigo === puerta.buscada) {
    puerta.buscada = null;
    const respuesta = await aceptarOferta(data.oferta);
    senales.postMessage({ tipo: 'respuesta', codigo: data.codigo, respuesta });
  }
  if (data.tipo === 'respuesta' && data.codigo === puerta.esperando) {
    puerta.esperando = null;
    await aceptarRespuesta(data.respuesta);
  }
});
// FIN PASO 4

// PASO 5: una invitación para copiar y pegar (entre dos equipos)
// Entre tu teléfono y tu laptop no hay un BroadcastChannel que los una. La oferta viaja como texto, por
// donde quieras: comprimida con CompressionStream y en base64url, para que sea más corta.
const PREFIJO = 'altoque:';

async function empacar(desc) {
  const comprimido = new Blob([JSON.stringify(desc)]).stream().pipeThrough(new CompressionStream('deflate-raw'));
  const bytes = new Uint8Array(await new Response(comprimido).arrayBuffer());
  return PREFIJO + bytes.toBase64({ alphabet: 'base64url', omitPadding: true });
}

async function desempacar(texto) {
  texto = texto.trim();
  if (!texto.startsWith(PREFIJO)) throw new Error('No es una invitación de Al toque');
  const bytes = Uint8Array.fromBase64(texto.slice(PREFIJO.length), { alphabet: 'base64url' });
  const descomprimido = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  const desc = JSON.parse(await new Response(descomprimido).text());
  // Lo pegó alguien: antes de usarlo, revisa que tenga la forma de una descripción
  if (!['offer', 'answer'].includes(desc?.type) || typeof desc.sdp !== 'string') throw new Error('No es una invitación de Al toque');
  return descripcion(desc);
}

const cajaInvitacion = $('#invitacion');

$('#invitar').addEventListener('click', async () => {
  cajaInvitacion.value = await empacar(await crearOferta());
  avisar('Mándale esta invitación al otro equipo, y pega aquí la respuesta que te devuelva.');
});

$('#copiar').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(cajaInvitacion.value);
    avisar('Copiada.');
  } catch {
    cajaInvitacion.select();
    avisar('No pude copiarla: ya está seleccionada, cópiala tú con Ctrl+C.');
  }
});

$('#pegar').addEventListener('click', async () => {
  let desc;
  try {
    desc = await desempacar(cajaInvitacion.value);
  } catch {
    return avisar('Eso no parece una invitación de Al toque.');
  }
  if (desc.type === 'offer') {
    cajaInvitacion.value = await empacar(await aceptarOferta(desc));
    avisar('Ahora devuélvele esta respuesta al otro equipo.');
  } else if (estado.conexion?.signalingState === 'have-local-offer') {
    await aceptarRespuesta(desc);
  } else {
    avisar('Es una respuesta, pero esta pestaña no creó ninguna invitación.');
  }
});
// FIN PASO 5

// PASO 6: trocear el archivo y mandarlo
// Primero un aviso con los datos del archivo; después los trozos de 16 KB, cada uno con una cabecera
// binaria (DataView) que dice de qué vuelo es y qué número de trozo lleva.
const LLENO = 1024 * 1024; // si hay más de 1 MB esperando salir por el canal, espera a que baje
let enviando = false;

async function despegar() {
  if (enviando) return; // de a un archivo por vez
  enviando = true;
  try {
    let v;
    while (estado.canal?.readyState === 'open' && (v = estado.vuelos.find((x) => x.ida && x.estado === 'programado'))) await enviar(v);
  } finally {
    enviando = false;
  }
}

function hayLugar(canal) {
  if (canal.bufferedAmount < LLENO) return Promise.resolve();
  canal.bufferedAmountLowThreshold = LLENO / 4;
  return new Promise((listo, fallo) => {
    const alCerrar = () => fallo(new Error('Se cerró el canal'));
    canal.addEventListener('close', alCerrar, { once: true });
    canal.addEventListener('bufferedamountlow', () => {
      canal.removeEventListener('close', alCerrar);
      listo();
    }, { once: true });
  });
}

async function enviar(v) {
  const canal = estado.canal;
  v.estado = 'embarcando';
  v.llega = estado.otro ?? v.llega;
  pintar();
  v.huella = await huellaDe(v.archivo); // PASO 8
  try {
    canal.send(JSON.stringify({ tipo: 'salida', id: v.id, nombre: v.nombre, tipoArchivo: v.tipo, peso: v.peso, trozos: v.trozos, huella: v.huella ?? null }));
    v.estado = 'vuelo';
    v.enviados = 0;
    for (let i = 0; i < v.trozos; i++) {
      const pedazo = await v.archivo.slice(i * TROZO, (i + 1) * TROZO).arrayBuffer();
      const paquete = new Uint8Array(CABECERA + pedazo.byteLength);
      const cabecera = new DataView(paquete.buffer);
      cabecera.setUint32(0, v.id);
      cabecera.setUint32(4, i);
      paquete.set(new Uint8Array(pedazo), CABECERA);
      await hayLugar(canal);
      canal.send(paquete);
      v.enviados = i + 1;
      pintarPronto();
    }
  } catch {
    // Se cerró el canal en pleno vuelo: sale otra vez cuando vuelvan a conectarse
    v.estado = 'programado';
    v.enviados = 0;
  }
  pintar();
}
// FIN PASO 6

// PASO 7: recibir los trozos y armar el archivo
// Del otro lado, cada trozo se guarda en su lugar según su cabecera. Cuando están todos, se arman en
// un Blob, y se le avisa al que lo mandó. Lo que llega puede venir mal hecho: todo se revisa.
function anunciarLlegada(m) {
  const bien = Number.isInteger(m.id) && Number.isInteger(m.peso) && m.peso >= 0 && m.trozos === Math.ceil(m.peso / TROZO);
  if (!bien) return;
  const v = {
    id: m.id,
    ida: false,
    nombre: String(m.nombre).slice(0, 200),
    tipo: String(m.tipoArchivo ?? ''),
    peso: m.peso,
    trozos: m.trozos,
    hora: Date.now(),
    sale: estado.otro ?? 'El otro equipo',
    llega: estado.equipo,
    estado: 'vuelo',
    miniatura: null,
    partes: new Array(m.trozos),
    recibidos: 0,
    bytes: 0,
    inicio: performance.now(),
    huellaEsperada: typeof m.huella === 'string' ? m.huella : null,
  };
  estado.vuelos.push(v);
  estado.llegadas.set(v.id, v);
  estado.aterrizando = v;
  if (v.trozos === 0) aterrizar(v);
  else pintar();
}

function recibirTrozo(paquete) {
  if (paquete.byteLength < CABECERA) return;
  const cabecera = new DataView(paquete);
  const v = estado.llegadas.get(cabecera.getUint32(0));
  const i = cabecera.getUint32(4);
  if (!v || i >= v.trozos || v.partes[i]) return;
  v.partes[i] = paquete.slice(CABECERA);
  v.recibidos++;
  v.bytes += paquete.byteLength - CABECERA;
  if (v.recibidos === v.trozos) aterrizar(v);
  else pintarPronto();
}

async function aterrizar(v) {
  estado.llegadas.delete(v.id);
  v.archivo = new Blob(v.partes, { type: v.tipo });
  v.partes = null;
  v.segundos = (performance.now() - v.inicio) / 1000;
  let sano = v.archivo.size === v.peso;
  if (sano) sano = await comprobarHuella(v); // PASO 8
  v.estado = sano ? 'llego' : 'danado';
  mandar({ tipo: 'llego', id: v.id, sano });
  mostrar(v); // PASO 9
  pintar();
}

function confirmarLlegada(m) {
  const v = estado.vuelos.find((x) => x.ida && x.id === m.id && x.estado === 'vuelo');
  if (!v) return;
  v.estado = m.sano === true ? 'llego' : 'danado';
  recordar(v); // PASO 9
  pintar();
}

const formatoSegundos = new Intl.NumberFormat('es', { style: 'unit', unit: 'second', maximumFractionDigits: 0 });

function pintarAterrizando() {
  const v = estado.aterrizando;
  if (!v) return;
  const segundos = v.segundos ?? (performance.now() - v.inicio) / 1000;
  const velocidad = segundos > 0.05 ? v.bytes / segundos : 0;
  $('#a-archivo').textContent = v.nombre;
  $('#a-trozos').textContent = `${v.recibidos} de ${v.trozos}`;
  $('#a-velocidad').textContent = velocidad ? `${formatoPeso(velocidad)}/s` : '—';
  if (v.estado !== 'vuelo') $('#a-llega').textContent = textoEstado(v);
  else $('#a-llega').textContent = velocidad ? formatoSegundos.format(Math.ceil((v.peso - v.bytes) / velocidad)) : '—';
}
// FIN PASO 7

// PASO 8: la huella SHA-256 (¿llegó igual que salió?)
// El que manda calcula la huella del archivo y la manda en el aviso de salida. El que recibe calcula
// la del archivo armado: si un solo byte cambió, las huellas no se parecen en nada.
async function huellaDe(blob) {
  if (!crypto.subtle) return null; // solo existe en páginas seguras: https, localhost o un archivo tuyo
  const resumen = await crypto.subtle.digest('SHA-256', await blob.arrayBuffer());
  return new Uint8Array(resumen).toHex();
}

async function comprobarHuella(v) {
  v.huella = await huellaDe(v.archivo);
  const sano = !v.huellaEsperada || !v.huella || v.huella === v.huellaEsperada;
  pintarHuella(v, sano);
  return sano;
}

function pintarHuella(v, sano) {
  const caja = $('#huella');
  const nombre = document.createElement('b');
  nombre.textContent = v.nombre;
  const huella = v.huella ? v.huella.match(/.{16}/g).join(' ') : 'Sin huella: esta página no es segura (usa https o localhost).';
  caja.replaceChildren(nombre, huella);
  if (!sano) caja.append(document.createElement('br'), 'No coincide con la que mandó el otro equipo: llegó dañado.');
  caja.classList.toggle('mal', !sano);
}
// FIN PASO 8

// PASO 9: ver lo que aterrizó, guardarlo y recordarlo
// La foto o el video se ven en el panel con una URL de Blob; «Guardar» lo descarga con su nombre.
// El historial guarda en localStorage solo los datos (y una miniatura chiquita), nunca el archivo.
let urlVista = null;

function mostrar(v) {
  if (urlVista) URL.revokeObjectURL(urlVista);
  urlVista = URL.createObjectURL(v.archivo);
  let cosa;
  // Solo fotos (<img>) y videos (<video>): nunca un <iframe> con lo que mandó otro, que podría ser una página
  if (v.tipo.startsWith('image/')) {
    cosa = document.createElement('img');
    cosa.alt = v.nombre;
    v.miniatura = URL.createObjectURL(v.archivo);
  } else if (v.tipo.startsWith('video/')) {
    cosa = document.createElement('video');
    cosa.controls = true;
    cosa.muted = true;
    cosa.setAttribute('aria-label', v.nombre);
  } else {
    cosa = document.createElement('span');
    cosa.className = 'tipo';
    cosa.textContent = extension(v.nombre);
  }
  if (cosa.tagName !== 'SPAN') cosa.src = urlVista;
  $('#vista').replaceChildren(cosa);
  const guardar = $('#guardar');
  guardar.href = urlVista;
  guardar.download = v.nombre; // con download, el navegador lo baja en vez de abrirlo
  guardar.textContent = `Guardar ${v.nombre}`;
  guardar.hidden = false;
  recordar(v);
}

/** Una miniatura de 160 px como texto (data:), para que entre en el historial */
async function miniaturaDe(blob) {
  try {
    const foto = await createImageBitmap(blob);
    const lienzo = document.createElement('canvas');
    lienzo.width = 160;
    lienzo.height = Math.round((160 * foto.height) / foto.width);
    lienzo.getContext('2d').drawImage(foto, 0, 0, lienzo.width, lienzo.height);
    foto.close();
    return lienzo.toDataURL('image/jpeg', 0.7);
  } catch {
    return null;
  }
}

function leerHistorial() {
  try {
    const guardado = JSON.parse(localStorage.getItem('altoque:historial'));
    return Array.isArray(guardado) ? guardado : null;
  } catch {
    return null;
  }
}

async function recordar(v) {
  const miniatura = v.tipo.startsWith('image/') ? await miniaturaDe(v.archivo) : null;
  const vuelo = { nombre: v.nombre, tipo: v.tipo, peso: v.peso, hora: v.hora, sale: v.sale, llega: v.llega, estado: v.estado, miniatura };
  const historial = [...(leerHistorial() ?? estado.historial), vuelo].slice(-30);
  try {
    localStorage.setItem('altoque:historial', JSON.stringify(historial));
  } catch {
    // Sin lugar o sin permiso: el historial no se guarda, y Al toque sigue andando igual
  }
}
// FIN PASO 9

// PASO 10: cuando se corta la conexión
// Si el otro cierra su pestaña o se va de la red, lo que estaba saliendo vuelve a «Programado» (sale
// otra vez al reconectarse) y lo que estaba llegando queda «Perdido».
function cortado() {
  estado.canal = null;
  estado.conexion?.close(); // sin el canal, la conexión ya no sirve
  for (const v of estado.vuelos) {
    if (v.ida && (v.estado === 'embarcando' || v.estado === 'vuelo')) {
      v.estado = 'programado';
      v.enviados = 0;
    }
    if (!v.ida && v.estado === 'vuelo') {
      v.estado = 'perdido';
      v.partes = null;
      estado.llegadas.delete(v.id);
    }
  }
  $('#codigo').hidden = true;
  pintarConexion();
  pintar();
  avisar('Se cortó la conexión. Lo que no llegó sale otra vez cuando vuelvan a conectarse.');
}

$('#cortar').addEventListener('click', () => {
  estado.conexion?.close();
  cortado();
});
addEventListener('pagehide', () => estado.conexion?.close());
// FIN PASO 10

// ARRANQUE (desde el PASO 1): pintar el horario
estado.historial = leerHistorial() ?? estado.historial; // PASO 9
pintar();
