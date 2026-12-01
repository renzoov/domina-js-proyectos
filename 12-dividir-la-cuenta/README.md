# 12. Dividir la cuenta

![La boleta: a la izquierda, una boleta de papel térmico con los gastos de un viaje a Huacachina y los saldos de cada uno; al centro, las personas, el formulario y las fotos de los gastos; a la derecha, los cupones de quién le paga a quién y el botón para copiar el enlace](captura.png)

Los gastos de un grupo, anotados en una **boleta** de papel térmico que se imprime con cada gasto. Cada gasto dice quién pagó y entre quiénes se divide. La app calcula cuánto puso cada uno, cuánto le toca y **quién le paga a quién con la menor cantidad de transferencias**: cada una es un cupón que se marca al pagarla. Toda la cuenta viaja **en un solo enlace**: comprimida, después del `#`.

Por dentro, la plata va en **céntimos enteros** (para que 0.1 + 0.2 no dé 0.30000000000000004), los saldos salen con `reduce` y el enlace se arma con `CompressionStream` y base64url.

- **Nivel:** Intermedio
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/dividir-la-cuenta](https://domina-js.pages.dev/proyectos/dividir-la-cuenta)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/12-dividir-la-cuenta/final/)

## Qué vas a usar

`reduce`, céntimos enteros y repartir sin perder ni uno, un algoritmo voraz para minimizar transferencias, `Intl.NumberFormat`, `Intl.ListFormat`, `Intl.PluralRules` e `Intl.DateTimeFormat`, `CompressionStream` y `DecompressionStream`, `btoa`/`atob` en base64url, el `#` de la URL y `history.replaceState`, el portapapeles, `<template>`, formularios y validación, y revisar todo lo que viene de afuera antes de usarlo.

## Cómo abrirlo

Abre `index.html` con doble clic. No necesita internet.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos: Wikimedia Commons, con licencias CC BY-SA, CC0 o de dominio público (autores y enlaces en `final/fotos/CREDITOS.md`).
- Fuentes: [IBM Plex Mono](https://github.com/IBM/plex) y [Space Grotesk](https://github.com/floriankarsten/space-grotesk), con licencia SIL Open Font License 1.1 (ver `final/fuentes/OFL.txt`).
