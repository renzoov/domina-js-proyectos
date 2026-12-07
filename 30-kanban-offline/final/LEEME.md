# Kanban offline: el proyecto terminado

Chamba es un tablero de tareas que funciona sin internet y se instala como una app. Está escrito en **TypeScript** y se arma con **Vite**. Necesitas Node 20.19 o más nuevo (`node --version` te lo dice). Dentro de esta carpeta:

```sh
npm install        # una sola vez: baja Vite, TypeScript, Vitest y ESLint a node_modules/
npm run dev        # abre la app en http://localhost:5173 y la recarga cada vez que guardas
npm test           # las pruebas de Vitest (src/*.test.ts)
npm run revisar    # tipos (tsc), estilo (ESLint) y pruebas, todo junto
npm run build      # arma la versión final en dist/
npm run preview    # muestra dist/ en http://localhost:4173
```

Para probarlo:

1. Corre `npm run dev`. Es el tablero de la Feria Sabores de Barranco, que organizan Ana, Diego, Tomás y Lucho.
2. Arrastra una tarea a otra fila, o hazlo con el teclado: Tab hasta la tarea, Espacio para tomarla, las flechas para moverla y Espacio para soltarla. Haciendo no acepta más de 3.
3. Toca una tarea para ver su detalle: desde ahí la editas (si escribiste mal el título) o la borras. Ctrl+Z deshace el último cambio y Ctrl+Shift+Z lo rehace.
4. Abre la misma dirección en otra pestaña y mueve algo en una: la otra se actualiza sola.
5. Recarga la página: todo sigue ahí, porque se guarda en IndexedDB, en tu equipo.
6. Para probarla sin conexión, arma la versión final (`npm run build` y `npm run preview`). Ábrela una vez, recarga la página, y en las herramientas del navegador (pestaña Red) elige «Sin conexión»: la app vuelve a abrir. El navegador también te ofrece instalarla.

El código está en `src/`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`, y `main.ts` junta todo. El Service Worker está en `public/sw.js`. Vite copia `public/` tal cual al armar.

Guía paso a paso: https://domina-js.pages.dev/proyectos/kanban-offline

## Lo que no hace

- Cada equipo tiene sus propios datos: dos computadoras no se sincronizan entre sí. Para pasar un tablero a otra, expórtalo a un archivo e impórtalo allá.
- «Editar» cambia el título, la etiqueta, quién la hace y la fecha de una tarea, pero no su lista: las líneas de la lista vienen en los datos de ejemplo, y una tarea nueva no trae.
- Las fotos son las de ejemplo: una tarea nueva no lleva foto.
