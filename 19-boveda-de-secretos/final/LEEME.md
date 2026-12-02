# Bóveda de secretos: el proyecto terminado

Abre `index.html` con doble clic en tu navegador.

- **La contraseña:** al centro, sobre su cielo. «Otra» arma una nueva; el largo y las casillas cambian qué letras usa. «Palabras» arma una frase como `tapir-volcán-anís-quena-río-luna-28`.
- **El cielo:** cada estrella es un bit de azar. Las letras de la clave son las estrellas doradas, unidas en una constelación. La misma clave da siempre el mismo cielo.
- **La fuerza:** los bits y cuánto tardaría en adivinarla alguien que prueba mil millones de claves por segundo.
- **Las últimas claves:** abajo, las 12 últimas de esta pestaña. No se guardan: al recargar se pierden.
- **Copiar:** lo copiado se borra del portapapeles a los 30 segundos.
- **Mensaje secreto:** escribe un mensaje, elige una foto (tuya o de ejemplo) y «Cifrar con la contraseña». El enlace lleva todo después del `#`.
- **Abrir un enlace:** ábrelo (o pégalo en «Abrir un enlace»), escribe la contraseña y aparecen el texto y la foto.

El código está en `app.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/boveda-de-secretos
Demo en línea: https://domina-js-proyectos.pages.dev/19-boveda-de-secretos/final/

## Llévalo más lejos

- **Que el enlace se lea una sola vez:** sacar el `#` de la barra de direcciones con `history.replaceState` apenas se abre.
- **Una lista de 7.776 palabras** (la de los dados): cada palabra suma 12,9 bits en vez de 8.
- **Un código QR** del enlace, para pasarlo de la computadora al teléfono.
- **Comprimir el texto** con `CompressionStream` antes de cifrarlo, para que el enlace sea más corto.

Fotos de ejemplo: Wikimedia Commons, créditos en `fotos/CREDITOS.md`.
Fuentes: Fraunces, Figtree y JetBrains Mono, con licencia SIL Open Font License 1.1 (`fuentes/OFL.txt`).
