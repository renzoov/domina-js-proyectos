// El plano dibuja una flecha punteada de cada post (a la izquierda) a la página que salió de él
// (a la derecha), con los milisegundos que tardó. Las posiciones salen de las cajas reales, así que
// se vuelve a dibujar cada vez que la hoja cambia de tamaño. Este archivo ya viene hecho: tinta lo copia.
const SVG = 'http://www.w3.org/2000/svg';
const hoja = document.querySelector('.hoja');
const flechas = document.querySelector('#flechas');

function dibujar() {
  const caja = hoja.getBoundingClientRect();
  const hijos = [];
  for (const desde of document.querySelectorAll('[data-desde]')) {
    const hasta = document.querySelector(`[data-hasta="${desde.dataset.desde}"]`);
    if (!hasta) continue;
    const a = desde.closest('.caja').getBoundingClientRect();
    const b = hasta.getBoundingClientRect();
    const x1 = a.right - caja.left;
    const y1 = desde.getBoundingClientRect().top + desde.offsetHeight / 2 - caja.top;
    const x2 = hasta.closest('.caja').getBoundingClientRect().left - caja.left;
    const y2 = b.top + b.height / 2 - caja.top;
    const medio = (x1 + x2) / 2;
    const camino = document.createElementNS(SVG, 'path');
    camino.setAttribute('d', `M ${x1} ${y1} C ${medio} ${y1}, ${medio} ${y2}, ${x2} ${y2}`);
    if (hasta.dataset.estado === 'igual') camino.setAttribute('class', 'igual');
    const texto = document.createElementNS(SVG, 'text');
    texto.setAttribute('x', medio);
    texto.setAttribute('y', (y1 + y2) / 2 - 5);
    texto.setAttribute('text-anchor', 'middle');
    texto.textContent = hasta.dataset.estado === 'igual' ? '—' : `${hasta.dataset.ms} ms`;
    hijos.push(camino, texto);
  }
  flechas.replaceChildren(...hijos);
}

new ResizeObserver(dibujar).observe(hoja);
document.fonts.ready.then(dibujar);
