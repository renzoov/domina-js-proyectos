// vista.ts (ya hecho): lo que la página muestra alrededor del panel: la lista de escenarios, el código
// del handler elegido (sacado de handlers.ts tal cual, coloreado), el registro de pedidos y el paquete
// que va hacia Open-Meteo, choca y vuelve desde MSW. No tiene nada de MSW: solo dibuja.
import fuente from './mocks/handlers.ts?raw';
import type { Escenario } from './mocks/handlers';
import type { Evento } from './mocks/navegador';

const $ = (id: string) => document.getElementById(id)!;

/** La lista de escenarios, como botones que se quedan apretados (aria-pressed) */
export function pintarEscenarios(escenarios: Escenario[], alElegir: (e: Escenario) => void): void {
  $('escenarios').replaceChildren(...escenarios.map((e) => {
    const li = document.createElement('li');
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.dataset.id = e.id;
    boton.setAttribute('aria-pressed', 'false');
    const punto = document.createElement('i');
    const titulo = document.createElement('span');
    titulo.textContent = e.titulo;
    const dato = document.createElement('em');
    dato.textContent = e.dato;
    boton.append(punto, titulo, dato);
    boton.addEventListener('click', () => alElegir(e));
    li.append(boton);
    return li;
  }));
}

/** Marca el escenario elegido y muestra su handler */
export function marcarEscenario(escenario: Escenario): void {
  for (const b of $('escenarios').querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.id === escenario.id));
  $('codigo').firstElementChild!.replaceChildren(...colorear(codigoDe(escenario.id)));
}

/** El código de un handler, copiado de handlers.ts: desde «export const id =» hasta el «;» que lo cierra */
export function codigoDe(id: string): string {
  const lineas = fuente.split('\n');
  const desde = lineas.findIndex((l) => l.startsWith(`export const ${id} = `));
  if (desde < 0) return '';
  let hasta = desde;
  while (hasta < lineas.length - 1 && !(lineas[hasta].endsWith(';') && (hasta === desde || /^[)}]/.test(lineas[hasta])))) hasta++;
  return lineas.slice(desde, hasta + 1).join('\n').replace(`export const ${id} = `, '');
}

// Un coloreado chico: cadenas, números, palabras clave, llamadas y propiedades, cada una en un <span>
const PIEZAS = /('[^']*')|(\b\d[\d_]*\b)|\b(const|async|await|return|new|null|true)\b|(\b\w+(?=\())|(\b\w+(?=:))/g;
const CLASES = ['s', 'n', 'k', 'f', 'p'];

function colorear(codigo: string): Node[] {
  const nodos: Node[] = [];
  let ultimo = 0;
  for (const m of codigo.matchAll(PIEZAS)) {
    nodos.push(document.createTextNode(codigo.slice(ultimo, m.index)));
    const span = document.createElement('span');
    span.className = CLASES[m.slice(1).findIndex((g) => g !== undefined)];
    span.textContent = m[0];
    nodos.push(span);
    ultimo = m.index + m[0].length;
  }
  nodos.push(document.createTextNode(codigo.slice(ultimo)));
  return nodos;
}

// El registro: una línea por pedido, que se completa cuando llega la respuesta (por su id), con lo que
// tardó. Con el escenario lento, MSW contesta a los 10 s, aunque el panel dejó de esperar a los 8
const hora = () => new Date().toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
const salidas = new Map<string, number>();
let aInternet = 0;

export function anotar(evento: Evento): void {
  const lista = $('registro');
  let li = lista.querySelector<HTMLLIElement>(`[data-id="${evento.id}"]`);
  if (!li) {
    li = document.createElement('li');
    li.dataset.id = evento.id;
    salidas.set(evento.id, performance.now());
    const cuando = document.createElement('time');
    cuando.textContent = hora();
    const que = document.createElement('span');
    que.textContent = `GET ${evento.url.pathname}?latitude=${evento.url.searchParams.get('latitude')}…`;
    const como = document.createElement('b');
    como.textContent = 'esperando…';
    li.append(cuando, que, como);
    lista.prepend(li);
    while (lista.children.length > 4) lista.lastElementChild!.remove();
  }
  if (evento.momento === 'contesto') {
    const como = li.querySelector('b')!;
    const segundos = ((performance.now() - (salidas.get(evento.id) ?? performance.now())) / 1000).toFixed(1).replace('.', ',');
    salidas.delete(evento.id);
    como.textContent = `${evento.estado} · ${evento.quien} · ${segundos} s`;
    li.dataset.estado = typeof evento.estado === 'number' && evento.estado < 400 ? 'bien' : 'mal';
    if (evento.quien === 'internet') {
      aInternet++;
      $('cuenta').textContent = `Pedidos a Open-Meteo que salieron a internet: ${aInternet}`;
      $('a-internet').textContent = `${aInternet} ${aInternet === 1 ? 'pedido' : 'pedidos'}`;
    }
  }
  paquete(evento.momento);
}

/** El paquete: va hacia Open-Meteo y choca con el tope; cuando hay respuesta, vuelve desde MSW */
function paquete(momento: Evento['momento']): void {
  const p = $('paquete');
  p.classList.remove('ida', 'vuelta');
  void p.offsetWidth; // con esto, la animación vuelve a empezar aunque la clase sea la misma
  p.classList.add(momento === 'salio' ? 'ida' : 'vuelta');
}
