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

// Tu código va aquí

// FIN PASO 7
