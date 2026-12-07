# Panel del clima: el proyecto terminado

¿Llevo paraguas? El panel pide el pronóstico de lluvia de la semana a Open-Meteo y lo dibuja con **Chart.js**. El pedido se hace con **fetch** o con **axios**, a elección, para comparar las dos maneras. Está escrito en **TypeScript** y se arma con **Vite**. Necesitas Node 20.19 o más nuevo (`node --version` te lo dice). Dentro de esta carpeta:

```sh
npm install        # una sola vez: baja axios, Chart.js, Vite, TypeScript, Vitest y ESLint a node_modules/
npm run dev        # abre la app en http://localhost:5173 y la recarga cada vez que guardas
npm test           # las pruebas de Vitest (src/*.test.ts); no usan internet
npm run revisar    # tipos (tsc), estilo (ESLint) y pruebas, todo junto
npm run build      # arma la versión final en dist/
```

Para probarlo:

1. Corre `npm run dev`. Necesita internet: el pronóstico viene de Open-Meteo.
2. Arriba a la izquierda eliges la ciudad, y en el segundo gráfico, la de comparar. La respuesta, la lista y la lluvia del fondo cambian con la ciudad.
3. En «Cómo se pidió», cambia entre fetch y axios: la URL y los datos son los mismos, cambia el código.
4. En «Ensayar un error», pide 30 días (el servidor contesta 400) o espera solo 1 milisegundo. Prueba los dos con fetch y con axios: el aviso es el mismo.
5. En las DevTools, en la pestaña *Network*, se ven los pedidos. Si cambias de ciudad muy rápido, el pedido viejo aparece cancelado.
6. Recarga la página: vuelven las ciudades y la manera de pedir que elegiste.

El código está en `src/`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`, y `main.ts` junta todo.

Guía paso a paso: https://domina-js.pages.dev/librerias/panel-del-clima

## Lo que no hace

- Solo conoce las 9 ciudades de `src/ciudades.ts`: no busca ciudades por nombre.
- No guarda el pronóstico: cada vez que abres el panel, lo vuelve a pedir.
- Sin internet, muestra el aviso de error: en el proyecto 6 vas a probarlo sin la API real.
