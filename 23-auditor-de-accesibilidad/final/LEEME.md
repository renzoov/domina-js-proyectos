# Auditor de accesibilidad: el proyecto terminado

Abre `index.html` con doble clic en tu navegador. Es un blog de viajes con **nueve errores de accesibilidad a propósito**, y el auditor se abre solo a la derecha.

- **La barra:** cuántos problemas hay de cada gravedad, «Revisar» para revisar de nuevo, y la ✕ para cerrar el auditor (también con `Esc`).
- **La radiografía:** la página entera en chico. Cada elemento es un contorno celeste, cada renglón de texto una raya, las fotos van en negativo, y cada problema es una mancha naranja con su número.
  - El recuadro claro marca la parte de la página que estás viendo.
  - Un clic en una mancha elige ese problema; en otro lado, lleva la página ahí.
- **El informe:** los problemas, primero los graves. Arriba se filtran por gravedad, y con las flechas `↑` `↓` pasas de uno a otro.
- **El detalle del elegido:** qué pasa y por qué importa, el código del elemento y el del arreglo, con colores. En la página, el elemento queda enmarcado en naranja.
  - **Copiar el arreglo** lo copia al portapapeles.
  - **Probar en la página** aplica un arreglo de prueba en la página misma: el auditor lo nota, revisa de nuevo y pasa al siguiente. Al recargar, todo vuelve a estar como antes.
  - **Ignorar** lo saca de la cuenta y lo deja al final con el sello «Ignorado». Se recuerda en el navegador, y «Recuperar» lo devuelve.
- **En el celular** el panel ocupa la pantalla: «Ver página» lo baja para ver la página con el elemento enmarcado.

El código está en `auditor.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`. El panel tiene su CSS aparte, `auditor.css`, que se carga dentro del Shadow DOM.

Guía paso a paso: https://domina-js.pages.dev/proyectos/auditor-de-accesibilidad
Demo en línea: https://domina-js-proyectos.pages.dev/23-auditor-de-accesibilidad/final/

## Usarlo en cualquier página

Arrastra el enlace **Radiografía** del pie del blog a la barra de marcadores. En otra página, un clic en el marcador carga `auditor.js` de la demo en línea y abre el panel.

- **Algunos sitios no lo dejan:** su política de seguridad (CSP) prohíbe cargar código de otro lado, y el marcador no hace nada. Ahí puedes pegar el contenido de `auditor.js` en la consola (F12).
- **El auditor vive en el ámbito global de la página:** si la página ya usa los mismos nombres (`estado`, `pintar`…), el navegador avisa que ya existen y no carga.

## Lo que no revisa

Es un auditor de aprendizaje: revisa siete cosas, y bien. Los de verdad (como axe, el de las DevTools de Chrome o Lighthouse) revisan casi cien. No mira, por ejemplo:

- el texto sobre una imagen de fondo (no se puede saber qué color hay detrás);
- si el orden del teclado tiene sentido, o si el foco se ve;
- los roles y atributos ARIA mal puestos;
- los Shadow DOM cerrados (`mode: 'closed'`), que por diseño no se pueden abrir.

## Llévalo más lejos

- **Una regla nueva:** los botones y enlaces chicos, con menos de 24 × 24 píxeles para tocar. Es una clase más que extiende `Regla`, y se agrega con `REGLAS.push(...)`.
- **Exportar el informe:** un botón que arme un texto con todos los hallazgos, su selector y su arreglo, y lo copie.
- **Ver el orden del teclado:** dibujar en la radiografía una línea que una los elementos que reciben foco, en el orden en que los recorre `Tab`.
- **Revisar un iframe del mismo sitio:** `iframe.contentDocument` es otro documento; el TreeWalker puede entrar en él como entra en los Shadow DOM.

Fotos del blog: Wikimedia Commons, créditos en `fotos/CREDITOS.md`.
Fuentes: IBM Plex Sans Condensed e IBM Plex Mono, con licencia SIL Open Font License 1.1 (`fuentes/OFL.txt`).
