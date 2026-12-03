# Terminal en el navegador: el proyecto terminado

Ábrelo con un servidor local (Live Server en VS Code): el navegador no deja usar su disco privado con doble clic. La primera vez, Caracol copia a ese disco los archivos de ejemplo de Ana: sus viajes (con tres fotos) y nueve recetas.

- **La terminal:** escribe un comando y aprieta `Intro`. Lo que escribes se pinta con colores: comandos, opciones, textos entre comillas, números y signos.
  - `Tab` completa el comando o la ruta; si hay varias opciones, el segundo `Tab` las muestra.
  - `↑` `↓` recorren el historial, `Ctrl+L` limpia la pantalla y `Ctrl+C` corta lo que corre.
  - Arrastra fotos o archivos a la terminal: se guardan en la carpeta donde estás.
  - En el celular, una fila de teclas trae lo que falta: `Tab`, las flechas, `|`, `~`, `/` y `-`.
- **Los comandos:** `help` los lista por familia. Archivos (`ls`, `cd`, `pwd`, `mkdir`, `touch`, `rm`, `tree`, `ver`, `du`, `df`), texto (`cat`, `echo`, `grep`, `wc`, `head`, `tail`, `sort`, `uniq`, `seq`), permisos (`chmod`) e historial (`history`, `man`, `clear`).
- **Las tuberías:** `|` pasa la salida de un comando al siguiente, `>` la escribe en un archivo y `>>` la agrega al final, y `&&` corre el siguiente solo si el anterior salió bien. `*.txt` se cambia por los archivos que coinciden, y `!!` repite el último comando.
- **El manual:** a la derecha. `man grep` abre la página de grep; cada pestaña del canto abre el índice de su familia, y la de la familia del comando que escribes se asoma. Un clic en un ejemplo lo copia a la línea.

Todo se guarda en el navegador: los archivos, sus permisos (`~/.permisos`) y el historial (`~/.historial`, se ve con `ls -a`). Para empezar de cero, borra los datos del sitio en las DevTools (F12 → Aplicación → Almacenamiento).

El código está en `app.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`. Los archivos de ejemplo están en `semilla.js` y el manual en `manual.js`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/terminal
Demo en línea: https://domina-js-proyectos.pages.dev/25-terminal/final/

## Lo que no hace

Es una terminal de aprendizaje, no un shell de verdad:

- no hay variables (`$HOME`), ni `;`, ni `||`, ni subcomandos con `$( )`;
- `grep` busca con las expresiones regulares de JavaScript, no las de grep;
- los permisos son de mentira para el navegador: los guarda Caracol y los respeta Caracol, pero el disco privado no sabe de dueñas ni grupos;
- no se puede escribir un programa y correrlo (el bit `x` solo sirve para entrar a las carpetas).

## Llévalo más lejos

- **`mv` y `cp`:** las manijas de archivos tienen `move()` en Chrome y Firefox; si no, se copia y se borra.
- **Variables:** guarda `$HOME` y las que se creen con `export NOMBRE=valor`, y cámbialas en `expandir` antes de correr el comando.
- **Un editor:** `nano archivo` podría abrir el texto en la hoja del costado, en un `<textarea>`, y guardarlo con `Ctrl+S`.
- **Buscar en el historial con `Ctrl+R`:** cada tecla filtra `estado.historial` y muestra el más reciente que coincide.

Fotos de ejemplo: Wikimedia Commons, créditos en `fotos/CREDITOS.md`.
Fuentes: Libre Caslon Text, Archivo Narrow y JetBrains Mono, con licencia SIL Open Font License 1.1 (en `fuentes/`).
