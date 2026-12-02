// Pruebas del Grabador de pantalla y cámara (Cabina), una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright:
// abre la página con el app.js tal como queda después de cada paso y evalúa cada prueba
// en ella. Corren en orden, en la misma página.
// Sin cámara ni pantalla de verdad: las pruebas cambian getDisplayMedia y getUserMedia
// por canvas pintados de un color, convertidos en MediaStream con captureStream.

/** Espera hasta que la condición se cumpla (o pase el tiempo) */
const esperarHasta = (condicion, ms = 6000) => `await (async () => {
  const fin = Date.now() + ${ms};
  while (!(${condicion}) && Date.now() < fin) await new Promise((listo) => setTimeout(listo, 30));
})()`;
const pausa = (ms) => `await new Promise((listo) => setTimeout(listo, ${ms}))`;

/** Un MediaStream de un solo color, como si fuera una cámara o una pantalla */
const colorEnVivo = `const colorEnVivo = (color, ancho, alto) => {
  const c = document.createElement('canvas');
  c.width = ancho; c.height = alto;
  const g = c.getContext('2d');
  const pintar = () => { g.fillStyle = color; g.fillRect(0, 0, ancho, alto); };
  pintar();
  const id = setInterval(pintar, 40);
  const flujo = c.captureStream(30);
  flujo.getVideoTracks()[0].addEventListener('ended', () => clearInterval(id));
  return flujo;
};`;

