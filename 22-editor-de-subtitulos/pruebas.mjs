// Pruebas del Editor de subtítulos (Globo), una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright:
// abre la página con el app.js tal como queda después de cada paso y evalúa cada prueba
// en ella. Corren en orden, en la misma página, con el video y los subtítulos de ejemplo.

/** Espera hasta que la condición se cumpla (o pase el tiempo) */
const esperarHasta = (condicion, ms = 6000) => `await (async () => {
  const fin = Date.now() + ${ms};
  while (!(${condicion}) && Date.now() < fin) await new Promise((listo) => setTimeout(listo, 30));
})()`;
const pausa = (ms) => `await new Promise((listo) => setTimeout(listo, ${ms}))`;

export const pruebas = [
  {
    paso: 1,
    que: 'los tiempos se escriben y se leen; la lista muestra los 7, con el 4 y el 5 cruzados',
    codigo: `(() => {
      const tiempos = formatoVTT(12.2) === '00:00:12.200' && formatoVTT(3725.5) === '01:02:05.500'
        && formatoCorto(12.24) === '0:12,2' && leerTiempo('0:12,5') === 12.5 && leerTiempo('00:01:02.250') === 62.25
        && leerTiempo('12') === 12 && leerTiempo('1,2:3') === null && leerTiempo('hola') === null;
      const vinetas = [...document.querySelectorAll('#lista .vineta')];
      const cruzan = vinetas.filter((v) => !v.querySelector('em').hidden).map((v) => v.querySelector('.n').textContent).join();
      const segundo = estado.subs[1];
      vinetas[1].click();
      const elegida = estado.elegido === segundo && vinetas[1].getAttribute('aria-current') === 'true'
        && vinetas[4].getAttribute('aria-current') === 'false';
      vinetas[4].click();
      return tiempos && vinetas.length === 7 && cruzan === '4,5' && elegida && estado.elegido === estado.subs[4]
        && Math.round(estado.subs[4].letrasPorSegundo) === 15 && estado.subs[2].plano === 'Dicen que el mate de coca lo arregla todo.'
        && document.querySelector('#cuenta').textContent === '7 subtítulos';
    })()`,
  },
  {
    paso: 2,
    que: 'una pista con un VTTCue por subtítulo, y encima del video los que tocan, con su negrita',
    codigo: `(async () => {
      ${esperarHasta('video.readyState >= 1')};
      irA(12.3);
      ${esperarHasta("document.querySelectorAll('#encima p').length === 2 && !video.seeking")};
      const lineas = document.querySelectorAll('#encima p');
      const negrita = lineas.length === 2 && lineas[1].querySelector('b')?.textContent === 'por fin'
        && lineas[1].classList.contains('elegido') && lineas[0].classList.contains('cruzado');
      const sincronizada = pista.mode === 'hidden' && pista.cues.length === 7 && cues.get(estado.subs[0]).startTime === 1.2;
      const sub = estado.subs[0];
      const antes = sub.texto;
      sub.texto = 'Hola <i>gente</i>';
      pintar();
      const cambia = cues.get(sub).text === 'Hola <i>gente</i>';
      sub.texto = antes;
      pintar();
      return negrita && sincronizada && cambia && estado.duracion === 24;
    })()`,
  },
  {
    paso: 3,
    que: 'un globo por subtítulo (el 5 abajo, porque se cruza), el rayado donde se pisan, y un clic que lleva el video',
    codigo: `(async () => {
      const lista = [...document.querySelectorAll('#globos .globo')];
      const zonas = document.querySelectorAll('#zonas .zona');
      const cinco = lista[4];
      const bien = lista.length === 7 && cinco.classList.contains('elegido') && cinco.classList.contains('fila-2')
        && cinco.classList.contains('cruzado') && !lista[2].classList.contains('cruzado')
        && Math.abs(parseFloat(cinco.style.width) - 2.7 * linea.pxPorSegundo) < 0.5
        && zonas.length === 1 && Math.abs(parseFloat(zonas[0].style.width) - 0.2 * linea.pxPorSegundo) < 0.5
        && document.querySelectorAll('#regla span').length >= 6;
      const caja = pistaAncho.getBoundingClientRect();
      document.querySelector('#regla').dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: caja.left + aX(5), clientY: caja.top + 5 }));
      ${esperarHasta('Math.abs(video.currentTime - 5) < 0.05 && !video.seeking')};
      const salta = Math.abs(video.currentTime - 5) < 0.05;
      lista[0].click();
      const elige = estado.elegido === estado.subs[0] && Math.abs(video.currentTime - 1.2) < 0.01 && lista[0].classList.contains('elegido');
      elegir(estado.subs[4]);
      irA(12.3);
      return bien && salta && elige;
    })()`,
  },
  {
    paso: 4,
    que: 'las miniaturas salen del video, y la onda se dibuja con los picos del sonido',
    codigo: `(async () => {
      ${esperarHasta('cuadros.length === 24', 12000)};
      const picos = leerPicos('0hz');
      const lee = picos.length === 3 && picos[0] === 0 && picos[2] === 1 && Math.abs(picos[1] - 17 / 35) < 1e-6;
      const sonido = new OfflineAudioContext(2, 48000, 48000).createBuffer(2, 48000, 48000);
      sonido.getChannelData(0)[100] = 0.5;
      sonido.getChannelData(1)[960 * 10 + 5] = -0.25;
      const p = picosDe(sonido);
      const calcula = p.length === 50 && p[0] === 1 && p[10] === 0.5 && p[1] === 0;
      const lienzo = document.querySelector('#onda');
      const datos = lienzo.getContext('2d').getImageData(0, 0, lienzo.width, lienzo.height).data;
      let pintados = 0;
      for (let i = 3; i < datos.length; i += 4) if (datos[i]) pintados++;
      return lee && calcula && estado.picos.length === 1200 && pintados > 1000 && cuadros[0].lienzo.width === 128;
    })()`,
  },
  {
    paso: 5,
    que: 'arrastrar un globo lo mueve y se pega al vecino; su borde lo estira, nunca a menos de 0,3 s; las flechas también',
    codigo: `(async () => {
      const capturar = Element.prototype.setPointerCapture;
      Element.prototype.setPointerCapture = () => {};
      try {
        const px = linea.pxPorSegundo;
        const sub = estado.subs[5];
        const globo = globos.get(sub);
        const arrastrar = (desde, hasta, en = globo) => {
          const y = globo.getBoundingClientRect().top + 10;
          for (const [tipo, x] of [['pointerdown', desde], ['pointermove', hasta], ['pointerup', hasta]]) {
            en.dispatchEvent(new PointerEvent(tipo, { bubbles: true, clientX: x, clientY: y, pointerId: 7, button: 0, isPrimary: true }));
          }
        };
        let caja = globo.getBoundingClientRect();
        arrastrar(caja.left + 30, caja.left + 30 + px * 1.02);
        const mueve = sub.inicio === 16.5 && sub.fin === 19;
        caja = globo.getBoundingClientRect();
        arrastrar(caja.left + 30, caja.left + 30 - px * 0.35);
        const pega = sub.inicio === 16.1 && sub.fin === 18.6;
        caja = globo.getBoundingClientRect();
        arrastrar(caja.right - 2, caja.right - px * 5, globo.querySelector('.asa.fin'));
        const estira = sub.inicio === 16.1 && sub.fin === 16.4;
        caja = globo.getBoundingClientRect();
        arrastrar(caja.left + 30, caja.left + 32);
        const clic = sub.inicio === 16.1;
        globo.focus();
        globo.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
        const flecha = sub.inicio === 16.2 && sub.fin === 16.5 && document.activeElement === globo;
        sub.inicio = 15.5;
        sub.fin = 18;
        ordenar();
        elegir(estado.subs[4]);
        return mueve && pega && estira && clic && flecha;
      } finally {
        Element.prototype.setPointerCapture = capturar;
      }
    })()`,
  },
  {
    paso: 6,
    que: 'negrita y cursiva sobre lo elegido (o la palabra del cursor), Enter y pegar como texto, los tiempos a mano y los avisos',
    codigo: `(async () => {
      const ida = vttDeLetras(letrasDeVTT('Uno &amp; <b>dos</b>\\n<i>tres <b>cuatro</b></i>'))
        === 'Uno &amp; <b>dos</b>\\n<i>tres </i><b><i>cuatro</i></b>';
      const sub = estado.subs[0];
      const original = sub.texto;
      elegir(sub);
      const muestra = editor.textContent === original && !document.querySelector('#editor-lleno').hidden;
      editor.focus();
      seleccionar(13, 18);
      alternar('b');
      const negrita = sub.texto === 'Empezamos el <b>viaje</b> en la Plaza de Armas del Cusco.'
        && document.querySelector('#negrita').getAttribute('aria-pressed') === 'true';
      seleccionar(28, 28);
      alternar('i');
      seleccionar(13, 18);
      alternar('b');
      const cursiva = sub.texto === 'Empezamos el viaje en la <i>Plaza</i> de Armas del Cusco.';
      seleccionar(30, 30);
      editor.dispatchEvent(new InputEvent('beforeinput', { inputType: 'insertParagraph', bubbles: true, cancelable: true }));
      seleccionar(51, 51);
      const portapapeles = new DataTransfer();
      portapapeles.setData('text/plain', ' ¡Y <script>!');
      const pegar = new ClipboardEvent('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(pegar, 'clipboardData', { value: portapapeles });   // Firefox no lo toma del constructor
      editor.dispatchEvent(pegar);
      const escribe = sub.texto === 'Empezamos el viaje en la <i>Plaza</i>\\nde Armas del Cusco. ¡Y &lt;script&gt;!'
        && editor.querySelectorAll('br').length === 1 && !editor.querySelector('script');
      editor.blur();
      const fin = document.querySelector('#fin');
      fin.value = '0:01';
      fin.dispatchEvent(new Event('change'));
      const rechaza = fin.getAttribute('aria-invalid') === 'true' && sub.fin === 3.8;
      fin.value = '2,5';
      fin.dispatchEvent(new Event('change'));
      const avisos = document.querySelector('#avisos').textContent;
      const acepta = sub.fin === 2.5 && avisos.includes('muy rápido') && document.querySelector('#lps').className === 'muy-rapido';
      sub.texto = original;
      sub.fin = 3.8;
      elegir(estado.subs[4]);
      const cruce = document.querySelector('#avisos').textContent.includes('Empieza 0,2 s antes de que termine el 4');
      return ida && muestra && negrita && cursiva && escribe && rechaza && acepta && cruce;
    })()`,
  },
  {
    paso: 7,
    que: 'J, K y L cambian la velocidad; Enter crea uno donde está el video; I y O marcan; Supr borra; Dividir parte el texto',
    codigo: `(async () => {
      const tecla = (key, extra = {}) => document.body.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra }));
      document.activeElement?.blur();
      irA(22);
      ${esperarHasta('!video.seeking')};
      tecla('l');
      const uno = velocidad === 1;
      tecla('l');
      const dos = velocidad === 2 && video.playbackRate === 2;
      tecla('k');
      const quieto = velocidad === 0 && video.paused;
      tecla('j');
      const haciaAtras = velocidad === -1;
      ${pausa(400)};
      const retrocede = video.currentTime < 22 && video.currentTime > 21;
      tecla('k');
      irA(22.2);
      ${esperarHasta('!video.seeking')};
      tecla('Enter');
      const nuevo = estado.subs.length === 8 && estado.elegido.inicio === 22.2 && estado.elegido.fin === 24 && document.activeElement === editor;
      editor.blur();
      irA(23);
      ${esperarHasta('!video.seeking')};
      tecla('i');
      const marca = estado.elegido.inicio === 23;
      tecla('o');
      const avisa = estado.elegido.fin === 24 && document.querySelector('#estado').textContent.includes('mueve primero el comienzo');
      tecla('Delete');
      const borra = estado.subs.length === 7 && document.querySelector('#estado').textContent.includes('Borraste el subtítulo 8');
      irA(12.3);
      ${esperarHasta('!video.seeking')};
      tecla('ArrowRight', { shiftKey: true });
      const flecha = Math.abs(video.currentTime - 13.3) < 0.01;
      const segundo = estado.subs[1];
      const texto = segundo.texto;
      elegir(segundo);
      irA(0);
      ${esperarHasta('!video.seeking')};
      dividir();
      const parte = estado.subs.length === 8 && segundo.fin === 5.5 && estado.subs[2].inicio === 5.5 && estado.elegido === estado.subs[2]
        && segundo.plano + ' ' + estado.subs[2].plano === texto;
      estado.subs.splice(2, 1);
      segundo.fin = 6.9;
      segundo.texto = texto;
      elegir(estado.subs[4]);
      irA(12.3);
      return uno && dos && quieto && haciaAtras && retrocede && nuevo && marca && avisa && borra && flecha && parte;
    })()`,
  },
  {
    paso: 8,
    que: 'el .vtt sale bien escrito y se vuelve a leer igual; uno ajeno se limpia; lo hecho queda guardado',
    codigo: `(() => {
      const vtt = armarVTT();
      const escrito = vtt.startsWith('WEBVTT\\n\\n1\\n00:00:01.200 --> 00:00:03.800\\nEmpezamos el viaje en la Plaza de Armas del Cusco.\\n\\n2\\n')
        && vtt.includes('\\n\\n5\\n00:00:12.200 --> 00:00:14.900\\n¡Llegamos antes que la neblina, <b>por fin</b>!\\n\\n6\\n');
      const vuelta = leerVTT(vtt);
      const igual = vuelta.length === 7
        && vuelta.every((sub, i) => sub.inicio === estado.subs[i].inicio && sub.fin === estado.subs[i].fin && sub.texto === estado.subs[i].texto);
      const ajeno = leerVTT('WEBVTT - prueba\\r\\n\\r\\nNOTE una nota\\r\\n\\r\\nuno\\r\\n00:01.000 --> 00:03.500 align:start\\r\\nHola <u>gente</u> <c.rojo>linda</c>\\r\\n\\r\\n00:04.000 --> 00:02.000\\r\\nAl revés\\r\\n');
      const limpio = ajeno.length === 1 && ajeno[0].inicio === 1 && ajeno[0].fin === 3.5 && ajeno[0].texto === 'Hola gente linda'
        && leerVTT('hola') === null;
      const sub = estado.subs[0];
      const original = sub.texto;
      sub.texto = 'Guardado';
      pintar();
      const guardado = JSON.parse(localStorage.getItem('globo:ejemplo')).subtitulos[0][2] === 'Guardado';
      estado.subs = [];
      recuperar();
      const recupera = estado.subs.length === 7 && estado.subs[0].texto === 'Guardado' && estado.elegido === estado.subs[4];
      estado.subs[0].texto = original;
      pintar();
      return escrito && igual && limpio && guardado && recupera;
    })()`,
  },
];
