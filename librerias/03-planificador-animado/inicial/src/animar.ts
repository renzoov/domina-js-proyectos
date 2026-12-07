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

// Tu código va aquí

// FIN PASO 8


// PASO 9: el reloj se acomoda
// Al soltar una tarea, pintar() ya dibujó el reloj nuevo, con cada arco en su hora final. animarCambio
// lo hace llegar despacio: recibe dónde estaba cada arco ANTES (inicio y fin, en minutos) y anima esos
// números hasta los de ahora. GSAP no solo anima CSS: anima cualquier propiedad numérica de cualquier
// objeto. En cada cuadro (onUpdate), el arco se vuelve a calcular con arcoDe() y su «d» cambia.
// La tarea que moviste tarda un poco más que las que se corrieron para hacerle sitio. Su etiqueta
// aparece al final, y en la lista la tarea brilla un momento. Una tarea nueva, que no tenía arco,
// se dibuja desde cero. Devuelve cuántos segundos dura, para contarlo en el registro.

// Tu código va aquí

// FIN PASO 9
