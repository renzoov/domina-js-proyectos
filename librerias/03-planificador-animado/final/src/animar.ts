// animar.ts: lo que se mueve, con GSAP. La entrada de toda la pantalla, en una línea de tiempo, y lo
// que pasa en el reloj cuando una tarea cambia de lugar.

// PASO 8: la entrada, con una línea de tiempo
// Un tween anima unas propiedades de unos elementos; una línea de tiempo (gsap.timeline) pone
// varios tweens en fila. gsap.from() anima DESDE los valores que le das HASTA como está el elemento:
// por eso sirve para entrar, sin tocar el CSS.
// El último argumento dice dónde va cada tween en la fila: sin nada, después del anterior; «<» al
// mismo tiempo que el anterior; «<0.2», 0,2 s después de que empezó el anterior; un número, en ese
// segundo exacto. stagger reparte un tween entre muchos elementos, uno tras otro.
// autoAlpha es opacity más visibility: con 0, el elemento tampoco se puede enfocar ni tocar.
// Los arcos «se dibujan»: su trazo es una raya del largo del arco, corrida su largo entero
// (strokeDashoffset), y se va corriendo a 0.
// revert() deja todo como estaba antes de la animación anterior, para poder repetirla. Y si la
// persona pidió menos movimiento en su sistema (prefers-reduced-motion), no se anima nada.
// Mientras dura, #app tiene data-animando.
import { gsap } from 'gsap';

const quieto = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
// En un valor con función, GSAP la llama con (posición, elemento): el largo de cada arco es distinto
const largo = (_: number, el: Element) => (el as SVGPathElement).getTotalLength();

let entrada: gsap.core.Timeline | null = null;

export function entrar(app: HTMLElement): void {
  if (quieto()) return;
  entrada?.revert();
  app.dataset.animando = 'si';
  entrada = gsap
    .timeline({ defaults: { ease: 'power2.out' }, onComplete: () => delete app.dataset.animando })
    .from('.grupo', { y: 24, autoAlpha: 0, duration: 0.5, stagger: 0.12 })
    .from('.tarea', { x: -20, autoAlpha: 0, duration: 0.35, stagger: 0.04 }, '<0.2')
    .from('#reloj .fondo, #reloj .tramo, #reloj .hr', { autoAlpha: 0, duration: 0.5 }, 0)
    .fromTo('#reloj .arco',
      { strokeDasharray: largo, strokeDashoffset: largo },
      { strokeDashoffset: 0, duration: 0.6, stagger: 0.07, ease: 'power1.inOut' }, 0.3)
    .from('#reloj .etq, #reloj .guia', { autoAlpha: 0, duration: 0.3, stagger: 0.03 }, '>-0.4')
    .from('.hora > *', { scale: 0.85, autoAlpha: 0, duration: 0.5, stagger: 0.1, ease: 'back.out(1.7)' }, 0.3)
    .from('.fotos li', { y: 30, autoAlpha: 0, duration: 0.5, stagger: 0.12 }, 0.5)
    .from('.lado .tarjeta', { x: 24, autoAlpha: 0, duration: 0.5, stagger: 0.12 }, 0.4);
}
// FIN PASO 8


// PASO 9: el reloj se acomoda
// Al soltar una tarea, pintar() ya dibujó el reloj nuevo, con cada arco en su hora final. animarCambio
// lo hace llegar despacio: recibe dónde estaba cada arco ANTES (inicio y fin, en minutos) y anima esos
// números hasta los de ahora. GSAP no solo anima CSS: anima cualquier propiedad numérica de cualquier
// objeto. En cada cuadro (onUpdate), el arco se vuelve a calcular con arcoDe() y su «d» cambia.
// La tarea que moviste tarda un poco más que las que se corrieron para hacerle sitio. Su etiqueta
// aparece al final, y en la lista la tarea brilla un momento. Una tarea nueva, que no tenía arco,
// se dibuja desde cero. Devuelve cuántos segundos dura, para contarlo en el registro.
import { arcoDe } from './vista';
import type { Bloque } from './dia';

export function animarCambio(svg: SVGSVGElement, antes: Map<string, { inicio: number; fin: number }>, bloques: Bloque[], movida: string): number {
  const duracion = 0.9;
  if (quieto()) return 0;
  for (const b of bloques) {
    const id = b.tarea.id;
    const arco = svg.querySelector<SVGPathElement>(`.arco[data-id="${CSS.escape(id)}"]`);
    if (!arco) continue;
    const viejo = antes.get(id);
    if (!viejo) {
      gsap.fromTo(arco, { strokeDasharray: largo, strokeDashoffset: largo }, { strokeDashoffset: 0, duration: duracion, ease: 'power2.out' });
    } else if (viejo.inicio !== b.inicio || viejo.fin !== b.fin) {
      const t = { inicio: viejo.inicio, fin: viejo.fin };
      arco.setAttribute('d', arcoDe(t.inicio, t.fin));
      gsap.to(t, {
        inicio: b.inicio,
        fin: b.fin,
        duration: id === movida ? duracion : 0.6,
        ease: 'power3.inOut',
        onUpdate: () => arco.setAttribute('d', arcoDe(t.inicio, t.fin)),
      });
    } else continue;
    gsap.from(svg.querySelectorAll(`.etq[data-id="${CSS.escape(id)}"], .guia[data-id="${CSS.escape(id)}"]`), { autoAlpha: 0, duration: 0.3, delay: duracion * 0.7 });
  }
  const tarea = document.querySelector(`.tarea[data-id="${CSS.escape(movida)}"]`);
  if (tarea) gsap.fromTo(tarea, { boxShadow: '0 0 0 2px rgba(247, 223, 30, 1)' }, { boxShadow: '0 0 0 2px rgba(247, 223, 30, 0)', duration: 1.4, ease: 'power2.in', clearProps: 'boxShadow' });
  return duracion;
}
// FIN PASO 9
