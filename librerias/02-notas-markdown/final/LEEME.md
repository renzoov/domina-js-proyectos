# Notas en Markdown seguras: el proyecto terminado

Notas es una libreta en Markdown que muestra cada nota como página, en una compu y en un teléfono. Usa dos librerías: **marked** (de Markdown a HTML) y **DOMPurify** (le quita al HTML lo que puede correr código). Está escrito en **TypeScript** y se arma con **Vite**. Necesitas Node 20.19 o más nuevo (`node --version` te lo dice). Dentro de esta carpeta:

```sh
npm install        # una sola vez: baja las librerías, Vite, TypeScript, Vitest, jsdom y ESLint a node_modules/
npm run dev        # abre la app en http://localhost:5173 y la recarga cada vez que guardas
npm test           # las pruebas de Vitest (src/*.test.ts)
npm run revisar    # tipos (tsc), estilo (ESLint) y pruebas, todo junto
npm run build      # arma la versión final en dist/
```

Para probarlo:

1. Corre `npm run dev`. Se abre «Arequipa en dos días». Escribe en el Markdown de la izquierda: la página cambia a la vez en la compu y en el teléfono.
2. Abre «Me llegó por WhatsApp», la nota trampa. En el editor, el `onerror`, el `<script>` y el `javascript:` se ven en rojo. En la página hay etiquetas verdes donde DOMPurify los quitó, y el informe de abajo dice qué código traían.
3. Arriba, toca «Solo marked»: el `onerror` corre y aparece el aviso del robo, con la cookie que leyó.
4. Toca «Tu parser del 18»: también quita el ataque, pero en «Arequipa en dos días» la tabla se ve como texto.
5. «Ver el código», en la barra de la compu, muestra el HTML que le llegó a la página.
6. «Nueva nota» agrega una, y «Borrar nota» la quita, con Deshacer. Todo queda guardado en el navegador.

El código está en `src/`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`, y `main.ts` junta todo. `proyecto18.ts` (tu parser) y `resaltado.ts` (los colores del editor) ya venían hechos.

Guía paso a paso: https://domina-js.pages.dev/librerias/notas-markdown

## Lo que no hace

- Las fotos tienen que estar en `public/fotos/`: no puedes subir una imagen tuya.
- No hay sincronización: las notas viven en el `localStorage` de este navegador.
- El ataque de la trampa es de mentira: `robar()` solo muestra la cookie. Uno de verdad la mandaría a otro servidor con `fetch`.
