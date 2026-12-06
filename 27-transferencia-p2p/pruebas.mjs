// Pruebas de Al toque, una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright, en la página
// servida por http, con app.js tal como queda después de cada paso. El «otro equipo» es una
// RTCPeerConnection de mentira que abre la prueba en la misma página, y que anota lo que le llega.

/** Espera hasta que la condición se cumpla (o pase el tiempo) */
const esperarHasta = (condicion, ms = 5000) => `await (async () => {
  const fin = Date.now() + ${ms};
  while (!(${condicion}) && Date.now() < fin) await new Promise((listo) => setTimeout(listo, 30));
})()`;

/** El otro equipo, que se llama «nombre»; conectarOtro() lo une con la app (la app hace la oferta) */
const OTRO = (nombre) => `const otro = { pc: new RTCPeerConnection(), canal: null, textos: [], trozos: [] };
  const esperarIce = (pc) => new Promise((listo) => {
    if (pc.iceGatheringState === 'complete') return listo();
    pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && listo());
    setTimeout(listo, 3000);
  });
  const usarCanal = (canal) => {
    otro.canal = canal;
    canal.binaryType = 'arraybuffer';
    canal.onmessage = (e) => (typeof e.data === 'string' ? otro.textos.push(JSON.parse(e.data)) : otro.trozos.push(e.data));
    const hola = () => canal.send(JSON.stringify({ tipo: 'hola', equipo: '${nombre}' }));
    if (canal.readyState === 'open') hola();
    else canal.onopen = hola;
  };
  otro.pc.ondatachannel = (e) => usarCanal(e.channel);
  const conectarOtro = async () => {
    const oferta = await crearOferta();
    await otro.pc.setRemoteDescription(oferta);
    await otro.pc.setLocalDescription();
    await esperarIce(otro.pc);
    await aceptarRespuesta({ type: otro.pc.localDescription.type, sdp: otro.pc.localDescription.sdp });
    ${esperarHasta(`estado.canal?.readyState === 'open' && estado.otro === '${nombre}' && otro.canal?.readyState === 'open'`)}
    return estado.otro === '${nombre}';
  };
  /** Un archivo que manda el otro: el aviso de salida y sus trozos (en el orden que digas) */
  const mandarDelOtro = (id, nombre, tipoArchivo, bytes, { huella = null, orden = null } = {}) => {
    const trozos = Math.ceil(bytes.length / TROZO);
    otro.canal.send(JSON.stringify({ tipo: 'salida', id, nombre, tipoArchivo, peso: bytes.length, trozos, huella }));
    for (const i of orden ?? [...Array(trozos).keys()]) {
      const pedazo = bytes.subarray(i * TROZO, (i + 1) * TROZO);
      const paquete = new Uint8Array(8 + pedazo.length);
      const vista = new DataView(paquete.buffer);
      vista.setUint32(0, id);
      vista.setUint32(4, i);
      paquete.set(pedazo, 8);
      otro.canal.send(paquete);
    }
  };
  const patron = (n) => Uint8Array.from({ length: n }, (_, i) => (i * 7) % 256);
  const fila = (nombre) => [...document.querySelectorAll('#filas > .fila')].find((f) => f.querySelector('.nombre').textContent === nombre);
  const estadoDe = (nombre) => fila(nombre)?.querySelector('.est').textContent;
  const limpiar = () => {
    otro.pc.close();
    estado.vuelos.length = 0;
    estado.llegadas.clear();
  };`;

/** Corre el cuerpo con el otro equipo, y lo desconecta al final aunque algo falle */
const conOtro = (nombre, cuerpo) => `(async () => {
  ${OTRO(nombre)}
  try {
    ${cuerpo}
  } finally {
    limpiar();
  }
})()`;

