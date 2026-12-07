# Importador de contactos: el proyecto terminado

Socios importa la lista de un club desde un CSV. Usa tres librerías: **Papa Parse** (leer y escribir CSV), **Zod** (revisar cada fila) y **uuid** (un id para cada socio). Está escrito en **TypeScript** y se arma con **Vite**. Necesitas Node 20.19 o más nuevo (`node --version` te lo dice). Dentro de esta carpeta:

```sh
npm install        # una sola vez: baja las librerías, Vite, TypeScript, Vitest y ESLint a node_modules/
npm run dev        # abre la app en http://localhost:5173 y la recarga cada vez que guardas
npm test           # las pruebas de Vitest (src/*.test.ts)
npm run revisar    # tipos (tsc), estilo (ESLint) y pruebas, todo junto
npm run build      # arma la versión final en dist/
```

Para probarlo:

1. Corre `npm run dev`. Al abrir, lee `public/socios.csv`: 2.384 socios del Club Ciclista Rímac, 43 con algún error. Mira el anillo de la izquierda: cuenta las partes que va leyendo.
2. Toca «Con errores», o uno de los campos, para ver solo esas filas. Busca «nunez»: encuentra a Núñez.
3. Elige a Joaquín Mendoza: su teléfono tiene 5 dígitos. Corrígelo y toca «Guardar y siguiente error»: la fila pasa a «Listos» y salta al próximo error.
4. «Descartar fila» la saca de las cuentas; el aviso de abajo te deja deshacerlo.
5. Suelta otro CSV encima de la página (o usa «Importar CSV»). Sirve con títulos como `email` o `celular`.
6. «Bajar el CSV limpio» descarga solo las filas listas, con su id, el teléfono junto y la fecha como `1994-03-12`.

El código está en `src/`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`, y `main.ts` junta todo.

Guía paso a paso: https://domina-js.pages.dev/librerias/importador-de-contactos

## Lo que no hace

- No guarda nada: si recargas la página, vuelve a leer el CSV de ejemplo y se pierden las correcciones. Para quedártelas, baja el CSV limpio.
- No busca socios repetidos (el mismo correo dos veces).
- Las fotos son las del ejemplo: en un CSV tuyo, la columna `foto` tiene que nombrar un archivo de `public/fotos/`; si no, el socio sale con sus iniciales.
