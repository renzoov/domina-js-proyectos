// Pruebas de la Bóveda de secretos (Cielo de bits), una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright:
// abre la página con el app.js tal como queda después de cada paso y evalúa cada prueba
// en ella. Corren en orden, en la misma página.

/** Espera hasta que la condición se cumpla (o pase el tiempo) */
const esperarHasta = (condicion, ms = 15000) => `await (async () => {
  const fin = Date.now() + ${ms};
  while (!(${condicion}) && Date.now() < fin) await new Promise((listo) => setTimeout(listo, 30));
})()`;

export const pruebas = [
  {
    paso: 1,
    que: 'getRandomValues da letras al azar, sin preferir ninguna, y las opciones arman otra clave',
    codigo: `(() => {
      const vistos = new Set(Array.from({ length: 3000 }, () => azar(10)));
      const rango = vistos.size === 10 && [...vistos].every((n) => n >= 0 && n < 10);
      estado.parecidas = true;
      const sinParecidas = alfabeto();
      estado.parecidas = false;
      const largo = document.querySelector('#largo');
      largo.value = 20;
      largo.dispatchEvent(new Event('input'));
      const veinte = estado.clave.length === 20 && document.querySelector('#clave').textContent === estado.clave
        && document.querySelector('#largo-valor').textContent === '20';
      largo.value = 16;
      largo.dispatchEvent(new Event('input'));
      return rango && veinte && !/[Il1O0o]/.test(sinParecidas) && alfabeto().length === 78 && generarLetras(5, 'a') === 'aaaaa' && estado.clave.length === 16;
    })()`,
  },
  {
    paso: 2,
    que: 'los bits de la clave, el tiempo para romperla y la comparación con 8 minúsculas',
    codigo: `(() => {
      const bits = Math.abs(entropia.letras() - 16 * Math.log2(78)) < 1e-9 && Math.abs(estado.bits - 16 * Math.log2(78)) < 1e-9;
      const tiempos = tiempoParaRomper(10) === 'menos de un segundo' && tiempoParaRomper(38) === '2 minutos'
        && tiempoParaRomper(60) === '18 años' && tiempoParaRomper(128) === 'más de un billón de años';
      return bits && tiempos && document.querySelector('#bits').textContent === '101' && document.querySelector('#nivel').textContent === 'muy fuerte'
        && document.querySelector('#comparar').textContent === '38 bits · 1 minuto';
    })()`,
  },
  {
    paso: 3,
    que: 'el cielo: una estrella por bit, la misma clave da el mismo cielo, y la constelación une las letras',
    codigo: `(() => {
      const a = sembrar(7);
      const b = sembrar(7);
      const igual = a() === b() && a() === b();
      const semillas = semillaDe('abc') === semillaDe('abc') && semillaDe('abc') !== semillaDe('abd');
      const total = document.querySelectorAll('#estrellas i').length + document.querySelectorAll('#nombres b').length;
      const linea = document.querySelector('#constelacion polyline')?.getAttribute('points').split(' ').length;
      return igual && semillas && total === 101 && document.querySelectorAll('#nombres b').length === 16 && linea === 16
        && document.querySelector('#leyenda').textContent.includes('101 en este cielo') && document.querySelectorAll('#mini i').length === 38;
    })()`,
  },
  {
    paso: 4,
    que: 'claves de palabras: seis palabras de la lista y dos números, 54,6 bits',
    codigo: `(() => {
      const radio = document.querySelector('input[name="modo"][value="palabras"]');
      radio.checked = true;
      radio.dispatchEvent(new Event('change'));
      const partes = estado.clave.split('-');
      const frase = PALABRAS.length === 256 && new Set(PALABRAS).size === 256 && partes.length === 7
        && partes.slice(0, 6).every((p) => PALABRAS.includes(p)) && /^\\d\\d$/.test(partes[6]);
      const pantalla = Math.abs(estado.bits - (48 + Math.log2(100))) < 1e-9 && document.querySelector('#chips').disabled
        && document.querySelector('#largo').max === '10' && document.querySelector('#titulo-largo').textContent === 'Palabras'
        && document.querySelectorAll('#nombres b').length === 7;
      const letras = document.querySelector('input[name="modo"][value="letras"]');
      letras.checked = true;
      letras.dispatchEvent(new Event('change'));
      return frase && pantalla && estado.modo === 'letras' && estado.clave.length === 16 && !document.querySelector('#chips').disabled;
    })()`,
  },
  {
    paso: 5,
    que: 'las últimas 12 claves, la actual en un círculo, y tocar una la vuelve a usar',
    codigo: `(() => {
      const antes = historial.cuenta;
      for (let i = 0; i < 14; i++) document.querySelector('#otra').click();
      const doce = historial.claves.length === 12 && document.querySelectorAll('#historial button').length === 12 && historial.cuenta === antes + 14;
      const ultima = document.querySelector('#historial button[aria-current]')?.dataset.i === '11';
      const tercera = historial.claves[2].clave;
      document.querySelector('#historial button[data-i="2"]').click();
      return doce && ultima && estado.clave === tercera && document.querySelector('#clave').textContent === tercera
        && document.querySelector('#historial button[data-i="2"]').hasAttribute('aria-current') && localStorage.length === 0;
    })()`,
  },
  {
    paso: 6,
    que: 'copiar con la cuenta regresiva, y borrar el portapapeles después',
    codigo: `(async () => {
      const escritos = [];
      navigator.clipboard.writeText = async (texto) => { escritos.push(texto); };
      document.hasFocus = () => true;
      document.querySelector('#copiar-clave').click();
      await new Promise((listo) => setTimeout(listo, 60));
      const aviso = document.querySelector('#aviso');
      const cuenta = !aviso.hidden && aviso.textContent.includes('Contraseña copiada') && aviso.textContent.includes('0:30') && escritos[0] === estado.clave;
      clearInterval(portapapeles.reloj);
      portapapeles.quedan = 0;
      await borrarPortapapeles();
      return cuenta && escritos.at(-1) === '' && aviso.textContent.includes('se borró');
    })()`,
  },
  {
    paso: 7,
    que: 'el mensaje en bytes con TextEncoder, el paquete, y base64url con y sin toBase64',
    codigo: `(() => {
      const bytes = new Uint8Array([0, 255, 62, 63, 250, 1, 128]);
      const texto64 = aBase64(bytes);
      const ida = /^[A-Za-z0-9_-]+$/.test(texto64) && desdeBase64(texto64).join() === bytes.join();
      // El plan B: sin toBase64 ni fromBase64, como en un navegador que todavía no los tiene
      const proto = Object.getOwnPropertyDescriptor(Uint8Array.prototype, 'toBase64');
      const desde = Object.getOwnPropertyDescriptor(Uint8Array, 'fromBase64');
      if (proto) delete Uint8Array.prototype.toBase64;
      if (desde) delete Uint8Array.fromBase64;
      const planB = aBase64(bytes) === texto64 && desdeBase64(texto64).join() === bytes.join();
      if (proto) Object.defineProperty(Uint8Array.prototype, 'toBase64', proto);
      if (desde) Object.defineProperty(Uint8Array, 'fromBase64', desde);
      const paquete = empaquetar('ñandú', new Uint8Array([9, 8]));
      const { texto, foto } = desempaquetar(paquete);
      return ida && planB && paquete.length === 4 + 7 + 2 && texto === 'ñandú' && foto.join() === '9,8'
        && desempaquetar(empaquetar('hola')).foto === null && document.querySelector('#tamano').textContent.includes('126 bytes (124 letras)');
    })()`,
  },
  {
    paso: 8,
    que: 'la foto reducida con un canvas a 480 píxeles, de ejemplo o propia',
    codigo: `(async () => {
      ${esperarHasta('estado.foto', 4000)};
      if (!estado.foto) return false;
      const jpeg = estado.foto.bytes[0] === 0xff && estado.foto.bytes[1] === 0xd8;
      const lienzo = document.createElement('canvas');
      lienzo.width = 1600;
      lienzo.height = 900;
      lienzo.getContext('2d').fillRect(0, 0, 40, 40);
      const grande = await new Promise((listo) => lienzo.toBlob(listo, 'image/png'));
      const chica = await createImageBitmap(new Blob([await reducirFoto(grande)], { type: 'image/jpeg' }));
      const medida = chica.width === 480 && chica.height === 270;
      document.querySelector('#quitar-foto').click();
      const quitada = estado.foto === null && document.querySelector('#foto').hidden;
      await elegirEjemplo(1);
      return jpeg && medida && quitada && !document.querySelector('#foto').hidden
        && document.querySelector('.ejemplo[data-ejemplo="1"]').getAttribute('aria-pressed') === 'true'
        && document.querySelector('#tamano').textContent.includes('y la foto');
    })()`,
  },
  {
    paso: 9,
    que: 'PBKDF2 y AES-GCM: el enlace lleva la sal, el IV y el cifrado después del #',
    codigo: `(async () => {
      const fragmento = await cifrar(empaquetar('hola'), 'clave');
      const partes = fragmento.split('.');
      const forma = partes.length === 4 && partes[0] === 'v1' && desdeBase64(partes[1]).length === 16
        && desdeBase64(partes[2]).length === 12 && desdeBase64(partes[3]).length === 8 + 16;
      const otraVez = await cifrar(empaquetar('hola'), 'clave');
      const llave = await derivarLlave('x', new Uint8Array(16));
      document.querySelector('#cifrar').click();
      ${esperarHasta('estado.enlace')};
      return forma && otraVez !== fragmento && llave.algorithm.name === 'AES-GCM' && llave.algorithm.length === 256 && !llave.extractable
        && estado.enlace.startsWith(location.href.split('#')[0] + '#v1.') && !document.querySelector('#copiar-enlace').disabled
        && document.querySelector('#enlace .fragmento').textContent.startsWith('#v1.');
    })()`,
  },
  {
    paso: 10,
    que: 'abrir un enlace: la contraseña correcta muestra el texto y la foto, otra no muestra nada',
    codigo: `(async () => {
      const fragmento = await cifrar(empaquetar('secreto', new Uint8Array([0xff, 0xd8, 1])), 'luna');
      const recibido = leerEnlace('https://boveda.ejemplo/#' + fragmento);
      const bytes = await descifrar(recibido, 'luna');
      let falla = false;
      try { await descifrar(recibido, 'sol'); } catch (error) { falla = error.name === 'OperationError'; }
      const malos = leerEnlace('https://x/#v2.a.b.c') === null && leerEnlace('https://x/#hola') === null;
      const pegar = document.querySelector('#pegar');
      pegar.value = 'https://boveda.ejemplo/#' + fragmento;
      pegar.dispatchEvent(new Event('input'));
      const vista = !document.querySelector('#seccion-abrir').hidden && document.querySelector('#seccion-crear').hidden
        && document.querySelector('[data-vista="abrir"]').getAttribute('aria-current') === 'page';
      document.querySelector('#clave-abrir').value = 'sol';
      document.querySelector('#form-abrir').requestSubmit();
      ${esperarHasta("!document.querySelector('#error-abrir').hidden")};
      const error = document.querySelector('#error-abrir').textContent.includes('no es la contraseña') && document.querySelector('#abierto').hidden;
      document.querySelector('#clave-abrir').value = 'luna';
      document.querySelector('#form-abrir').requestSubmit();
      ${esperarHasta("!document.querySelector('#abierto').hidden")};
      const abierto = document.querySelector('#abierto-texto').textContent === 'secreto' && !document.querySelector('#abierto-foto').hidden
        && document.querySelector('#error-abrir').hidden;
      document.querySelector('[data-vista="crear"]').click();
      return desempaquetar(bytes).texto === 'secreto' && falla && malos && vista && error && abierto && !document.querySelector('#seccion-crear').hidden;
    })()`,
  },
];
