# Reserva de asientos: el proyecto terminado

Abre `index.html` con doble clic. No necesita internet.

- Toca una butaca libre del plano: se pone roja y su boleto se imprime a la derecha. Te la guardamos 5 minutos (la cuenta regresiva está en el talón).
- Con el teclado: Tab entra al plano, las flechas se mueven entre butacas y Enter elige o suelta.
- «Abrir otra pestaña» abre la misma página al lado. Elige una butaca en una: en la otra aparece con borde punteado, «en otra pestaña», y no se puede elegir. Si la piden las dos a la vez, solo una se la lleva; en la otra, el boleto sale roto.
- Cierra la pestaña que tenía butacas: en la otra vuelven a estar libres.
- «Reservar» vende tus butacas: los boletos quedan con el sello «Reservado» y en todas las pestañas pasan a vendidas.
- «Vaciar la sala» devuelve las ventas a como estaban al abrir la función.

Las ventas se guardan en tu navegador (localStorage), y las comparten todas las pestañas.

El código está en `app.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/reserva-de-asientos
Demo en línea: https://domina-js-proyectos.pages.dev/13-reserva-de-asientos/final/

## Llévalo más lejos

- Elegir varias butacas juntas: arrastrar sobre una fila para tomar un grupo de una vez.
- Palcos y una platea alta, cada uno con su propio plano y su precio.
- Las mismas reglas con un servidor de verdad: un candado por butaca en la base de datos, y los avisos por WebSocket.
- Un código QR en cada boleto reservado.

Foto: Wikimedia Commons (dominio público), créditos en `fotos/CREDITOS.md`.
Fuentes: Oswald y Courier Prime, con licencia SIL Open Font License 1.1 (`fuentes/OFL.txt`).
