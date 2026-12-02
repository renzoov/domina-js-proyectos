// Pruebas del Auditor de accesibilidad (Radiografía), una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright:
// abre la página de ejemplo con el auditor.js tal como queda después de cada paso y evalúa
// cada prueba en ella. Corren en orden, en la misma página.

/** Espera hasta que la condición se cumpla (o pase el tiempo) */
const esperarHasta = (condicion, ms = 4000) => `await (async () => {
  const fin = Date.now() + ${ms};
  while (!(${condicion}) && Date.now() < fin) await new Promise((listo) => setTimeout(listo, 30));
})()`;

export const pruebas = [
  {
    paso: 1,
    que: 'el recorrido trae los elementos visibles en orden, entra en los Shadow DOM y salta el panel, lo escondido y los scripts',
    codigo: `(() => {
      const antes = [...recorrer()];
      const panel = document.createElement('div');
      panel.id = ID_PANEL;
      panel.innerHTML = '<p>del panel</p>';
      const escondido = document.createElement('p');
      escondido.hidden = true;
      escondido.textContent = 'no se ve';
      const conSombra = document.createElement('div');
      conSombra.attachShadow({ mode: 'open' }).innerHTML = '<span class="de-la-sombra">hola</span>';
      document.body.append(panel, escondido, conSombra);
      const despues = [...recorrer()];
      panel.remove();
      escondido.remove();
      conSombra.remove();
      return despues.length === antes.length + 2 && despues.includes(conSombra)
        && despues.some((e) => e.classList.contains('de-la-sombra'))
        && !despues.includes(panel) && !despues.includes(escondido) && !despues.some((e) => e.localName === 'script')
        && antes[0].localName === 'header' && antes.includes(document.querySelector('.meta'))
        && textosDe(document.querySelector('.meta')).length === 1 && textosDe(document.querySelector('.fotos')).length === 0
        && selectorDe(document.querySelector('.meta')) === 'p.meta'
        && selectorDe(document.querySelector('.portada img')) === 'figure.portada > img'
        && selectorDe(document.documentElement) === 'html';
    })()`,
  },
  {
    paso: 2,
    que: 'las reglas heredan de Regla, y auditar() encuentra las dos fotos sin alt, el botón y el campo sin nombre, el «clic aquí» y el idioma',
    codigo: `(() => {
      const hallazgos = auditar();
      const de = (id) => hallazgos.filter((h) => h.regla.id === id);
      const herencia = [ReglaAlt, ReglaNombre, ReglaEtiqueta, ReglaEnlaceVago, ReglaIdioma].every((R) => new R() instanceof Regla)
        && hallazgos.every((h) => h instanceof Hallazgo && h.regla instanceof Regla) && !(new Regla().aplica(document.body));
      const gravedades = hallazgos.map((h) => GRAVEDADES.indexOf(h.gravedad));
      const ordenados = gravedades.every((g, i) => i === 0 || g >= gravedades[i - 1]);
      return herencia && ordenados && de('alt').length === 2 && de('nombre').length === 1 && de('etiqueta').length === 1
        && de('vago').length === 1 && de('idioma').length === 1
        && de('alt')[0].clave === 'alt figure.portada > img' && de('nombre')[0].datos.sugerido === 'Buscar'
        && de('nombre')[0].titulo === 'Botón sin nombre' && de('vago')[0].datos.sugerido === 'Album de fotos'
        && de('idioma')[0].elemento === document.documentElement && de('etiqueta')[0].datos.placeholder === 'tu@correo.com'
        && nombreAccesible(document.querySelector('.buscar')) === '' && nombreAccesible(document.querySelector('.menu a')) === 'Destinos'
        && palabrasDe('machu-picchu.jpg') === 'Machu picchu' && estado.pasan > 5;
    })()`,
  },
  {
    paso: 3,
    que: 'el contraste se calcula como WCAG, el fondo sale de los padres, y la fecha gris y el botón amarillo no pasan',
    codigo: `(() => {
      const blanco = [255, 255, 255];
      const calculos = contraste([185, 185, 185], blanco).toFixed(2) === '1.96' && contraste([0, 0, 0], blanco).toFixed(0) === '21'
        && formatoRazon(1.9622) === '1,96 : 1' && hex([118, 118, 118]) === '#767676'
        && colorDe('rgb(10 20 30 / 50%)').slice(0, 3).join() === '10,20,30' && Math.abs(colorDe('rgb(10 20 30 / 50%)')[3] - 0.5) < 0.01
        && colorDe('hsl(0 0% 100%)').join() === '255,255,255,1' && mezclar([0, 0, 0, 0.5], blanco).slice(0, 3).join() === '127.5,127.5,127.5';
      const fondo = fondoDe(document.querySelector('.boletin input')).slice(0, 3).join() === '255,255,255'
        && fondoDe(document.querySelector('.boletin-titulo')).slice(0, 3).join() === '250,246,238';
      const hallazgos = auditar().filter((h) => h.regla.id === 'contraste');
      const [meta, boton] = hallazgos;
      return calculos && fondo && new ReglaContraste() instanceof Regla && hallazgos.length === 2
        && meta?.elemento === document.querySelector('.meta') && boton?.elemento === document.querySelector('.suscribir')
        && meta.titulo === 'Poco contraste: 1,96 : 1' && meta.datos.minimo === 4.5
        && contraste(meta.datos.sugerido, meta.datos.fondo) >= 4.5 && contraste(meta.datos.sugerido, meta.datos.fondo) < 4.8
        && meta.arreglo.startsWith('p.meta {') && meta.explicacion.includes('#b9b9b9');
    })()`,
  },
  {
    paso: 4,
    que: 'los títulos: de h1 a h3 falta un h2; en total, los nueve problemas, con los graves primero',
    codigo: `(() => {
      const hallazgos = auditar();
      const titulos = hallazgos.filter((h) => h.regla.id === 'titulos');
      const otraVez = auditar();
      const cuenta = (g) => hallazgos.filter((h) => h.gravedad === g).length;
      // Una página de prueba en un Shadow DOM: h2 → h4 falla, h2 → h3 → h2 no
      const caja = document.createElement('div');
      caja.attachShadow({ mode: 'open' }).innerHTML = '<h2>a</h2><h3>b</h3><h2>c</h2><h4>d</h4>';
      document.body.append(caja);
      const regla = new ReglaTitulos();
      regla.empezar();
      const resultados = [...caja.shadowRoot.children].map((t) => regla.revisar(t));
      caja.remove();
      return hallazgos.length === 9 && otraVez.length === 9 && titulos.length === 1
        && titulos[0].elemento === document.querySelector('.nota h3') && titulos[0].titulo === 'Título fuera de orden: h1 → h3'
        && titulos[0].arreglo === '<h2>Día 1: el Cusco a pie</h2>'
        && cuenta('grave') === 4 && cuenta('serio') === 3 && cuenta('leve') === 2
        && resultados.map((r) => (r ? r.datos.a : 0)).join() === '0,0,0,4';
    })()`,
  },
  {
    paso: 5,
    que: 'el panel se abre en un Shadow DOM con los nueve hallazgos y la cuenta, corre la página, y con Esc se cierra y la deja como estaba',
    codigo: `(async () => {
      ${esperarHasta("document.getElementById(ID_PANEL)?.shadowRoot && getComputedStyle(document.getElementById(ID_PANEL).shadowRoot.querySelector('.panel')).opacity === '1'")};
      const anfitrion = document.getElementById(ID_PANEL);
      const s = anfitrion?.shadowRoot;
      if (!s) return false;
      const filas = s.querySelectorAll('.fila');
      const cuentas = s.querySelector('#cuentas').textContent.replace(/\\s+/g, ' ').trim();
      const aislado = document.querySelectorAll('.fila').length === 0
        && getComputedStyle(s.querySelector('.marca')).fontFamily.includes('IBM Plex')
        && !getComputedStyle(document.querySelector('h1')).fontFamily.includes('IBM Plex');
      const corrida = document.documentElement.style.marginRight === Math.min(innerWidth / 2, 760) + 'px';
      const primera = filas[0]?.textContent.includes('Botón sin nombre') && filas[0].classList.contains('grave');
      s.querySelector('#revisar').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, composed: true }));
      const cerrado = !document.getElementById(ID_PANEL) && document.documentElement.style.marginRight === '';
      abrirAuditor();
      const otraVez = document.getElementById(ID_PANEL)?.shadowRoot.querySelectorAll('.fila').length === 9;
      return filas.length === 9 && cuentas === '4 graves 3 serios 2 leves' && aislado && corrida && primera && cerrado && otraVez
        && s.querySelector('#total').textContent === '9';
    })()`,
  },
  {
    paso: 6,
    que: 'la radiografía dibuja la página en chico, con una mancha por hallazgo y el recuadro de la parte que se ve',
    codigo: `(async () => {
      // El panel se dibuja de nuevo cuando llega su CSS: se espera a que la placa tenga el alto de la página
      ${esperarHasta("typeof rayos !== 'undefined' && rayos.manchas.length === 9 && Math.abs(parseFloat(document.getElementById(ID_PANEL).shadowRoot.querySelector('#placa').style.height) - document.documentElement.scrollHeight * rayos.escala) < 1")};
      const s = document.getElementById(ID_PANEL).shadowRoot;
      const placa = s.querySelector('#placa');
      const alto = parseFloat(placa.style.height);
      const ancho = parseFloat(placa.style.width);
      const dentro = rayos.manchas.every((m) => m.x >= 0 && m.x <= ancho && m.y >= 0 && m.y <= alto);
      const meta = rayos.manchas.find((m) => m.hallazgo.elemento === document.querySelector('.meta'));
      const r = document.querySelector('.meta').getBoundingClientRect();
      const lugar = Math.abs(meta.y - (r.top + scrollY + r.height / 2) * rayos.escala) < 2;
      scrollTo(0, 300);
      ${esperarHasta("Math.abs(parseFloat(document.getElementById(ID_PANEL).shadowRoot.querySelector('#ventana').style.top) - scrollY * rayos.escala) < 0.5 && scrollY > 0")};
      const ventana = s.querySelector('#ventana');
      const sigue = Math.abs(parseFloat(ventana.style.top) - scrollY * rayos.escala) < 0.5 && scrollY > 0
        && Math.abs(parseFloat(ventana.style.height) - innerHeight * rayos.escala) < 0.5;
      scrollTo(0, 0);
      return placa.width > 0 && Math.abs(alto - document.documentElement.scrollHeight * rayos.escala) < 1 && dentro && lugar && sigue
        && rayos.manchas.map((m) => m.n).join() === '1,2,3,4,5,6,7,8,9';
    })()`,
  },
  {
    paso: 7,
    que: 'elegir un hallazgo abre su detalle con el código en colores, enmarca el elemento en la página, y se filtra y se recorre con las flechas',
    codigo: `(async () => {
      const s = document.getElementById(ID_PANEL).shadowRoot;
      const meta = estado.hallazgos.find((h) => h.regla.id === 'contraste');
      s.querySelector('.fila[data-clave="' + CSS.escape(meta.clave) + '"]').click();
      const detalle = s.querySelector('#detalle');
      const abierto = estado.elegido === meta && !detalle.hidden && detalle.querySelector('h4').textContent === 'Poco contraste: 1,96 : 1'
        && detalle.querySelector('.c-etiqueta') && detalle.querySelector('.c-color') && detalle.querySelectorAll('.muestra').length === 2
        && s.querySelector('.fila[aria-current="true"]')?.dataset.clave === meta.clave;
      ${esperarHasta("(() => { const m = document.getElementById(ID_PANEL).shadowRoot.querySelector('#marco').getBoundingClientRect(); const r = document.querySelector('.meta').getBoundingClientRect(); return !document.getElementById(ID_PANEL).shadowRoot.querySelector('#marco').hidden && Math.abs(m.top - (r.top - 6)) < 2 && Math.abs(m.width - (r.width + 12)) < 2; })()")};
      const m = s.querySelector('#marco').getBoundingClientRect();
      const r = document.querySelector('.meta').getBoundingClientRect();
      const marco = !s.querySelector('#marco').hidden && Math.abs(m.top - (r.top - 6)) < 2 && Math.abs(m.width - (r.width + 12)) < 2;
      const colores = colorear('<img src="a.jpg">').includes('<span class="c-atributo">src</span>')
        && colorear('a { color: #fff; }').includes('<span class="c-propiedad">color</span>');
      s.querySelector('[data-filtro="leve"]').click();
      const leves = s.querySelectorAll('.fila').length === 2 && s.querySelector('[data-filtro="leve"]').getAttribute('aria-pressed') === 'true';
      s.querySelector('[data-filtro="todos"]').click();
      const fila = s.querySelector('.fila[data-clave="' + CSS.escape(meta.clave) + '"]');
      fila.focus();
      fila.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      const siguiente = estado.elegido === estado.hallazgos[estado.hallazgos.indexOf(meta) + 1];
      elegir(null);
      return abierto && marco && colores && leves && siguiente && s.querySelector('#marco').hidden && s.querySelector('#detalle').hidden
        && codigoDe(document.querySelector('.portada img')) === '<img src="machu-picchu.jpg" width="900" height="675">';
    })()`,
  },
  {
    paso: 8,
    que: 'al cambiar la página se revisa sola: «Probar en la página» arregla la foto y pasa al siguiente; «Ignorar» lo saca de la cuenta y se recuerda',
    codigo: `(async () => {
      const s = document.getElementById(ID_PANEL).shadowRoot;
      const foto = estado.hallazgos.find((h) => h.clave === 'alt figure.portada > img');
      elegir(foto);
      s.querySelector('[data-accion="probar"]').click();
      ${esperarHasta('estado.hallazgos.length === 8')};
      const arreglado = estado.hallazgos.length === 8 && document.querySelector('.portada img').alt === 'Machu picchu'
        && estado.elegido && estado.elegido !== foto && s.querySelector('#aviso').textContent.startsWith('Arreglado')
        && s.querySelector('#total').textContent === '8';
      const vago = estado.hallazgos.find((h) => h.regla.id === 'vago');
      elegir(vago);
      s.querySelector('[data-accion="ignorar"]').click();
      const ignorado = activos().length === 7 && s.querySelector('#total').textContent === '7'
        && s.querySelector('.fila.ignorado')?.dataset.clave === vago.clave
        && JSON.parse(localStorage.getItem(claveIgnorados())).includes(vago.clave)
        && s.querySelector('[data-accion="ignorar"]').textContent === 'Recuperar';
      s.querySelector('[data-accion="ignorar"]').click();
      const recuperado = activos().length === 8 && JSON.parse(localStorage.getItem(claveIgnorados())).length === 0;
      return arreglado && ignorado && recuperado;
    })()`,
  },
];
