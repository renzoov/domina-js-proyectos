# 15. Recetario en modo cocina

![Mantel de hule: la receta del lomo saltado en una hoja sobre un mantel estampado con limones y cerezas, con los ingredientes para 6 porciones, el paso 4 en grande y, a la derecha, tres temporizadores como imanes redondos de colores](captura.png)

Tres recetas sobre el **mantel de hule** de la cocina. Cambias las porciones y las cantidades se reescriben con fracciones de cocina: «1 ½ tazas», «¾ de taza», «1,5 kg». Sigues los pasos de a uno, y cada paso que pide esperar pone un **temporizador**. Los temporizadores son **imanes** que corren a la vez, laten cuando falta poco y suenan al terminar. La aplicación lee los pasos en voz alta, deja la **pantalla siempre encendida** y arma la **lista de compras** por pasillo, lista para imprimir.

- **Nivel:** Intermedio
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/recetario](https://domina-js.pages.dev/proyectos/recetario)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/15-recetario/final/)

## Qué vas a usar

Fracciones de cocina, `Intl.NumberFormat` con unidades (`style: 'unit'`), `Intl.PluralRules`, promesas con `setTimeout` y `AbortController` para cancelarlas, varios temporizadores a la vez con un `Map`, Web Audio (`AudioContext` y osciladores), `navigator.vibrate`, `speechSynthesis`, la Screen Wake Lock API (`navigator.wakeLock`), `Object.groupBy`, `<dialog>` y una hoja de estilos `@media print`.

## Cómo abrirlo

Abre `index.html` con doble clic. No necesita internet. La pantalla encendida funciona en Chrome, Edge, Safari y Firefox recientes. Si tu navegador no la tiene, el botón no aparece.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos: Wikimedia Commons, con licencias Creative Commons o de dominio público (autor y enlace de cada una en `final/fotos/CREDITOS.md`).
- Fuentes: [Young Serif](https://github.com/noirblancrouge/YoungSerif) y [Chivo](https://github.com/Omnibus-Type/Chivo), con licencia SIL Open Font License 1.1 (ver `final/fuentes/OFL.txt`).
