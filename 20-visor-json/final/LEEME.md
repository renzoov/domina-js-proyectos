# Visor de JSON gigante: el proyecto terminado

Abre `index.html` con doble clic en tu navegador.

- **Los archivos:** a la izquierda. `fotos.json` tiene 10.000 fotos (100.004 nodos), `pocas-fotos.json` tiene 12 y `roto.json` tiene un error a propósito. «Abrir archivo» abre uno tuyo; también puedes soltarlo sobre el árbol.
- **El árbol:** cada fila con su número y sus colores. La flecha abre o cierra una rama. Solo se dibujan las filas que se ven, así que bajar es rápido aunque haya miles.
- **El detalle:** toca una fila y la columna de la derecha muestra su ruta, su tipo, sus campos y su foto, si tiene. «Copiar ruta» copia algo como `datos.fotos[2]`.
- **Buscar:** busca en claves y valores mientras escribes. Enter va al siguiente resultado (Mayúsculas+Enter, al anterior).
- **Los errores:** si el archivo está roto, la página dice la línea y la columna exactas, y marca el carácter.
- **Los tiempos:** abajo a la izquierda, cuánto tardó cada parte y cuántas filas hay dibujadas.

El código está en `app.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/visor-json
Demo en línea: https://domina-js-proyectos.pages.dev/20-visor-json/final/

## Llévalo más lejos

- **Buscar con expresiones regulares** o solo en las claves.
- **Editar un valor** y descargar el JSON cambiado.
- **Navegar con el teclado:** flechas para moverse por las filas, derecha e izquierda para abrir y cerrar.
- **Archivos JSON Lines** (`.jsonl`): un objeto por línea, que se puede leer de a trozos con un stream.

Fotos de ejemplo: Wikimedia Commons, créditos en `fotos/CREDITOS.md`.
Fuentes: IBM Plex Sans y JetBrains Mono, con licencia SIL Open Font License 1.1 (`fuentes/OFL.txt`).
