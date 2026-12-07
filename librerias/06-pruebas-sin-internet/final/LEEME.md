# Pruebas sin internet: el proyecto terminado

El panel del clima, probado sin la API real. **MSW** contesta en lugar de Open-Meteo: en las pruebas de **Vitest** (con `setupServer`, en Node) y en la página (con `setupWorker`, un Service Worker). Está escrito en **TypeScript** y se arma con **Vite**. Necesitas Node 20.19 o más nuevo (`node --version` te lo dice). Dentro de esta carpeta:

```sh
npm install        # una sola vez: baja MSW, Testing Library, jsdom, Vite, Vitest y lo demás a node_modules/
npm run dev        # abre la página en http://localhost:5173 y la recarga cada vez que guardas
npm test           # todas las pruebas de Vitest; ninguna sale a internet
npm run revisar    # tipos (tsc), estilo (ESLint) y pruebas, todo junto
npm run build      # arma la versión final en dist/
```

Para probarlo:

1. Corre `npm test`: pasan las pruebas de los handlers, de las dos maneras de pedir (fetch y axios) y del panel. Desconecta el wifi y córrelas de nuevo: pasan igual.
2. Corre `npm run dev`. En la consola del navegador, MSW avisa «Mocking enabled».
3. Elige un escenario a la derecha: el panel vuelve a pedir y MSW contesta con ese handler, que aparece abajo. «Muy lento» tarda 10 segundos, y el panel se corta a los 8.
4. En las DevTools, en la pestaña *Network*, los pedidos a Open-Meteo aparecen contestados por el Service Worker. En *Application › Service workers* está `mockServiceWorker.js`.
5. Recarga la página: abre en el escenario que elegiste (está en la dirección, `?escenario=…`).

El código está en `src/`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`. Los handlers y los dos arranques de MSW están en `src/mocks/`.

Guía paso a paso: https://domina-js.pages.dev/librerias/pruebas-sin-internet

## Lo que no hace

- Siempre muestra Cusco, y siempre con la misma semana (la de `src/mocks/cusco.json`): es lo que contesta MSW.
- En la página publicada MSW también está prendido, porque la página es para verlo trabajar. En un proyecto de verdad, solo en desarrollo.
- `public/mockServiceWorker.js` es de MSW: no se escribe a mano. Si actualizas MSW, `npx msw init public` lo pone al día.
