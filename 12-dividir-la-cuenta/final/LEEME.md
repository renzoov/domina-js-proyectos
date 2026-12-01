# Dividir la cuenta: el proyecto terminado

Abre `index.html` con doble clic. No necesita internet.

- La boleta de la izquierda tiene los gastos, el total, la parte de cada uno y los saldos: en verde, a quien le deben; en rojo, quien debe. Toca el nombre de arriba para cambiarlo.
- Arriba al centro, las personas: agrega a quien falte. Se puede quitar a quien no pagó ningún gasto.
- «Nuevo gasto»: concepto, monto, quién pagó, la categoría (pone la foto) y entre quiénes se divide. El lápiz de una foto edita su gasto y el tacho lo borra.
- A la derecha, quién le paga a quién, con la menor cantidad de transferencias. Toca un cupón cuando ya se pagó.
- «Copiar enlace de la cuenta»: la cuenta entera va comprimida en el enlace. Quien lo abre ve lo mismo que tú.

Todo se guarda en tu navegador (localStorage). Para volver al ejemplo, borra los datos del sitio (en Chrome: F12 › Application › Storage › Clear site data).

El código está en `app.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/dividir-la-cuenta
Demo en línea: https://domina-js-proyectos.pages.dev/12-dividir-la-cuenta/final/

## Llévalo más lejos

- Gastos con partes distintas: «Ana comió el doble», con un peso por persona.
- Varias monedas, con las tasas del proyecto 10.
- El enlace más corto: guardar los nombres una sola vez y los montos como números en base 36.
- Un código QR del enlace, para mostrarlo en la mesa.

Fotos: Wikimedia Commons (CC BY-SA, CC0 o dominio público), créditos en `fotos/CREDITOS.md`.
Fuentes: IBM Plex Mono y Space Grotesk, con licencia SIL Open Font License 1.1 (`fuentes/OFL.txt`).
