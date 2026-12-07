// app.js: la página (ya está hecha). Dos pestañas en una, la de Ana y la de Beto, cada una con su propia
// conexión al servidor, y en el medio lo que pasa en el servidor: quién está en cada sala, el último
// paquete y lo que Zod rechazó. La conexión la hacen cliente-ws.js (pasos 6 y 7) o cliente-io.js
// (paso 10): las dos tienen la misma forma, así que esta página no sabe cuál usa.
import * as clienteWs from './cliente-ws.js';

const SALAS = ['general', 'javascript', 'ayuda', 'random'];
const COLORES = { Ana: '#ff8a65', Beto: '#7cd5ff' };
const OTROS = ['#c3a6ff', '#9be38a', '#ffcf5c', '#f0abfc', '#fca5a5'];
const quieto = matchMedia('(prefers-reduced-motion: reduce)');

const $ = (selector, dentro = document) => dentro.querySelector(selector);
const esc = (texto) => String(texto).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const colorDe = (nombre) => COLORES[nombre] ?? OTROS[[...nombre].reduce((suma, c) => suma + c.codePointAt(0), 0) % OTROS.length];
const hora = (ms) => new Date(ms).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' });

/** Una cara dibujada con SVG, con el color de la persona */
function cara(nombre, tam = 36) {
  const c = colorDe(nombre);
  const largo = nombre === 'Ana' || nombre.length % 2 === 1;
  return `<svg class="av" width="${tam}" height="${tam}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="${c}"/>${
    largo ? '<path d="M8 40 Q8 12 20 11 Q32 12 32 40Z" fill="#5b3a29"/>' : ''
  }<circle cx="20" cy="22" r="10" fill="${nombre === 'Beto' ? '#d9a37a' : '#f2c6a0'}"/><path d="M10 20 Q12 9 20 9 Q29 9 30 20 Q26 14 20 14 Q14 14 10 20Z" fill="${nombre === 'Beto' ? '#1f1a17' : '#5b3a29'}"/><circle cx="16.5" cy="22" r="1.3" fill="#2a1d16"/><circle cx="23.5" cy="22" r="1.3" fill="#2a1d16"/><path d="M16.5 26.5 Q20 29 23.5 26.5" stroke="#2a1d16" stroke-width="1.3" fill="none" stroke-linecap="round"/><path d="M6 40 Q8 31 20 31 Q32 31 34 40Z" fill="${c}" opacity=".55"/></svg>`;
}

// ── El servidor, en el medio ───────────────────────────────────────
let modo = new URLSearchParams(location.search).get('con') === 'io' ? 'io' : 'ws';
let salasSrv = Object.fromEntries(SALAS.map((sala) => [sala, []]));
const caja = $('#srv-caja');

function pintarServidor() {
  $('#srv-codigo').textContent = modo === 'io' ? 'new Server(servidor) · Socket.IO' : 'new WebSocketServer({ noServer: true })';
  $('#srv-salas').innerHTML = SALAS.map((sala) => {
    const gente = salasSrv[sala] ?? [];
    return `<li data-sala="${sala}"><span>#${sala}</span><span class="caras" title="${esc(gente.join(', ') || 'nadie')}">${gente.map((n) => cara(n, 20)).join('')}</span></li>`;
  }).join('');
}

function ultimoPaquete(texto, flecha, mal = false) {
  const ultimo = $('#ultimo');
  ultimo.textContent = `${flecha} ${texto}`;
  ultimo.classList.toggle('mal', mal);
}

function encender(sala) {
  const li = $(`#srv-salas li[data-sala="${sala}"]`);
  li?.classList.remove('on');
  void li?.offsetWidth;
  li?.classList.add('on');
}

function pintarProblemas(errores) {
  $('#problemas').innerHTML = errores.map((e) => `<li><b>${esc(e.campo)}</b> ${esc(e.mensaje)}</li>`).join('');
  $('.zod').classList.remove('alerta');
  void $('.zod').offsetWidth;
  $('.zod').classList.add('alerta');
}

