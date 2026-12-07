# 6. Pruebas sin internet

![El doble: a la izquierda, el panel «¿Llevo paraguas?» de Cusco con la lista de la semana y el gráfico de Chart.js. Al medio, la caja de api.open-meteo.com tachada, un tope naranja, y abajo la caja «MSW · tu handler». A la derecha, los seis escenarios (Respuesta normal, Pedido inválido, El servidor se cae, Muy lento, Datos vacíos, Sin red), el código del handler elegido y el registro de los pedidos que vio MSW](captura.png)

**El doble.** El panel del clima del proyecto 5, probado sin la API real. **MSW** (Mock Service Worker) se mete entre el código y la red y contesta en lugar de Open-Meteo, con el escenario que elijas: la respuesta normal, un 400, un 500, una respuesta muy lenta, datos vacíos o sin conexión. Los mismos handlers sirven para las pruebas de **Vitest** (en Node y en jsdom, con **Testing Library**) y para la página, donde se puede cambiar de escenario y ver cómo reacciona el panel.

- **Nivel:** Intermedio
- **Guía paso a paso:** [domina-js.pages.dev/librerias/pruebas-sin-internet](https://domina-js.pages.dev/librerias/pruebas-sin-internet)
- **Demo:** [domina-js-proyectos.pages.dev/librerias/06-pruebas-sin-internet/final/](https://domina-js-proyectos.pages.dev/librerias/06-pruebas-sin-internet/final/)

## Qué vas a usar

- **MSW**: handlers con `http.get()` y `HttpResponse` (JSON, un status, sin cuerpo, `error()`), `delay()`, `setupServer()` para las pruebas y `setupWorker()` para el navegador, `server.use()` y `resetHandlers()`, `{ once: true }` y los eventos del worker.
- **Vitest**: `describe.each()`, `rejects.toMatchObject()`, `setupFiles`, el entorno jsdom y `vi.mock()`.
- **Testing Library** (`@testing-library/dom` y `user-event`): buscar por rol y por nombre, como una persona, con `getBy`, `findBy` y `queryBy`.
- El panel del proyecto 5 (fetch, axios y Chart.js), ya hecho.

## Cómo abrirlo

Necesitas [Node](https://nodejs.org) 20.19 o más nuevo. No hace falta internet: contesta MSW. En una terminal, dentro de `final/` (o de `inicial/`, si sigues la guía):

```sh
npm install
npm run dev       # http://localhost:5173
npm test          # las pruebas, sin salir a internet
```

`npm run build` arma la versión final en `dist/`. La demo en línea es esa carpeta.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Datos del clima: una respuesta real de [Open-Meteo](https://open-meteo.com/), guardada en `src/mocks/cusco.json`, con licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Fuentes: [Sora](https://github.com/sora-xor/sora-font) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/src/fuentes/`).
