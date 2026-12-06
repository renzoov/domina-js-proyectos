# 30. Kanban offline

![Chamba, la pantalla de una cocina pero de tareas: las filas Ideas, Por hacer, Haciendo y Hecho, cada una con sus tarjetas en fila y su número grande a la izquierda; en Haciendo, «plancha llena» y tres tarjetas con su reloj, «4 días» en ámbar, «6 días» en rojo y «1 día» en verde; a la derecha, el detalle de «Probar la receta de anticuchos» con su foto, su lista y el botón «Mover a Hecho»](captura.png)

**Chamba** es un tablero de tareas para la Feria Sabores de Barranco, que organizan Ana, Diego, Tomás y Lucho. Se ve como la pantalla de una cocina: cada columna es una fila de comandas, y en Haciendo cada tarea lleva su reloj, que pasa de verde a ámbar y a rojo con los días. Funciona sin internet y se instala como una app.

- **Nivel:** Proyecto final
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/kanban-offline](https://domina-js.pages.dev/proyectos/kanban-offline)
- **Demo:** [domina-js-proyectos.pages.dev/30-kanban-offline/final/](https://domina-js-proyectos.pages.dev/30-kanban-offline/final/)

## Qué vas a usar

- **Vite** para el servidor de desarrollo y para armar la versión final, y **TypeScript** en todo el código (tipos, uniones, `satisfies`, funciones de aserción).
- **Vitest** para las pruebas y **ESLint** para revisar el código.
- El proyecto ordenado en módulos: tipos, fechas, vista, tablero, almacén…
- Un **Web Component** (`<chamba-tarea>`).
- **Arrastrar y soltar**, y la misma acción con el **teclado**, anunciada para lectores de pantalla.
- **IndexedDB**, para guardar en el equipo.
- Un **Service Worker** y un **manifiesto**, para que funcione sin conexión y se pueda instalar.
- **BroadcastChannel**, para que dos pestañas se mantengan al día.
- **Deshacer y rehacer**, con funciones que devuelven un tablero nuevo en vez de cambiar el de antes.
- **Exportar e importar** el tablero como archivo `.json`, revisando lo que llega antes de confiar en él.

## Cómo abrirlo

Necesitas [Node](https://nodejs.org) 20.19 o más nuevo. En una terminal, dentro de `final/` (o de `inicial/`, si sigues la guía):

```sh
npm install
npm run dev       # http://localhost:5173
```

`npm test` corre las pruebas, y `npm run build` arma la versión final en `dist/`. La demo en línea es esa carpeta.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos: Wikimedia Commons, con licencias Creative Commons o de dominio público (autor y enlace de cada una en `final/public/fotos/CREDITOS.md`).
- Fuentes: [Barlow y Barlow Condensed](https://github.com/jpt/barlow) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/src/fuentes/`).
