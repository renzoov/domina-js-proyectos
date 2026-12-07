# 5. Panel del clima

![El panel «¿Llevo paraguas?»: sobre un fondo oscuro con lluvia cayendo, la pregunta grande y la respuesta «Sí: hoy hay 100 % de probabilidad de lluvia, y mañana, 100 %». Debajo, los siete días de Cusco con una barra por día, y la tarjeta «Cómo se pidió» con el interruptor fetch / axios, la línea de código y la URL. A la derecha, dos gráficos de Chart.js con barras de probabilidad y una línea de milímetros: Cusco arriba y Tokio abajo](captura.png)

**¿Llevo paraguas?** El panel le pide a Open-Meteo el pronóstico de lluvia de la semana para dos ciudades y lo dibuja con **Chart.js**: la probabilidad en barras y los milímetros en una línea, cada uno con su eje. El mismo pedido se puede hacer con **fetch** o con **axios**, con un interruptor, para ver qué agrega cada uno. Y se pueden ensayar errores (un 400, un tiempo vencido) para ver cómo falla cada uno.

- **Nivel:** Intermedio
- **Guía paso a paso:** [domina-js.pages.dev/librerias/panel-del-clima](https://domina-js.pages.dev/librerias/panel-del-clima)
- **Demo:** [domina-js-proyectos.pages.dev/librerias/05-panel-del-clima/final/](https://domina-js-proyectos.pages.dev/librerias/05-panel-del-clima/final/)

## Qué vas a usar

- **fetch**, con todo lo que te deja a ti: `URLSearchParams`, `res.ok`, `res.json()` y `AbortSignal.timeout()`.
- **axios**, para lo mismo con menos código: un cliente con `axios.create()`, `params`, `timeout`, los errores de HTTP como errores y los interceptores.
- **Chart.js**, para los gráficos: un gráfico mixto (barras y línea) con dos ejes, cargando solo las piezas que usa.
- `AbortController` y `Promise.allSettled`, para pedir dos ciudades a la vez sin que una respuesta vieja pise a la nueva.
- **Vite**, **TypeScript**, **Vitest** y **ESLint**, como en los proyectos anteriores.

## Cómo abrirlo

Necesitas [Node](https://nodejs.org) 20.19 o más nuevo, e internet para pedir el pronóstico. En una terminal, dentro de `final/` (o de `inicial/`, si sigues la guía):

```sh
npm install
npm run dev       # http://localhost:5173
```

`npm test` corre las pruebas (no usan internet), y `npm run build` arma la versión final en `dist/`. La demo en línea es esa carpeta.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Datos del clima: [Open-Meteo](https://open-meteo.com/), con licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- Fuentes: [Sora](https://github.com/sora-xor/sora-font) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/src/fuentes/`).