/** Un paquete que viaja de un lugar a otro de la pantalla (y avisa cuando llega) */
function viaje(desde, hasta, texto, mal = false) {
  if (quieto.matches) return Promise.resolve();
  const a = desde.getBoundingClientRect();
  const b = hasta.getBoundingClientRect();
  const p = document.createElement('div');
  p.className = 'paquete' + (mal ? ' mal' : '');
  p.textContent = texto.length > 46 ? texto.slice(0, 45) + '…' : texto;
  p.setAttribute('aria-hidden', 'true');
  document.body.append(p);
  const x0 = a.left + a.width / 2;
  const y0 = a.top + a.height / 2;
  const x1 = b.left + b.width / 2;
  const y1 = b.top + b.height / 2;
  const animacion = p.animate(
    [
      { transform: `translate(${x0}px, ${y0}px) translate(-50%, -50%) scale(.6)`, opacity: 0 },
      { opacity: 1, offset: 0.15 },
      { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - 40}px) translate(-50%, -50%) scale(1)`, offset: 0.5 },
      { opacity: 1, offset: 0.85 },
      { transform: `translate(${x1}px, ${y1}px) translate(-50%, -50%) scale(.6)`, opacity: 0 },
    ],
    { duration: 650, easing: 'cubic-bezier(.4,0,.2,1)' },
  );
  return animacion.finished.then(() => p.remove(), () => p.remove());
}

// ── Una pestaña: la de Ana o la de Beto ────────────────────────────
class Pestana {
  constructor(el) {
    this.el = el;
    this.nombre = el.dataset.nombre;
    this.sala = 'general';
    el.append($('#tpl-panel').content.cloneNode(true));
    this.estado = $('.ch-estado', el);
    this.lista = $('.mensajes', el);
    this.velo = $('.ch-velo', el);
    $('.texto', el).setAttribute('aria-label', `Mensaje de ${this.nombre}`);
    $('.ch-salas', el).innerHTML = SALAS.map((sala) => `<button type="button" data-sala="${sala}"># ${sala}<em></em></button>`).join('');
    $('.ch-salas', el).addEventListener('click', (e) => {
      const boton = e.target.closest('button[data-sala]');
      if (boton) this.entrar(boton.dataset.sala);
    });
    $('.cortar', el).addEventListener('click', () => this.conexion?.cortar());
    $('.escribir', el).addEventListener('submit', (e) => {
      e.preventDefault();
      const campo = $('.texto', el);
      if (!campo.value.trim()) return;
      if (this.enviar(this.sala, campo.value)) campo.value = '';
    });
    this.marcarSala();
  }

  conectar(cliente) {
    this.conexion?.cerrar();
    this.lista.replaceChildren();
    this.conexion = cliente.conectar({
      nombre: this.nombre,
      alRecibir: (dato) => this.recibir(dato),
      alCambiar: (estado, detalle) => this.cambiar(estado, detalle),
    });
    this.conexion.entrar(this.sala);
    $('.pie', this.el).innerHTML = `la pestaña de ${this.nombre} · <code>${modo === 'io' ? `Socket.IO · ${location.host}/socket.io/` : `ws://${location.host}/ws`}</code>`;
  }

  entrar(sala) {
    this.sala = sala;
    this.marcarSala();
    this.lista.replaceChildren();
    this.conexion?.entrar(sala);
  }

  marcarSala() {
    $('.ch-sala-actual', this.el).textContent = `# ${this.sala}`;
    $('.texto', this.el).placeholder = `Escribe en #${this.sala}…`;
    for (const b of this.el.querySelectorAll('.ch-salas button')) b.setAttribute('aria-current', String(b.dataset.sala === this.sala));
  }

  /** Manda un mensaje (bien o mal hecho: el servidor decide) y lo dibuja viajando */
  enviar(sala, texto) {
    const enviado = this.conexion?.enviar(sala, texto) ?? false;
    if (!enviado) {
      this.sistema('Sin conexión: el mensaje no salió', true);
      return false;
    }
    const json = modo === 'io' ? `emit('mensaje', ${JSON.stringify({ sala, texto })})` : JSON.stringify({ tipo: 'mensaje', sala, texto });
    ultimoPaquete(json, `↑ ${this.nombre}:`);
    viaje($('.escribir', this.el), caja, json);
    return true;
  }

  recibir(dato) {
    if (dato.tipo === 'salas') {
      salasSrv = dato.salas;
      pintarServidor();
      this.pintarCuantos();
    } else if (dato.tipo === 'historial') {
      if (dato.sala !== this.sala) return;
      this.lista.replaceChildren();
      for (const m of dato.mensajes) this.mensaje(m, false);
      this.sistema(`Entraste a #${dato.sala}`);
    } else if (dato.tipo === 'mensaje') {
      if (dato.sala !== this.sala) return;
      const json = JSON.stringify(dato);
      ultimoPaquete(json, `↓ ${this.nombre}:`);
      encender(dato.sala);
      // El paquete sale del servidor un poco después de llegar, para que se vea el camino entero
      const llegar = () => this.mensaje(dato, true);
      if (quieto.matches) llegar();
      else setTimeout(() => viaje(caja, this.lista, json).then(llegar), 380);
    } else if (dato.tipo === 'error') {
      const lista = dato.errores ?? [];
      pintarProblemas(lista);
      ultimoPaquete(JSON.stringify(dato), `↓ ${this.nombre}:`, true);
      viaje(caja, $('.escribir', this.el), '✗ ' + lista.map((e) => e.campo).join(', '), true);
      this.sistema(`El servidor no lo aceptó: ${lista.map((e) => `${e.campo} · ${e.mensaje}`).join('; ')}`, true);
    }
  }

  pintarCuantos() {
    const cuantos = salasSrv[this.sala]?.length ?? 0;
    $('.ch-cuantos', this.el).textContent = `${cuantos} en la sala`;
    for (const b of this.el.querySelectorAll('.ch-salas button')) $('em', b).textContent = salasSrv[b.dataset.sala]?.length || '';
  }

  mensaje(m, nuevo) {
    const mio = m.de === this.nombre;
    const li = document.createElement('li');
    li.className = 'm' + (mio ? ' mio' : '') + (nuevo ? ' nuevo' : '');
    li.style.setProperty('--c', colorDe(m.de));
    li.innerHTML = `${cara(m.de)}<div class="burbuja"><div class="quien"><b>${mio ? 'Tú' : esc(m.de)}</b><time>${hora(m.hora)}</time></div><p>${esc(m.texto)}</p></div>`;
    this.poner(li);
  }

  sistema(texto, mal = false) {
    const li = document.createElement('li');
    li.className = 'sistema' + (mal ? ' mal' : '');
    li.innerHTML = `<span>${esc(texto)}</span>`;
    this.poner(li);
  }

  poner(li) {
    this.lista.append(li);
    while (this.lista.children.length > 60) this.lista.firstElementChild.remove();
    this.lista.scrollTop = this.lista.scrollHeight;
  }

  cambiar(estado, detalle = {}) {
    clearInterval(this.cuenta);
    const textos = { conectando: 'conectando…', conectado: 'conectado', desconectado: 'sin conexión', reconectando: 'reconectando…' };
    this.estado.textContent = textos[estado] ?? estado;
    this.estado.dataset.estado = estado;
    this.el.classList.toggle('caido', estado !== 'conectado');
    this.velo.hidden = estado === 'conectado' || estado === 'conectando';
    const que = $('.ch-velo-que', this.el);
    if (estado === 'reconectando' && detalle.ms) {
      // La cuenta regresiva hasta el próximo intento (con ws la espera la decide espera(), del paso 7)
      const fin = Date.now() + detalle.ms;
      const tic = () => {
        const s = Math.max(0, (fin - Date.now()) / 1000);
        que.textContent = `intento ${detalle.intento} · en ${s.toFixed(1)} s`;
        this.estado.textContent = `reconectando en ${Math.ceil(s)} s`;
      };
      tic();
      this.cuenta = setInterval(tic, 100);
    } else if (estado === 'reconectando') {
      que.textContent = detalle.intento ? `intento ${detalle.intento}` : 'volviendo…';
    } else {
      que.textContent = detalle.codigo ? `código ${detalle.codigo}` : detalle.motivo ?? '';
    }
  }
}