export const pruebas = [
  {
    paso: 1,
    que: 'pinta el horario: lo de ayer agrupado, con su miniatura, su peso y su estado, y los pesos y porcentajes en español',
    codigo: `(() => {
      const dia = document.querySelector('#filas .dia');
      const antes = [...document.querySelectorAll('#filas .antes .fila')];
      const ceviche = antes[0];
      const enVuelo = crearFila({ hora: Date.now(), nombre: 'x.jpg', sale: 'A', llega: 'B', peso: 1, estado: 'vuelo', ida: true, enviados: 7, trozos: 10 });
      return /^ayer · /.test(dia?.textContent ?? '')
        && antes.length === 2
        && ceviche.querySelector('.nombre').textContent === 'ceviche.jpg'
        && ceviche.querySelector('.mini img').getAttribute('src') === 'fotos/ceviche.jpg'
        && /^2,9\\sMB$/.test(ceviche.querySelector('.peso').textContent)
        && /^\\d\\d:\\d\\d$/.test(ceviche.querySelector('.hora').textContent)
        && ceviche.querySelector('.est').textContent === 'Llegó' && ceviche.querySelector('.est').classList.contains('ok')
        && document.querySelector('#filas .vacio') !== null
        && document.querySelector('#fecha').textContent.startsWith('Horario de salidas · ')
        && /^812\\skB$/.test(formatoPeso(812_000)) && /^4,2\\sMB$/.test(formatoPeso(4_200_000))
        && /^En vuelo · 70\\s%$/.test(enVuelo.querySelector('.est').textContent)
        && enVuelo.classList.contains('vuelo') && enVuelo.querySelector('.barra i').style.width === '70%';
    })()`,
  },
  {
    paso: 2,
    que: 'programa los archivos de ejemplo (con fetch) y los elegidos: quedan «Programados», con su miniatura',
    codigo: `(async () => {
      const hoy = () => [...document.querySelectorAll('#filas > .fila')];
      document.querySelector('#ejemplos').click();
      ${esperarHasta('hoy().length === 4')}
      const nombres = hoy().map((f) => f.querySelector('.nombre').textContent).join(',');
      const [machu, , pdf] = hoy();
      const bien = nombres === 'machu-picchu.jpg,huacachina.jpg,boletos-tren.pdf,plaza-cusco.webm'
        && hoy().every((f) => f.querySelector('.est').textContent === 'Programado' && f.querySelector('.llega').textContent === 'El otro equipo')
        && machu.querySelector('.mini img')?.src.startsWith('blob:')
        && pdf.querySelector('.mini .tipo')?.textContent === 'pdf'
        && /^1,1\\sMB$/.test(machu.querySelector('.peso').textContent)
        && !document.querySelector('#filas .vacio');
      programar([new File(['hola'], 'nota.txt', { type: 'text/plain' })]);
      const cinco = hoy().length === 5 && /^4\\sB$/.test(hoy()[4].querySelector('.peso').textContent);
      estado.vuelos.length = 0;
      pintar();
      return bien && cinco;
    })()`,
  },
  {
    paso: 3,
    que: 'se conecta con otro equipo por un RTCDataChannel (oferta y respuesta), y se saludan con su nombre',
    codigo: conOtro('Laptop de prueba', `
      const unidos = await conectarOtro();
      ${esperarHasta('otro.textos.some((t) => t.tipo === "hola")')}
      return unidos
        && document.querySelector('#conexion').textContent === 'Conectado con Laptop de prueba'
        && document.querySelector('#sin-conexion').hidden && !document.querySelector('#con-conexion').hidden
        && document.querySelector('#otro').textContent === 'Laptop de prueba'
        && otro.textos.some((t) => t.tipo === 'hola' && t.equipo === estado.equipo);`),
  },
  {
    paso: 4,
    que: 'con un código de 6 cifras: abre una puerta (y contesta con una oferta) y se une a la puerta de otra pestaña',
    codigo: conOtro('Tablet de prueba', `
      const senal = new BroadcastChannel('al-toque');
      const oidos = [];
      senal.onmessage = async ({ data }) => {
        oidos.push(data);
        if (data.tipo === 'busco' && data.codigo === '123456') {
          usarCanal(otro.pc.createDataChannel('al-toque'));
          await otro.pc.setLocalDescription();
          await esperarIce(otro.pc);
          senal.postMessage({ tipo: 'oferta', codigo: '123456', oferta: { type: 'offer', sdp: otro.pc.localDescription.sdp } });
        }
        if (data.tipo === 'respuesta' && data.codigo === '123456') await otro.pc.setRemoteDescription(data.respuesta);
      };
      try {
        // Esta pestaña abre su puerta, y otra la busca con el código
        document.querySelector('#abrir').click();
        const codigo = document.querySelector('#codigo').textContent;
        const formato = /^\\d{3} \\d{3}$/.test(codigo) && !document.querySelector('#codigo').hidden;
        senal.postMessage({ tipo: 'busco', codigo: codigo.replace(' ', '') });
        ${esperarHasta('oidos.some((d) => d.tipo === "oferta")', 6000)}
        const oferta = oidos.find((d) => d.tipo === 'oferta');
        const abre = oferta?.codigo === codigo.replace(' ', '') && oferta.oferta.type === 'offer' && /a=candidate/.test(oferta.oferta.sdp);
        // Y ahora se une a la puerta 123 456 de otra pestaña
        document.querySelector('#codigo-otro').value = '123 456';
        document.querySelector('#unirse').requestSubmit();
        ${esperarHasta("estado.canal?.readyState === 'open' && estado.otro === 'Tablet de prueba'", 8000)}
        return formato && abre && document.querySelector('#conexion').textContent === 'Conectado con Tablet de prueba';
      } finally {
        senal.close();
      }`),
  },
  {
    paso: 5,
    que: 'empaca la oferta en una invitación corta (deflate y base64url), acepta una pegada y devuelve la respuesta',
    codigo: conOtro('Teléfono de prueba', `
      const ejemplo = { type: 'offer', sdp: 'v=0\\r\\no=- 1 2 IN IP4 127.0.0.1\\r\\n'.repeat(20) };
      const empacada = await empacar(ejemplo);
      const vuelta = await desempacar(empacada);
      const corta = /^altoque:[A-Za-z0-9_-]+$/.test(empacada) && empacada.length < JSON.stringify(ejemplo).length
        && vuelta.type === 'offer' && vuelta.sdp === ejemplo.sdp;
      const rechaza = await desempacar('hola').then(() => false, () => true);
      // El otro equipo manda su invitación; Al toque la acepta y deja la respuesta en la caja
      usarCanal(otro.pc.createDataChannel('al-toque'));
      await otro.pc.setLocalDescription();
      await esperarIce(otro.pc);
      const caja = document.querySelector('#invitacion');
      caja.value = await empacar({ type: 'offer', sdp: otro.pc.localDescription.sdp });
      const nuestra = caja.value;
      document.querySelector('#pegar').click();
      ${esperarHasta("caja.value.startsWith('altoque:') && caja.value !== nuestra")}
      const respuesta = await desempacar(caja.value);
      await otro.pc.setRemoteDescription(respuesta);
      ${esperarHasta("estado.canal?.readyState === 'open' && estado.otro === 'Teléfono de prueba'")}
      const unidos = respuesta.type === 'answer' && estado.otro === 'Teléfono de prueba';
      // Y crea su propia invitación
      caja.value = '';
      document.querySelector('#invitar').click();
      ${esperarHasta("caja.value.startsWith('altoque:')", 6000)}
      const propia = (await desempacar(caja.value)).type === 'offer';
      return corta && rechaza && unidos && propia;`),
  },
  {
    paso: 6,
    que: 'manda el archivo en trozos de 16 KB, cada uno con su cabecera binaria (número de vuelo y de trozo)',
    codigo: conOtro('Laptop de prueba 6', `
      if (!(await conectarOtro())) return false;
      const bytes = patron(40_000);
      programar([new File([bytes], 'patron.bin', { type: 'application/octet-stream' })]);
      ${esperarHasta('otro.trozos.length === 3')}
      const salida = otro.textos.find((t) => t.tipo === 'salida');
      const cabeceras = otro.trozos.map((t) => new DataView(t)).map((v) => [v.getUint32(0), v.getUint32(4)]);
      const armado = new Uint8Array(40_000);
      otro.trozos.forEach((t, i) => armado.set(new Uint8Array(t, 8), i * TROZO));
      ${esperarHasta("/100/.test(estadoDe('patron.bin') ?? '')")}
      return salida?.nombre === 'patron.bin' && salida.peso === 40_000 && salida.trozos === 3
        && cabeceras.every(([id, i], k) => id === salida.id && i === k)
        && otro.trozos.map((t) => t.byteLength).join() === '16392,16392,7240'
        && armado.every((b, i) => b === bytes[i])
        && /^En vuelo · 100\\s%$/.test(estadoDe('patron.bin'));`),
  },
  {
    paso: 7,
    que: 'recibe los trozos (aunque lleguen desordenados), arma el archivo, avisa que llegó y entiende el aviso del otro',
    codigo: conOtro('Laptop de prueba 7', `
      if (!(await conectarOtro())) return false;
      const bytes = patron(20_000);
      otro.canal.send(JSON.stringify({ tipo: 'salida', id: 78, nombre: 'mentira.bin', peso: 10, trozos: 5 }));
      mandarDelOtro(77, '<b>nota</b>.txt', 'text/plain', bytes, { orden: [1, 0] });
      ${esperarHasta("estadoDe('<b>nota</b>.txt') === 'Llegó'")}
      const llegada = estado.vuelos.find((v) => !v.ida && v.id === 77);
      const armado = new Uint8Array(await llegada.archivo.arrayBuffer());
      ${esperarHasta('otro.textos.some((t) => t.tipo === "llego")')}
      const recibe = armado.length === 20_000 && armado.every((b, i) => b === bytes[i])
        && llegada.archivo.type === 'text/plain'
        && !fila('<b>nota</b>.txt').querySelector('.nombre b')
        && fila('<b>nota</b>.txt').querySelector('.sale').textContent === 'Laptop de prueba 7'
        && !estado.vuelos.some((v) => v.id === 78)
        && document.querySelector('#a-trozos').textContent === '2 de 2'
        && otro.textos.some((t) => t.tipo === 'llego' && t.id === 77 && t.sano === true);
      // Al revés: Al toque manda, y el otro le avisa que llegó
      programar([new File(['hola'], 'hola.txt', { type: 'text/plain' })]);
      ${esperarHasta('otro.textos.some((t) => t.tipo === "salida" && t.nombre === "hola.txt")')}
      const salida = otro.textos.find((t) => t.tipo === 'salida' && t.nombre === 'hola.txt');
      ${esperarHasta("/100/.test(estadoDe('hola.txt') ?? '')")}
      otro.canal.send(JSON.stringify({ tipo: 'llego', id: salida.id, sano: true }));
      ${esperarHasta("estadoDe('hola.txt') === 'Llegó'")}
      return recibe && estadoDe('hola.txt') === 'Llegó';`),
  },
  {
    paso: 8,
    que: 'compara la huella SHA-256: «Llegó» si coincide, «Dañado» si no, y manda la suya con lo que sale',
    codigo: conOtro('Laptop de prueba 8', `
      if (!(await conectarOtro())) return false;
      const bytes = patron(30_000);
      const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
      const huella = hex(await crypto.subtle.digest('SHA-256', bytes));
      mandarDelOtro(81, 'sano.bin', '', bytes, { huella });
      ${esperarHasta("estadoDe('sano.bin') === 'Llegó'")}
      const caja = document.querySelector('#huella');
      const sano = caja.textContent.startsWith('sano.bin') && caja.textContent.includes(huella.slice(0, 16) + ' ' + huella.slice(16, 32))
        && !caja.classList.contains('mal');
      mandarDelOtro(82, 'roto.bin', '', bytes, { huella: '0'.repeat(64) });
      ${esperarHasta("estadoDe('roto.bin') === 'Dañado'")}
      const roto = estadoDe('roto.bin') === 'Dañado' && caja.classList.contains('mal') && fila('roto.bin').querySelector('.est').classList.contains('mal');
      ${esperarHasta('otro.textos.some((t) => t.tipo === "llego" && t.id === 82)')}
      const aviso = otro.textos.some((t) => t.tipo === 'llego' && t.id === 82 && t.sano === false);
      programar([new File([bytes], 'propio.bin')]);
      ${esperarHasta('otro.textos.some((t) => t.tipo === "salida" && t.nombre === "propio.bin")')}
      const salida = otro.textos.find((t) => t.tipo === 'salida' && t.nombre === 'propio.bin');
      return sano && roto && aviso && salida.huella === huella;`),
  },
  {
    paso: 9,
    que: 'muestra la foto que llegó, la deja guardar con su nombre y la recuerda en localStorage con una miniatura',
    codigo: conOtro('Laptop de prueba 9', `
      if (!(await conectarOtro())) return false;
      const lienzo = new OffscreenCanvas(320, 200);
      const pincel = lienzo.getContext('2d');
      pincel.fillStyle = '#53d3ff';
      pincel.fillRect(0, 0, 320, 200);
      const foto = new Uint8Array(await (await lienzo.convertToBlob({ type: 'image/png' })).arrayBuffer());
      mandarDelOtro(91, 'cielo.png', 'image/png', foto);
      ${esperarHasta("estadoDe('cielo.png') === 'Llegó'")}
      const leer = () => JSON.parse(localStorage.getItem('altoque:historial') ?? '[]');
      ${esperarHasta("leer().some((v) => v.nombre === 'cielo.png')")}
      const recordado = leer().find((v) => v.nombre === 'cielo.png');
      const guardar = document.querySelector('#guardar');
      const vista = document.querySelector('#vista img');
      return vista?.src.startsWith('blob:') && vista.alt === 'cielo.png'
        && !guardar.hidden && guardar.download === 'cielo.png' && guardar.href.startsWith('blob:')
        && fila('cielo.png').querySelector('.mini img')?.src.startsWith('blob:')
        && recordado.miniatura?.startsWith('data:image/jpeg') && recordado.peso === foto.length && recordado.estado === 'llego'
        && leer().some((v) => v.nombre === 'ceviche.jpg')
        && leerHistorial().length === leer().length;`),
  },
  {
    paso: 10,
    que: 'si se corta la conexión, lo que salía vuelve a «Programado» y lo que llegaba queda «Perdido»',
    codigo: conOtro('Laptop de prueba 10', `
      if (!(await conectarOtro())) return false;
      mandarDelOtro(101, 'a-medias.bin', '', patron(40_000), { orden: [0] });
      ${esperarHasta("/En vuelo/.test(estadoDe('a-medias.bin') ?? '')")}
      programar([new File([patron(3_000_000)], 'grande.bin')]);
      ${esperarHasta('otro.trozos.length > 2')}
      otro.pc.close();
      ${esperarHasta("document.querySelector('#conexion').textContent === 'Sin conexión' && estadoDe('grande.bin') === 'Programado'", 6000)}
      return document.querySelector('#conexion').textContent === 'Sin conexión'
        && estadoDe('grande.bin') === 'Programado' && estadoDe('a-medias.bin') === 'Perdido'
        && !document.querySelector('#sin-conexion').hidden && document.querySelector('#con-conexion').hidden
        && estado.canal === null && estado.llegadas.size === 0;`),
  },
];
