// arrastre.ts: mover las tareas con el mouse, con el dedo y con el teclado. SortableJS se encarga
// de arrastrar; este archivo le dice cómo, y avisa a main.ts adónde fue a parar cada tarea.

// PASO 7: arrastrar entre mañana, tarde y noche
// Sortable.create() convierte una lista en arrastrable. Las tres listas comparten el grupo «dia»:
// así una tarea puede pasar de una a otra. Con animation, las demás tareas se corren despacio para
// hacerle sitio, en vez de saltar.
// Con el dedo hay un problema: tocar una lista para desplazar la página también es tocar una tarea.
// delay pide mantenerla apretada 200 ms antes de arrastrar, y delayOnTouchOnly hace que esa espera
// sea solo con el dedo: con el mouse se arrastra al instante.
// ghostClass es la clase del hueco que queda donde la vas a soltar; chosenClass, la de la tarea
// elegida; y dragClass, la de la copia que vuela bajo el dedo.
// onEnd avisa cuando la sueltas: e.to es la lista donde cayó, y e.newIndex, su posición ahí.
// Mientras arrastras, onMove marca el momento que la va a recibir.
// Arrastrar no sirve si no usas mouse ni pantalla táctil. Con el teclado, Alt + ↑ y Alt + ↓ mueven
// la tarea que tiene el foco: main.ts decide adónde, con vecino().
import Sortable from 'sortablejs';
import { MOMENTOS, type Lugar, type Momento } from './dia';

const lugarDe = (lista: HTMLElement, indice: number | undefined): Lugar => ({ momento: lista.dataset.momento as Momento, indice: indice ?? 0 });

const marcar = (lista: HTMLElement | null) => {
  for (const g of document.querySelectorAll('.grupo')) g.classList.toggle('sobre', g.contains(lista));
};

export function activarArrastre(alSoltar: (id: string, a: Lugar) => void): Sortable[] {
  return MOMENTOS.map((m) =>
    Sortable.create(document.getElementById(`lista-${m}`)!, {
      group: 'dia',
      animation: 150,
      easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)',
      delay: 200,
      delayOnTouchOnly: true,
      ghostClass: 'hueco',
      chosenClass: 'elegida',
      dragClass: 'volando',
      onStart: (e) => marcar(e.from),
      onMove: (e) => {
        marcar(e.to);
        return true; // true: se puede soltar ahí
      },
      onEnd: (e) => {
        marcar(null);
        const a = lugarDe(e.to, e.newIndex);
        if (e.to === e.from && e.newIndex === e.oldIndex) return; // la soltaste donde estaba
        alSoltar(e.item.dataset.id!, a);
      },
    }),
  );
}

export function activarTeclado(alMover: (id: string, sentido: -1 | 1) => void): void {
  for (const m of MOMENTOS) {
    document.getElementById(`lista-${m}`)!.addEventListener('keydown', (e) => {
      if (!e.altKey || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
      const tarea = (e.target as HTMLElement).closest<HTMLElement>('.tarea');
      if (!tarea) return;
      e.preventDefault();
      alMover(tarea.dataset.id!, e.key === 'ArrowUp' ? -1 : 1);
    });
  }
}
// FIN PASO 7