// ── Arranque ───────────────────────────────────────────────────────
const ana = new Pestana($('#ana'));
const beto = new Pestana($('#beto'));
pintarServidor();

async function usar(nuevo) {
  let cliente = clienteWs;
  const aviso = $('#aviso-io');
  aviso.hidden = true;
  if (nuevo === 'io') {
    try {
      cliente = await import('./cliente-io.js');
    } catch {
      cliente = {};
    }
    if (typeof cliente.conectar !== 'function') {
      aviso.textContent = 'Socket.IO todavía no está: falta el paso 9 (en el servidor) o el 10 (en la página).';
      aviso.hidden = false;
      return;
    }
  }
  if (typeof cliente.conectar !== 'function') {
    for (const p of [ana, beto]) {
      p.cambiar('desconectado', { motivo: 'falta cliente-ws.js (paso 6)' });
      p.sistema('Todavía no hay conexión: escríbela en cliente-ws.js (paso 6)', true);
    }
    return;
  }
  modo = nuevo;
  for (const b of document.querySelectorAll('.transporte button')) b.setAttribute('aria-checked', String(b.dataset.con === modo));
  history.replaceState(null, '', modo === 'io' ? '?con=io' : location.pathname);
  salasSrv = Object.fromEntries(SALAS.map((sala) => [sala, []]));
  pintarServidor();
  ana.conectar(cliente);
  beto.conectar(cliente);
}

$('.transporte').addEventListener('click', (e) => {
  const boton = e.target.closest('button[data-con]');
  if (boton && boton.dataset.con !== modo) usar(boton.dataset.con);
});

// Lo que Zod tiene que rechazar: se manda desde la pestaña de Ana, sin revisar nada antes
const MAL = {
  sala: () => ['javascrip', 'hola a todos'],
  vacio: () => [ana.sala, '    '],
  largo: () => [ana.sala, 'a'.repeat(501)],
  numero: () => [ana.sala, 42],
};
$('.probar').addEventListener('click', (e) => {
  const boton = e.target.closest('button[data-mal]');
  if (boton) ana.enviar(...MAL[boton.dataset.mal]());
});

usar(modo);
