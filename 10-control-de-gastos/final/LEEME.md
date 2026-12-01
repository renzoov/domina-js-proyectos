# Control de gastos: el proyecto terminado

Abre `index.html` con doble clic. Las tasas de cambio llegan de internet; sin conexión, la app usa unas tasas fijas y lo dice.

- Arriba, el billete: el anillo con el porcentaje del presupuesto, el total en soles y cada categoría con su tope. Alojamiento se pasó del suyo.
- Los filtros se combinan: texto, tramo del viaje, categorías y monedas. Prueba EUR + Comida.
- Toca un sello para editarlo o borrarlo. «Agregar gasto» abre el mismo formulario; la fecha va como día/mes/año. Puedes elegir una foto (se achica antes de guardarla); si no, el gasto lleva la foto de su categoría.
- «Deshacer» (o Ctrl + Z) vuelve atrás cualquier cambio.
- «Metro» muestra los mismos gastos como un plano: cada categoría es una línea. Toca una línea de la leyenda para filtrarla.
- Los dos botones CSV importan y exportan los gastos (se exporta lo que dejan ver los filtros).

Todo se guarda en tu navegador (localStorage). Para volver a los ejemplos, borra los datos del sitio (en Chrome: F12 › Application › Storage › Clear site data).

En la consola, `redibujos` dice cuántas veces corrieron los efectos: cambia varias cosas seguidas y mira cuánto sube.

El código está en `app.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/control-de-gastos
Demo en línea: https://domina-js-proyectos.pages.dev/10-control-de-gastos/final/

## Llévalo más lejos

- Rehacer (Ctrl + Shift + Z): un segundo historial con lo que se deshizo.
- `computado(fn)`: un valor derivado (como el total) que se recalcula solo cuando cambia lo que lee, y se guarda mientras tanto.
- Convertir con la tasa del día de cada gasto, guardándola junto al gasto, en vez de la tasa de hoy.
- Guardar las fotos en IndexedDB como Blob, como en el proyecto 9, en vez de como texto en localStorage.

Fotos: Wikimedia Commons (CC BY, CC BY-SA, CC0, GFDL o dominio público), créditos en `fotos/CREDITOS.md`.
Fuentes: Overpass y Overpass Mono, con licencia SIL Open Font License 1.1 (`fuentes/OFL.txt`).
