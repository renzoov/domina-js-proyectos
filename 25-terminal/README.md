# 25. Terminal en el navegador

![Caracol, una terminal en el navegador: a la izquierda, la terminal oscura con ls -l coloreando los permisos letra por letra, una tubería cat | grep -i "ají" | wc -l que responde 13 y la foto de Machu Picchu mostrada con ver; a la derecha, el manual de grep sobre un cartón verde azulado, con sus opciones y ejemplos, y en el canto las pestañas de colores de las cinco familias de comandos](captura.png)

Una terminal que guarda tus archivos **en el disco privado del navegador** (OPFS): lo que escribes sigue ahí mañana, aunque cierres la pestaña. Tiene `ls`, `cd`, `cat`, `grep`, `sort` y compañía, **tuberías** con `|`, `>` y `>>`, **permisos** que se cambian bit a bit con `chmod`, un **historial** que se recorre con las flechas y **Tab** para completar. Al lado, como un manual de los 80 abierto sobre la mesa, la página de cada comando en el cartón del color de su familia.

- **Nivel:** Avanzado
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/terminal](https://domina-js.pages.dev/proyectos/terminal)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/25-terminal/final/)

## Qué vas a usar

- El Origin Private File System: `navigator.storage.getDirectory()`, manijas de carpetas y archivos, `createWritable` y `for await` sobre `entries()`.
- Generadores y generadores asíncronos: cada comando es un `async function*`, y una tubería es una cadena de generadores que se piden líneas de a una.
- `yield*` para delegar, también en funciones que se llaman a sí mismas (`tree`, `du`).
- Operadores bit a bit (`&`, `|`, `~`, `<<`, `>>`) y números en octal para los permisos.
- `Intl.Collator` para ordenar en español, `Blob` y `URL.createObjectURL` para las fotos, y `navigator.storage.estimate()` para el espacio.

## Cómo abrirlo

El navegador no deja usar su disco privado si abres `index.html` con doble clic. Ábrelo con un servidor local: en VS Code, instala la extensión Live Server, haz clic derecho en `index.html` y elige «Open with Live Server». Funciona en Chrome, Edge, Firefox y Safari.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos de ejemplo: Wikimedia Commons, con licencias Creative Commons (autor y enlace de cada una en `final/fotos/CREDITOS.md`).
- Fuentes: [Libre Caslon Text](https://github.com/thundernixon/Libre-Caslon), [Archivo Narrow](https://github.com/Omnibus-Type/ArchivoNarrow) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/fuentes/`).
