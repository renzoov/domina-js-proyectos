# 29. Blog estático por terminal

![El plano de Mochila, en papel azul de arquitecto con su cuadrícula: a la izquierda la caja posts/ con los siete archivos .md, a la derecha la caja sitio/ con cada página y su miniatura, unidas por flechas punteadas con los milisegundos que tardó cada una; a la derecha, dos elevaciones con las fotos de Machu Picchu y Cusco, el sello «Proyecto Mochila · Escala 7 : 7 · Hilos 3 · Dibujó tinta 1.0.0», y abajo la terminal con colores: «tinta build», «repartiendo entre 3 hilos de worker_threads» y una línea por post](captura.png)

**Tinta** es un comando para la terminal que convierte una carpeta de posts en Markdown en un sitio web: `tinta build posts --salida sitio`. Lo usa Ana para su blog de viajes y cocina, **Mochila**. Convierte cada post en un hilo aparte (`worker_threads`), así varios avanzan a la vez. Además del sitio y su feed, deja el **plano**: una página que muestra de qué archivo salió cada página y cuánto tardó.

- **Nivel:** Avanzado
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/blog-por-terminal](https://domina-js.pages.dev/proyectos/blog-por-terminal)

## Qué vas a usar

- Un **comando** de Node: `util.parseArgs`, códigos de salida, colores con `util.styleText` (que respeta `NO_COLOR`), y `"bin"` en el `package.json` para instalarlo con `npm link`.
- **Streams**: `fs.createReadStream` y `readline`, para leer solo el encabezado de cada post.
- Un convertidor de **Markdown** a HTML hecho a mano, con expresiones regulares y todo escapado.
- **Plantillas** con huecos (`{{titulo}}` escapado, `{{{cuerpo}}}` tal cual).
- **`worker_threads`**: varios hilos, cada uno con su trabajo, que se hablan con mensajes.
- `fs/promises` para escribir el sitio, un **RSS** (`feed.xml`) y una **caché** con huellas SHA-256 (`node:crypto`).
- `node:http` para mirar el sitio, y `fs.watch` con **Server-Sent Events** para recargar la página al guardar.
- `Intl.DateTimeFormat` y `Intl.NumberFormat` (las fechas y el peso del sitio, en castellano).

## Cómo abrirlo

Necesitas [Node](https://nodejs.org) 22.13 o más nuevo. En una terminal, dentro de `final/` (o de `inicial/`, si sigues la guía):

```sh
npm run build     # arma el sitio en sitio/
npm run servir    # lo muestra en http://localhost:4000, y lo vuelve a armar al guardar
```

No hay que instalar nada: Tinta no usa librerías. Con `npm link`, queda el comando `tinta` para usarlo en cualquier carpeta.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos: Wikimedia Commons, con licencias Creative Commons o de dominio público (autor y enlace de cada una en `final/fotos/CREDITOS.md`).
- Fuentes: [IBM Plex Sans Condensed e IBM Plex Mono](https://github.com/IBM/plex) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/estaticos/fuentes/`).
