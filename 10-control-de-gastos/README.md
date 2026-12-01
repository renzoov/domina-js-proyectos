# 10. Control de gastos con reactividad propia

![Gastos del viaje: un billete de seguridad con el anillo guilloché del 82 % del presupuesto, el total en soles, las categorías con su tope (Alojamiento excedido) y los gastos como sellos con su foto](captura.png)

Los gastos de un viaje Lima → Ciudad de México → Madrid, en soles, pesos mexicanos y euros, convertidos a soles con las tasas del día (guardadas en caché, y con un plan B sin internet). Los filtros se combinan, cualquier cambio se puede deshacer y los gastos se importan y exportan como CSV. Hay dos vistas de los mismos datos: un **billete de seguridad**, con un anillo guilloché y cada gasto como un sello perforado, y un **plano de metro**, donde cada categoría es una línea y cada gasto una estación.

Por dentro, el estado es **reactivo**, como en Vue o con las *signals*: está envuelto en un Proxy que anota qué lee cada función de dibujo y la vuelve a correr cuando eso cambia. Diez cambios seguidos dan un solo redibujo, gracias a `queueMicrotask`.

- **Nivel:** Intermedio
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/control-de-gastos](https://domina-js.pages.dev/proyectos/control-de-gastos)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/10-control-de-gastos/final/)

## Qué vas a usar

Proxy y Reflect, `WeakMap`, `queueMicrotask`, `Object.defineProperty` (un getter no enumerable), `structuredClone` y `Object.freeze` en modo estricto, currificación y composición de funciones, `Object.groupBy`, `toSorted`, `Intl.NumberFormat` (con `formatToParts`) e `Intl.RelativeTimeFormat`, `fetch` con `AbortSignal.timeout` y una caché en localStorage, SVG creado desde JavaScript, `<dialog>` con formulario, y CSV con `Blob` y `File.text()`.

## Cómo abrirlo

Abre `index.html` con doble clic. Las tasas de cambio llegan de internet; sin conexión, la app usa unas tasas fijas y lo dice.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos: Wikimedia Commons, con licencias CC BY, CC BY-SA, CC0, GFDL o de dominio público (autores y enlaces en `final/fotos/CREDITOS.md`).
- Tasas de cambio: [ExchangeRate-API](https://www.exchangerate-api.com) (`open.er-api.com`), gratis y sin clave.
- Fuentes: [Overpass y Overpass Mono](https://github.com/RedHatOfficial/Overpass), con licencia SIL Open Font License 1.1 (ver `final/fuentes/OFL.txt`).