export const pruebas = [
  {
    paso: 1,
    que: 'una Fuente que se suelta con using, y la pantalla y la cara de ejemplo en marcha',
    codigo: `(async () => {
      ${esperarHasta('estado.pantalla?.lista && estado.camara?.lista')};
      const c = document.createElement('canvas');
      c.getContext('2d').fillRect(0, 0, 1, 1);
      const prueba = new Fuente(c.captureStream(), 'prueba');
      {
        using soltar = prueba;
      }
      return prueba.flujo.getTracks()[0].readyState === 'ended'
        && estado.pantalla.flujo.getVideoTracks()[0].readyState === 'live'
        && estado.pantalla.video.videoWidth === 1280 && estado.camara.video.videoWidth === 440
        && estado.pantalla.ejemplo === true && alTic.size >= 2
        && document.querySelector('#pantalla-nombre').textContent.includes('ejemplo');
    })()`,
  },
  {
    paso: 2,
    que: 'elegir otra pantalla suelta la anterior; cancelar no cambia nada; al dejar de compartir vuelve la de ejemplo',
    codigo: `(async () => {
      ${colorEnVivo}
      const original = navigator.mediaDevices.getDisplayMedia;
      const flujo = colorEnVivo('#00f', 800, 600);
      const antes = estado.pantalla;
      navigator.mediaDevices.getDisplayMedia = async () => flujo;
      await elegirPantalla();
      const cambio = estado.pantalla.flujo === flujo && antes.flujo.getTracks()[0].readyState === 'ended';
      navigator.mediaDevices.getDisplayMedia = async () => { throw new DOMException('no', 'NotAllowedError'); };
      await elegirPantalla();
      const sigue = estado.pantalla.flujo === flujo && document.querySelector('#estado').textContent.includes('Cancelaste');
      flujo.getVideoTracks()[0].dispatchEvent(new Event('ended'));
      ${esperarHasta('estado.pantalla.ejemplo && estado.pantalla.lista')};
      navigator.mediaDevices.getDisplayMedia = original;
      const camaraOriginal = navigator.mediaDevices.getUserMedia;
      navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('no', 'NotFoundError'); };
      await elegirCamara();
      navigator.mediaDevices.getUserMedia = camaraOriginal;
      return cambio && sigue && estado.pantalla.ejemplo === true && flujo.getTracks()[0].readyState === 'ended'
        && estado.camara.ejemplo === true && document.querySelector('#estado').textContent.includes('No encontramos una cámara');
    })()`,
  },
  {
    paso: 3,
    que: 'la pantalla entra entera en el lienzo, y tu cara va encima, redonda o cuadrada',
    codigo: `(async () => {
      ${colorEnVivo}
      const medidas = encajar(1000, 1000, 1280, 720);
      const encaja = medidas.x === 280 && medidas.alto === 720 && encajar(1920, 1080, 1280, 720).ancho === 1280;
      const pantallaAntes = estado.pantalla;
      const camaraAntes = estado.camara;
      estado.pantalla = new Fuente(colorEnVivo('#0000ff', 800, 600), 'azul');
      estado.camara = new Fuente(colorEnVivo('#ff0000', 300, 300), 'roja');
      ${esperarHasta('estado.pantalla.lista && estado.camara.lista')};
      ${pausa(200)};
      const color = (x, y) => [...ctx.getImageData(x, y, 1, 1).data];
      const azul = ([r, g, b]) => b > 180 && r < 60;
      const rojo = ([r, g, b]) => r > 180 && b < 60;
      const { x, y, lado } = recuadroCara();
      const centro = color(x + lado / 2, y + lado / 2);
      const borde = color(40, 360);
      estado.cara.forma = 'circulo';
      ${pausa(150)};
      const esquinaCirculo = color(x + lado * 0.08, y + lado * 0.08);
      estado.cara.forma = 'cuadrado';
      ${pausa(150)};
      const esquinaCuadrado = color(x + lado * 0.08, y + lado * 0.08);
      estado.cara.forma = 'circulo';
      estado.pantalla[Symbol.dispose]();
      estado.camara[Symbol.dispose]();
      estado.pantalla = pantallaAntes;
      estado.camara = camaraAntes;
      return encaja && rojo(centro) && azul(color(640, 100)) && borde[2] < 40 && azul(esquinaCirculo) && rojo(esquinaCuadrado);
    })()`,
  },
  {
    paso: 4,
    que: 'arrastrar la cara con el puntero, sin que se salga, y moverla con el teclado',
    codigo: `(async () => {
      const capturar = lienzo.setPointerCapture;
      lienzo.setPointerCapture = () => {};
      const caja = lienzo.getBoundingClientRect();
      const escala = caja.width / lienzo.width;
      const enPagina = (x, y) => ({ clientX: caja.left + x * escala, clientY: caja.top + y * escala, pointerId: 1, bubbles: true });
      estado.cara.x = 0.5;
      estado.cara.y = 0.5;
      lienzo.dispatchEvent(new PointerEvent('pointerdown', enPagina(640 + 20, 360 + 10)));
      lienzo.dispatchEvent(new PointerEvent('pointermove', enPagina(640 + 20 - 128, 360 + 10 + 72)));
      const movida = Math.abs(estado.cara.x - 0.4) < 0.001 && Math.abs(estado.cara.y - 0.6) < 0.001;
      lienzo.dispatchEvent(new PointerEvent('pointermove', enPagina(-500, -500)));
      const medio = (estado.cara.tam * 720) / 2;
      const quieta = Math.abs(estado.cara.x - medio / 1280) < 0.001 && Math.abs(estado.cara.y - medio / 720) < 0.001;
      lienzo.dispatchEvent(new PointerEvent('pointerup', enPagina(0, 0)));
      lienzo.dispatchEvent(new PointerEvent('pointermove', enPagina(640, 360)));
      const suelta = Math.abs(estado.cara.x - medio / 1280) < 0.001;
      lienzo.setPointerCapture = capturar;
      const boton = document.querySelector('#mover-cara');
      estado.cara.x = 0.5;
      estado.cara.y = 0.5;
      boton.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      boton.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', shiftKey: true, bubbles: true }));
      const teclado = Math.abs(estado.cara.x - 0.52) < 0.001 && Math.abs(estado.cara.y - 0.4) < 0.001;
      boton.click();
      const esquina = Math.abs(estado.cara.x - medio / 1280) < 0.001 && Math.abs(estado.cara.y - (1 - medio / 720)) < 0.001;
      boton.click();
      boton.click();
      boton.click();
      return movida && quieta && suelta && teclado && esquina && estado.cara.x > 0.8 && estado.cara.y > 0.7;
    })()`,
  },
  {
    paso: 5,
    que: 'el micrófono enciende las barras del nivel y se suma a la grabación; al apagarlo se suelta',
    codigo: `(async () => {
      const sonido = new AudioContext();
      const tono = sonido.createOscillator();
      const salida = sonido.createMediaStreamDestination();
      tono.connect(salida);
      tono.start();
      const original = navigator.mediaDevices.getUserMedia;
      navigator.mediaDevices.getUserMedia = async () => salida.stream;
      const interruptor = document.querySelector('#usar-micro');
      const sinNada = pistasDeAudio().length === 0;
      interruptor.click();
      ${esperarHasta("document.querySelectorAll('#nivel i.on').length >= 8", 4000)};
      const barras = document.querySelectorAll('#nivel i.on').length;
      const pistas = pistasDeAudio();
      interruptor.click();
      ${pausa(100)};
      navigator.mediaDevices.getUserMedia = original;
      const apagado = estado.microfono === null && salida.stream.getAudioTracks()[0].readyState === 'ended'
        && document.querySelectorAll('#nivel i.on').length === 0;
      tono.stop();
      sonido.close();
      pistas.forEach((pista) => pista.stop());
      return sinNada && barras >= 8 && pistas.length === 1 && pistas[0].kind === 'audio' && apagado
        && document.querySelector('#usar-audio').disabled;
    })()`,
  },
  {
    paso: 6,
    que: 'la cuenta regresiva enciende un foco por segundo, y al cancelarla se apagan todos',
    codigo: `(async () => {
      const control = new AbortController();
      const cuenta = cuentaRegresiva(control.signal);
      ${pausa(1300)};
      const encendidos = document.querySelectorAll('#focos > span.on').length;
      control.abort();
      let cancelada = false;
      try { await cuenta; } catch (error) { cancelada = error.name === 'AbortError'; }
      const rapida = new AbortController();
      const inicio = performance.now();
      await cuentaRegresiva(rapida.signal);
      const tardo = performance.now() - inicio;
      return encendidos === 2 && cancelada && document.querySelectorAll('#focos > span.on').length === 0
        && tardo > 2900 && tardo < 3600;
    })()`,
  },
  {
    paso: 7,
    que: 'MediaRecorder graba el lienzo, la pausa detiene el reloj, y al detener todo se suelta',
    codigo: `(async () => {
      const antes = alTic.size;
      const grabando = grabar();
      ${pausa(1300)};
      const enVivo = grabadora?.state === 'recording' && !document.querySelector('#etiqueta').hidden
        && document.querySelector('#reloj').textContent === '00:00:01' && alTic.size > antes;
      pausar();
      const pausada = grabadora.state === 'paused' && document.querySelector('#etiqueta-texto').textContent === 'EN PAUSA';
      const t = transcurrido();
      ${pausa(400)};
      const quieto = transcurrido() === t;
      pausar();
      ${pausa(900)};
      grabadora.stop();
      const archivo = await grabando;
      return enVivo && pausada && quieto && archivo.size > 1000 && archivo.type.startsWith('video/')
        && grabadora === null && document.querySelector('#etiqueta').hidden && alTic.size === antes
        && transcurrido() > 2000 && transcurrido() < 2600 && describir('video/webm;codecs=vp9,opus') === 'webm VP9';
    })()`,
  },
  {
    paso: 8,
    que: 'cada grabación deja una tira con 4 fotos y su archivo; descartarla le pone el sello, y se puede recuperar',
    codigo: `(async () => {
      const antes = document.querySelectorAll('#lista-tiras li').length;
      const grabando = grabar();
      ${pausa(2300)};
      const viva = document.querySelector('#lista-tiras li.grabando');
      const fotosEnVivo = viva ? viva.querySelectorAll('.cuadro img').length : 0;
      grabadora.stop();
      await grabando;
      const li = document.querySelector('#lista-tiras li');
      const enlace = li.querySelector('a[download]');
      const lista = document.querySelectorAll('#lista-tiras li').length === antes + 1 && !li.classList.contains('grabando')
        && li.querySelectorAll('.cuadro img').length >= 3 && /^cabina-toma-\\d+\\.(webm|mp4)$/.test(enlace.download);
      const archivo = await (await fetch(enlace.href)).blob();
      li.querySelector('.quitar').click();
      const descartada = li.classList.contains('descartada') && li.querySelector('.sello') !== null && enlace.hidden;
      li.querySelector('.recuperar').click();
      const recuperada = !li.classList.contains('descartada') && li.querySelector('.sello') === null && !enlace.hidden;
      const prueba = Object.create(Tira.prototype);
      prueba.cuadros = [...'abcdefghij'];
      return fotosEnVivo >= 2 && lista && archivo.size > 1000 && descartada && recuperada
        && prueba.elegidos().join('') === 'adgj' && document.querySelector('#sin-tiras').hidden;
    })()`,
  },
  {
    paso: 9,
    que: 'la barra espaciadora pausa, Esc detiene, el título cuenta el tiempo y cerrar pregunta si hay tiras sin descargar',
    codigo: `(async () => {
      const grabando = grabar();
      ${pausa(400)};
      const titulo = document.title.includes('Grabando');
      dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
      const pausada = grabadora.state === 'paused';
      ${pausa(100)};
      const tituloPausa = document.title.startsWith('En pausa');
      dispatchEvent(new KeyboardEvent('keydown', { key: ' ' }));
      const sigue = grabadora.state === 'recording';
      dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      const detenida = grabadora === null || grabadora.state === 'inactive';
      if (!detenida) grabadora.stop();   // sin los atajos, igual hay que terminarla
      await grabando;
      ${pausa(100)};
      const cerrar = () => {
        const evento = new Event('beforeunload', { cancelable: true });
        dispatchEvent(evento);
        return evento.defaultPrevented;
      };
      const pregunta = cerrar();
      for (const tira of tiras) tira.descargada = true;
      const noPregunta = !cerrar();
      return titulo && pausada && tituloPausa && sigue && detenida && grabadora === null && pregunta && noPregunta
        && document.title === 'Cabina · Grabador de pantalla y cámara';
    })()`,
  },
];
