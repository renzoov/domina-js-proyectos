# Planificador del día animado: el proyecto terminado

Mi día es un planificador: las tareas se arrastran entre la mañana, la tarde y la noche, y un reloj de 24 horas muestra el día entero, con un arco por tarea. Usa dos librerías: **SortableJS** (arrastrar, también con el dedo) y **GSAP** (animar). Está escrito en **TypeScript** y se arma con **Vite**. Necesitas Node 20.19 o más nuevo (`node --version` te lo dice). Dentro de esta carpeta:

```sh
npm install        # una sola vez: baja las librerías, Vite, TypeScript, Vitest y ESLint a node_modules/
npm run dev        # abre la app en http://localhost:5173 y la recarga cada vez que guardas
npm test           # las pruebas de Vitest (src/*.test.ts)
npm run revisar    # tipos (tsc), estilo (ESLint) y pruebas, todo junto
npm run build      # arma la versión final en dist/
```

Para probarlo:

1. Corre `npm run dev`. La pantalla entra por partes: las listas, las tareas, los arcos del reloj y las fotos.
2. Arrastra «Regar las plantas» al final de la mañana: queda después del dentista, a las 10:55, y su arco viaja por el reloj. El registro de la derecha dice qué hizo Sortable y qué hizo GSAP.
3. Con el teclado: haz Tab hasta una tarea y usa Alt + ↑ y Alt + ↓. En el borde de una lista, pasa al momento de al lado.
4. Mueve muchas tareas a la tarde: la que ya no entra antes de las 18:00 se pone roja («se pasa»).
5. Agrega una tarea abajo a la izquierda, y recarga: el día sigue igual. «Volver al día de ejemplo» lo deja como al principio.
6. En las DevTools, emula un teléfono: para arrastrar hay que mantener apretada la tarea un momento.

El código está en `src/`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`, y `main.ts` junta todo.

Guía paso a paso: https://domina-js.pages.dev/librerias/planificador-animado

## Lo que no hace

- Es un solo día: no hay calendario ni semana.
- Las horas se calculan en el navegador, a la hora de tu computadora, sin zonas horarias.
- No se puede editar ni borrar una tarea: solo moverla, o volver al día de ejemplo.
