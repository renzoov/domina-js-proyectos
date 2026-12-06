# Blog estático por terminal: el proyecto terminado

Tinta es un **comando**: se corre en la terminal. Necesitas Node 22.13 o más nuevo (`node --version` te lo dice). Dentro de esta carpeta:

```sh
node tinta.js --ayuda
node tinta.js lista                         # los posts, del más nuevo al más viejo
node tinta.js build posts --salida sitio    # arma el sitio (es npm run build)
node tinta.js servir --vigilar              # lo muestra en http://localhost:4000 (es npm run servir)
```

No hay nada que instalar: no usa librerías. Con `npm link` queda el comando `tinta`, para usarlo desde cualquier carpeta (y `npm unlink -g tinta` lo saca).

Para probarlo:

1. Corre `npm run servir` y abre http://localhost:4000: es Mochila, el blog de Ana.
2. Abre `posts/cusco-en-4-dias.md` en tu editor, cambia algo y guarda: la terminal muestra que se armó de nuevo (solo ese post), y la página se recarga sola.
3. Abre http://localhost:4000/plano: el plano de cómo se armó el sitio.
4. Escribe un post nuevo en `posts/`, con su encabezado como los otros, y su foto en `fotos/`.

El código está en `tinta.js` y `markdown.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`. Las plantillas están en `plantillas/`, y lo que se copia tal cual (los estilos, las fuentes y `plano.js`) en `estaticos/`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/blog-por-terminal

## Lo que no hace

- El Markdown es el de todos los días (títulos, listas, citas, código, enlaces y fotos): no tiene tablas, ni listas dentro de listas, ni HTML escrito a mano en el post (se ve tal cual, escapado).
- `--vigilar` mira los posts y las fotos, no las plantillas: si cambias una plantilla, vuelve a correr el comando.
