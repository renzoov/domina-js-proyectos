# 13. Reserva de asientos

![Boletos: el plano de la platea del Teatro del Malecón en cartulina, con las butacas libres, vendidas y elegidas, y a la derecha la pila de boletos de papel de las butacas elegidas](captura.png)

El plano de la platea de un teatro, dibujado en SVG. Cada butaca que eliges se imprime como un **boleto de papel** con talón, y te la guardamos 5 minutos mientras decides. Lo importante pasa entre pestañas: **si dos pestañas piden la misma butaca, solo una se la lleva**. En la que pierde, el boleto sale roto.

Por dentro, cada butaca elegida es un candado de **Web Locks**, que el navegador le da a una sola pestaña a la vez (y suelta solo si la cierras). Las pestañas se avisan los cambios con **BroadcastChannel**, y la venta se escribe en localStorage dentro de otro candado, para que dos pestañas no se pisen.

- **Nivel:** Intermedio
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/reserva-de-asientos](https://domina-js.pages.dev/proyectos/reserva-de-asientos)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/13-reserva-de-asientos/final/)

## Qué vas a usar

SVG creado desde JavaScript (`createElementNS`), roles ARIA y un «roving tabindex» para moverse con las flechas, `<template>`, Web Locks (`navigator.locks.request` con `ifAvailable` y `navigator.locks.query`), BroadcastChannel, el evento `storage`, `setInterval` con `Date.now()`, `Intl.NumberFormat`, `Intl.ListFormat` e `Intl.PluralRules`.

## Cómo abrirlo

Abre `index.html` con doble clic, y después «Abrir otra pestaña» para probar la carrera. No necesita internet.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Foto: Wikimedia Commons, de dominio público (autor y enlace en `final/fotos/CREDITOS.md`).
- Fuentes: [Oswald](https://github.com/googlefonts/OswaldFont) y [Courier Prime](https://github.com/quoteunquoteapps/CourierPrime), con licencia SIL Open Font License 1.1 (ver `final/fuentes/OFL.txt`).
