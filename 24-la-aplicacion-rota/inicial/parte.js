// El parte de cocina: mide las 8 fallas de Sazón y les pega una cinta encima hasta que las arreglas.
// Este archivo está bien: no hay que tocarlo. Va antes que app.js para contar los oyentes
// y los errores desde el principio.

const parte = (() => {
  // ── Lo que se cuenta desde el principio ──
  const agregar = EventTarget.prototype.addEventListener;
  const quitar = EventTarget.prototype.removeEventListener;
  const vivos = []; // los oyentes de window y document que siguen conectados
  const errores = [];
  const rechazos = [];
  const duraciones = { ajustar: [] };

  const captura = (opciones) => (typeof opciones === 'boolean' ? opciones : Boolean(opciones?.capture));
  const buscar = (blanco, tipo, oyente, cap) => vivos.findIndex((o) => o.blanco === blanco && o.tipo === tipo && o.oyente === oyente && o.cap === cap);

  EventTarget.prototype.addEventListener = function (tipo, oyente, opciones) {
    agregar.call(this, tipo, oyente, opciones);
    if ((this !== window && this !== document) || !oyente) return;
    const senal = typeof opciones === 'object' ? opciones?.signal : undefined;
    const cap = captura(opciones);
    if (senal?.aborted || buscar(this, tipo, oyente, cap) >= 0) return;
    const registro = { blanco: this, tipo, oyente, cap };
    vivos.push(registro);
    if (senal) agregar.call(senal, 'abort', () => vivos.splice(vivos.indexOf(registro) >>> 0, 1), { once: true });
  };
  EventTarget.prototype.removeEventListener = function (tipo, oyente, opciones) {
    quitar.call(this, tipo, oyente, opciones);
    const i = buscar(this, tipo, oyente, captura(opciones));
    if (i >= 0) vivos.splice(i, 1);
  };
  agregar.call(window, 'error', (e) => errores.push({ nombre: e.error?.name ?? 'Error', mensaje: e.message }));
  agregar.call(window, 'unhandledrejection', (e) => rechazos.push(String(e.reason?.message ?? e.reason)));
  new PerformanceObserver((lista) => {
    for (const medida of lista.getEntries()) {
      if (medida.name !== 'sazon:ajustar') continue;
      duraciones.ajustar.push(medida.duration);
      if (duraciones.ajustar.length > 24) duraciones.ajustar.shift();
      if (abierta === 6 && !midiendo) pintar();
    }
  }).observe({ type: 'measure', buffered: true });

  // ── Ayudantes para medir ──
  const $ = (selector) => document.querySelector(selector);
  const esperar = (ms) => new Promise((listo) => setTimeout(listo, ms));
  const cuadro = () => new Promise((listo) => requestAnimationFrame(() => setTimeout(listo)));
  const ms = (n) => `${Math.round(n).toLocaleString('es', { useGrouping: 'always' })} ms`;
  const tarjetaDe = (id) => $(`#grilla li[data-id="${id}"] .tarjeta`);
  function abrir(id = 0) {
    tarjetaDe(id)?.click();
  }
  async function cerrar() {
    if (!$('#detalle').open) return;
    $('#detalle').close();
    await cuadro(); // el evento «close» llega después
  }
  async function buscarTexto(texto) {
    const campo = $('#buscar');
    campo.value = texto;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    await cuadro();
  }
  let fallidas = 0; // cada medición de los comentarios usa otra receta (la red falla la primera vez)

  const FALLAS = [
    {
      n: 1, sintoma: '«Guardar» no hace nada', cinta: 'NO GUARDA', donde: '#guardar', x: 0.55, y: -16,
      panel: 'Consola', lugar: 'al guardar una receta', causa: '«this» perdido en un callback',
      pista: 'Abre una receta y aprieta <b>Guardar</b> con la <b>Consola</b> abierta. El error dice que algo es <code>undefined</code>: haz clic en el enlace a <code>app.js</code> y mira qué vale <code>this</code> en esa línea.',
      async medir() {
        abrir(0);
        await cuadro();
        const boton = $('#guardar');
        const antes = boton.getAttribute('aria-pressed');
        const errores0 = errores.length;
        boton.click();
        await cuadro();
        const nuevos = errores.length - errores0;
        const cambio = boton.getAttribute('aria-pressed') !== antes;
        if (cambio) boton.click(); // la deja como estaba
        await cerrar();
        const ok = nuevos === 0 && cambio;
        return { ok, num: nuevos, valor: ok ? 'Guarda' : `${nuevos || 1} error`, unidad: ok ? 'sin errores al guardar' : 'TypeError en la consola' };
      },
    },
    {
      n: 2, sintoma: 'Favoritas no abre', cinta: 'NO ABRE', donde: '.riel a[href="#favoritas"]', x: 0.15, y: 46,
      panel: 'Consola', lugar: 'al ir a Favoritas', causa: 'una variable usada antes de declararla',
      pista: 'Ve a <b>Favoritas</b> con la <b>Consola</b> abierta: un <code>ReferenceError</code> dice qué variable se usó «antes de inicializarla». Es la zona muerta temporal de <code>let</code> y <code>const</code>.',
      async medir() {
        const original = location.href;
        const errores0 = errores.length;
        location.replace('#favoritas');
        await esperar(60);
        const nuevos = errores.slice(errores0).filter((e) => e.nombre === 'ReferenceError').length;
        const titulo = $('#titulo-favoritas').textContent;
        history.replaceState(null, '', original);
        window.dispatchEvent(new HashChangeEvent('hashchange'));
        const ok = nuevos === 0 && /·/.test(titulo);
        return { ok, num: nuevos, valor: ok ? 'Abre' : 'ReferenceError', unidad: ok ? 'la vista se pinta entera' : 'al abrir la vista' };
      },
    },
    {
      n: 3, sintoma: 'Un ingrediente raro', cinta: '¿ESTE INGREDIENTE?', donde: '#ingredientes li:last-child', x: 0.55, y: 6,
      panel: 'Fuentes', lugar: 'en la lista de ingredientes', causa: 'alguien le agregó un método a Array.prototype',
      pista: 'Abre una receta: el último ingrediente es código. En <b>Fuentes</b>, pon un <b>punto de interrupción condicional</b> en <code>pintarIngredientes</code> con <code>typeof ingrediente !== \'string\'</code> y mira de dónde sale.',
      async medir() {
        abrir(0);
        await cuadro();
        const vistos = document.querySelectorAll('#ingredientes li').length;
        const reales = RECETAS[0].ingredientes.length;
        await cerrar();
        const sobran = vistos - reales;
        return { ok: sobran === 0, num: sobran, valor: sobran ? `+${sobran}` : `${reales} de ${reales}`, unidad: sobran ? `ingrediente de más (hay ${reales})` : 'ingredientes, ni uno más' };
      },
    },
    {
      n: 4, sintoma: 'Los comentarios a veces no cargan', cinta: 'SE QUEDA CARGANDO', donde: '#comentarios', x: 0.2, y: -18,
      panel: 'Consola', lugar: 'en algunas recetas', causa: 'una promesa rechazada que nadie atrapa',
      pista: 'Abre varias recetas hasta que una se quede en «Cargando…». La <b>Consola</b> muestra <code>Uncaught (in promise)</code>: busca el <code>await</code> que no está dentro de un <code>try</code>.',
      async medir() {
        const id = 3 + 7 * fallidas++; // estas recetas fallan la primera vez que piden sus comentarios
        const rechazos0 = rechazos.length;
        abrir(id);
        await esperar(260 + (id % 4) * 60 + 400);
        const nuevos = rechazos.length - rechazos0;
        const cargando = $('#comentarios').getAttribute('aria-busy') === 'true';
        await cerrar();
        // (abierta desde un archivo, el navegador no siempre avisa del rechazo: lo que se ve es que no termina de cargar)
        const ok = nuevos === 0 && !cargando;
        return { ok, num: ok ? 0 : 1, valor: ok ? 'Avisa' : 'Sin aviso', unidad: ok ? 'y deja reintentar' : 'se queda «Cargando…» para siempre' };
      },
    },
    {
      n: 5, sintoma: 'La página tarda en aparecer', cinta: 'TARDA EN ABRIR', donde: '#titulo-recetas', x: 0.62, y: -8,
      panel: 'Rendimiento', lugar: 'al cargar la página', causa: 'calculaba las parecidas de las 512 recetas antes de pintar',
      pista: 'En <b>Rendimiento</b>, graba la carga (el botón de recargar del panel). Antes de la primera pintura hay una tarea larga en rojo: ábrela y mira qué función se lleva el tiempo.',
      async medir() {
        const medida = performance.getEntriesByName('sazon:preparar', 'measure').at(-1);
        const t = medida?.duration ?? 0;
        return { ok: t < 200, num: t, valor: ms(t), unidad: 'antes de pintar la lista' };
      },
    },
    {
      n: 6, sintoma: 'Buscar va a tirones', cinta: 'CADA LETRA TARDA', donde: '.bus', x: 0.42, y: -18,
      panel: 'Rendimiento', lugar: 'al escribir en el buscador', causa: 'leía y escribía el DOM intercalado',
      pista: 'En <b>Rendimiento</b>, graba mientras escribes en el buscador. Busca los triángulos rojos de <b>«Forced reflow»</b> (diseño forzado): todos salen de la misma función.',
      async medir() {
        await buscarTexto('pa');
        await buscarTexto('');
        const ultimas = duraciones.ajustar.slice(-2);
        const t = Math.max(0, ...ultimas);
        return { ok: t < 120, num: t, valor: ms(t), unidad: 'en ajustar las fotos de 512 tarjetas' };
      },
    },
    {
      n: 7, sintoma: 'La memoria sube con cada receta', cinta: 'NO SUELTA', donde: '#grilla', x: 0.7, y: -6,
      panel: 'Memoria', lugar: 'al abrir y cerrar recetas', causa: 'oyentes que nunca se quitaban',
      pista: 'Abre y cierra cinco recetas. Después escribe <code>getEventListeners(document)</code> en la <b>Consola</b>: ¿cuántos <code>keydown</code> hay? Las flechas también lo delatan: saltan varias recetas.',
      async medir() {
        const antes = vivos.length;
        for (let i = 0; i < 4; i++) {
          abrir(0);
          await cuadro();
          await cerrar();
          await cuadro();
        }
        const porReceta = (vivos.length - antes) / 4;
        return { ok: porReceta === 0, num: porReceta, valor: porReceta ? `+${porReceta}` : '0', unidad: porReceta ? 'oyente vivo por receta abierta' : 'oyentes de más al cerrar' };
      },
    },
    {
      n: 8, sintoma: 'La caché guarda tarjetas viejas', cinta: 'GUARDA BASURA', donde: '.fil', x: 0.3, y: 40,
      panel: 'Memoria', lugar: 'al buscar o filtrar', causa: 'un Map que no suelta las tarjetas borradas',
      pista: 'Busca algo y bórralo varias veces. En <b>Memoria</b>, saca una instantánea del montón y filtra por <b>«Detached»</b>: son tarjetas que ya no están en la página, pero algo las sigue guardando.',
      async medir() {
        await buscarTexto('ce');
        await buscarTexto('');
        const enPagina = document.querySelectorAll('li[data-id]').length;
        // eslint-disable-next-line no-undef
        const cache = typeof recetaDe === 'undefined' ? null : recetaDe;
        const retenidas = cache instanceof Map ? cache.size - enPagina : 0;
        return { ok: retenidas <= 0, num: Math.max(0, retenidas), valor: retenidas > 0 ? retenidas.toLocaleString('es', { useGrouping: 'always' }) : '0', unidad: retenidas > 0 ? 'tarjetas borradas que siguen en memoria' : 'tarjetas viejas: se sueltan solas' };
      },
    },
  ];

  // ── El estado del parte ──
  const resultados = {}; // n → { ok, num, valor, unidad }
  const historial = {}; // n → los números de cada medición
  const antes = JSON.parse(localStorage.getItem('sazon:parte:antes') ?? '{}'); // la primera medición de cada una
  let abierta = 1;
  let midiendo = false;
  let estadoTexto = 'Aprieta «Medir todo» para revisar las 8.';

  async function medirUna(falla) {
    let r;
    try {
      r = await falla.medir();
    } catch (error) {
      r = { ok: false, num: 1, valor: 'No se pudo', unidad: `medir: ${error.message}` };
    }
    const eraOk = resultados[falla.n]?.ok;
    resultados[falla.n] = r;
    (historial[falla.n] ??= []).push(r.num);
    if (historial[falla.n].length > 12) historial[falla.n].shift();
    if (!(falla.n in antes) && !r.ok) {
      antes[falla.n] = r.valor;
      localStorage.setItem('sazon:parte:antes', JSON.stringify(antes));
    }
    if (r.ok && !eraOk) despegar(falla.n);
    return r;
  }

  // Deja la app como estaba: sin búsqueda, sin filtro, en Recetas y con el detalle cerrado
  async function preparar() {
    const guardado = { texto: $('#buscar').value, region: document.querySelector('.fil [aria-pressed="true"]'), hash: location.href, scroll: $('#app').scrollTop, foco: document.activeElement };
    await cerrar();
    if (location.hash === '#favoritas') {
      history.replaceState(null, '', location.pathname + location.search);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
    if (guardado.region?.dataset.region) document.querySelector('.fil [data-region=""]').click();
    if (guardado.texto) await buscarTexto('');
    return guardado;
  }
  async function restaurar(guardado) {
    await cerrar();
    if (guardado.region?.dataset.region) guardado.region.click();
    if (guardado.texto) await buscarTexto(guardado.texto);
    if (guardado.hash !== location.href) {
      history.replaceState(null, '', guardado.hash);
      window.dispatchEvent(new HashChangeEvent('hashchange'));
    }
    $('#app').scrollTop = guardado.scroll;
    if (guardado.foco?.isConnected) guardado.foco.focus({ preventScroll: true });
  }

  async function medir(n) {
    const falla = FALLAS[n - 1];
    if (midiendo) return resultados[n];
    midiendo = true;
    estadoTexto = `Midiendo la ${n}: ${falla.sintoma}…`;
    pintar();
    const guardado = await preparar();
    const r = await medirUna(falla);
    await restaurar(guardado);
    midiendo = false;
    estadoTexto = r.ok ? `La ${n} está arreglada.` : `La ${n} sigue rota: ${r.valor} ${r.unidad}.`;
    pintar();
    return r;
  }

  async function medirTodo() {
    if (midiendo) return;
    midiendo = true;
    const guardado = await preparar();
    for (const falla of FALLAS) {
      estadoTexto = `Midiendo ${falla.n} de 8: ${falla.sintoma}…`;
      pintar();
      await medirUna(falla);
    }
    await restaurar(guardado);
    midiendo = false;
    const ok = FALLAS.filter((f) => resultados[f.n]?.ok).length;
    estadoTexto = ok === 8 ? '¡Las 8 arregladas! Sazón ya funciona bien.' : `Listo: ${ok} de 8 arregladas.`;
    abierta = FALLAS.find((f) => !resultados[f.n]?.ok)?.n ?? abierta;
    pintar();
  }

  // ── El panel ──
  const ICONO = {
    bicho: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="8" y="7" width="8" height="12" rx="4"/><path d="M12 7V4M8 11H4M16 11h4M8 16H5M16 16h3M9 5L7 3M15 5l2-2"/></svg>',
    medir: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5l12 7-12 7z"/></svg>',
    otra: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg>',
    sig: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg>',
    abajo: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>',
  };
  const caja = $('#parte');
  caja.innerHTML = `
    <div class="p-cabeza">
      <div class="p-fila">
        <h2 id="parte-titulo">${ICONO.bicho}Parte de cocina</h2>
        <button type="button" class="boton principal" data-accion="todo">${ICONO.medir}Medir todo</button>
        <button type="button" class="boton plegar" data-accion="plegar" aria-expanded="true" aria-controls="fallas">${ICONO.abajo}<span class="sr-only">Plegar el parte</span></button>
      </div>
      <div class="cuentas">
        <div class="c-ok"><b id="c-ok">0</b><span>Arregladas</span></div>
        <div class="c-curso"><b id="c-curso">0</b><span>En curso</span></div>
        <div><b id="c-pend">8</b><span>Pendientes</span></div>
      </div>
      <p class="p-estado" id="p-estado" role="status"></p>
    </div>
    <ol class="fallas" id="fallas"></ol>`;
  const lista = $('#fallas');

  function barras(valores, umbral, alto = 54, ancho = 150) {
    if (!valores.length) return '';
    const tope = Math.max(umbral * 1.5, ...valores);
    const paso = ancho / Math.max(valores.length, 8);
    const guia = alto - (alto * umbral) / tope;
    const rects = valores.map((v, i) => {
      const h = Math.max(2, (alto * v) / tope);
      return `<rect x="${(i * paso + 1).toFixed(1)}" y="${(alto - h).toFixed(1)}" width="${(paso - 2).toFixed(1)}" height="${h.toFixed(1)}" rx="1.5" fill="${v > umbral ? '#ff6b4d' : '#7fd99a'}"/>`;
    }).join('');
    return `<svg width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}" aria-hidden="true"><line x1="0" x2="${ancho}" y1="${guia}" y2="${guia}" stroke="#8b949c" stroke-dasharray="3 3"/>${rects}</svg>`;
  }
  const UMBRAL = { 5: 200, 6: 120 };

  function pintar() {
    const ok = FALLAS.filter((f) => resultados[f.n]?.ok).length;
    const enCurso = resultados[abierta]?.ok ? 0 : 1;
    $('#c-ok').textContent = ok;
    $('#c-curso').textContent = enCurso;
    $('#c-pend').textContent = 8 - ok - enCurso;
    $('#p-estado').textContent = estadoTexto;
    for (const boton of caja.querySelectorAll('[data-accion="todo"], [data-accion="otra"]')) boton.disabled = midiendo;

    lista.replaceChildren(...FALLAS.map((f) => {
      const r = resultados[f.n];
      const li = document.createElement('li');
      li.className = `falla ${r ? (r.ok ? 'arreglada' : 'pendiente') : 'sin-medir'}${f.n === abierta ? ' abierta' : ''}`;
      li.innerHTML = `
        <button type="button" class="f-boton" data-falla="${f.n}" aria-expanded="${f.n === abierta}" aria-controls="f-${f.n}">
          <span class="f-num" aria-hidden="true">${f.n}</span>
          <span class="f-texto"><b>${f.sintoma}</b><small>${r?.ok ? `Era: ${f.causa}` : `${f.panel} · ${f.lugar}`}</small></span>
          <span class="f-medida">${r ? r.valor : 'sin medir'}</span>
        </button>`;
      if (f.n === abierta) {
        const valores = f.n === 6 && duraciones.ajustar.length ? duraciones.ajustar : historial[f.n] ?? [];
        const detalle = document.createElement('div');
        detalle.className = 'f-detalle';
        detalle.id = `f-${f.n}`;
        detalle.innerHTML = `
          <div class="medidor">
            <div><b class="num">${r ? r.valor : '—'}</b><span class="unidad">${r ? r.unidad : 'Todavía no se midió'}</span></div>
            ${barras(valores, UMBRAL[f.n] ?? 0.5)}
          </div>
          ${antes[f.n] && r?.ok ? `<p class="antes">Antes: ${antes[f.n]} · Ahora: ${r.valor}</p>` : ''}
          <p class="pista">${f.pista}</p>
          <div class="f-acciones">
            <button type="button" class="boton principal" data-accion="otra" data-n="${f.n}" ${midiendo ? 'disabled' : ''}>${ICONO.otra}${r ? 'Medir otra vez' : 'Medir'}</button>
            <button type="button" class="boton" data-accion="siguiente">Siguiente falla${ICONO.sig}</button>
          </div>`;
        li.append(detalle);
      }
      return li;
    }));
  }

  caja.addEventListener('click', (evento) => {
    const fila = evento.target.closest('[data-falla]');
    if (fila) {
      abierta = Number(fila.dataset.falla);
      pintar();
      caja.querySelector(`[data-falla="${abierta}"]`).focus();
      return;
    }
    const accion = evento.target.closest('[data-accion]')?.dataset.accion;
    if (accion === 'todo') medirTodo();
    if (accion === 'otra') medir(abierta);
    if (accion === 'siguiente') {
      abierta = (abierta % 8) + 1;
      pintar();
      caja.querySelector(`[data-falla="${abierta}"]`).focus();
    }
    if (accion === 'plegar') {
      const plegado = caja.classList.toggle('plegado');
      evento.target.closest('button').setAttribute('aria-expanded', String(!plegado));
    }
  });
  if (matchMedia('(max-width: 1180px)').matches) {
    caja.classList.add('plegado');
    caja.querySelector('[data-accion="plegar"]').setAttribute('aria-expanded', 'false');
  }

  // ── Las cintas ──
  const capa = $('#cintas');
  const cintas = FALLAS.map((f) => {
    const cinta = document.createElement('span');
    cinta.className = 'cinta';
    cinta.innerHTML = `${f.cinta}<b>${f.n}</b>`;
    cinta.hidden = true;
    capa.append(cinta);
    return cinta;
  });
  // El ancho de cada cinta, una vez que cargó la letra de plumón
  let anchos = [];
  document.fonts.ready.then(() => {
    const ocultas = cintas.map((c) => c.hidden);
    cintas.forEach((c) => (c.hidden = false));
    anchos = cintas.map((c) => c.offsetWidth);
    cintas.forEach((c, i) => (c.hidden = ocultas[i]));
  });
  function despegar(n) {
    const cinta = cintas[n - 1];
    if (cinta.hidden) return;
    cinta.classList.add('despegada');
    cinta.addEventListener('animationend', () => (cinta.hidden = true), { once: true });
  }
  // En cada cuadro: primero se leen las posiciones de todo, después se mueven las cintas
  function moverCintas() {
    const detalleAbierto = $('#detalle')?.open;
    // en pantallas chicas el parte flota abajo: lo que queda debajo de él no lleva cinta
    const limite = getComputedStyle(caja).position === 'fixed' ? caja.getBoundingClientRect().top : innerHeight;
    const lugares = FALLAS.map((f) => {
      if (resultados[f.n]?.ok || cintas[f.n - 1].classList.contains('despegada')) return null;
      const blanco = document.querySelector(f.donde);
      if (!blanco || blanco.closest('[hidden]') || !blanco.getClientRects().length) return null;
      const enDetalle = Boolean(blanco.closest('#detalle'));
      if (detalleAbierto !== enDetalle && !blanco.closest('.riel')) return null;
      const r = blanco.getBoundingClientRect();
      if (r.bottom < 0 || r.top + f.y + 30 > limite) return null;
      return { x: r.left + r.width * f.x, y: r.top + f.y };
    });
    // que no se salgan por la derecha ni se pisen entre ellas
    const puestas = [];
    lugares.forEach((lugar, i) => {
      if (!lugar) return;
      const ancho = anchos[i] || 160;
      lugar.x = Math.max(6, Math.min(lugar.x, innerWidth - ancho - 10));
      for (let vuelta = 0; vuelta < 4 && puestas.some((o) => Math.abs(o.y - lugar.y) < 32 && lugar.x < o.x + o.ancho && o.x < lugar.x + ancho); vuelta++) lugar.y += 34;
      puestas.push({ x: lugar.x, y: lugar.y, ancho });
    });
    lugares.forEach((lugar, i) => {
      const cinta = cintas[i];
      if (cinta.classList.contains('despegada')) return;
      cinta.hidden = !lugar;
      if (lugar) cinta.style.translate = `${Math.round(lugar.x)}px ${Math.round(lugar.y)}px`;
      cinta.classList.toggle('elegida', i + 1 === abierta);
    });
    requestAnimationFrame(moverCintas);
  }

  pintar();
  agregar.call(window, 'load', () => {
    requestAnimationFrame(moverCintas);
    // La carga ya se puede medir sin tocar nada
    medirUna(FALLAS[4]).then(() => pintar());
  });

  return { medir, medirTodo, oyentes: () => vivos.length, errores, rechazos };
})();
