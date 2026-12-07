// vista.ts: lo que se ve. Las tres listas, el resumen de cada momento, el reloj de 24 horas y la
// hora del centro. Recibe datos y dibuja: lo que decide está en dia.ts, y las cuentas, en reloj.ts.

// PASO 5: las tres listas y el resumen
// Cada tarea es un <li> con su icono, su título y su hora, y un asa (⋮⋮) para arrastrarla. Lleva
// su id en data-id: así, al soltarla, se sabe cuál era. El título entra con textContent, que nunca se
// lee como HTML: una tarea llamada «<b>hola</b>» se ve tal cual. Los iconos sí entran con innerHTML,
// pero son SVG escritos aquí mismo, no algo que escribió alguien.
// pintarResumen() pone, en las fotos de abajo y en la tarjeta de la derecha, cuántas tareas y
// cuánto tiempo tiene cada momento.

// Tu código va aquí

// FIN PASO 5


// PASO 6: el reloj de 24 horas
// El reloj es un <svg> que se dibuja entero cada vez: un anillo de fondo, los tres tramos del día
// apenas marcados, las horas, un arco por tarea con el color de su momento y su etiqueta afuera. Los
// elementos de SVG se crean con createElementNS: con createElement serían etiquetas HTML y no se
// verían. Cada arco y cada etiqueta llevan el data-id de su tarea, para animarlos en el paso 9.
// Las etiquetas se reparten por lado (derecha e izquierda) y separar() las aleja si quedan pegadas.
// Una línea fina une cada etiqueta con su arco.
// pintarHora() pone en el centro la hora de ahora y la tarea que sigue.

// Tu código va aquí

// FIN PASO 6
