# 2. Notas en Markdown seguras

![Notas: a la izquierda, el Markdown de la nota «Me llegó por WhatsApp» con colores, donde un onerror y un enlace a javascript: se ven en rojo, y abajo un informe verde: «DOMPurify revisó la nota y quitó 4 cosas»; a la derecha, la misma nota hecha página en una compu y en un teléfono, con la foto de Machu Picchu y, donde estaba el ataque, etiquetas verdes que dicen «DOMPurify quitó onerror»](captura.png)

**Notas** es una libreta en Markdown: lo que escribes a la izquierda se ve a la derecha como una página de verdad, en una compu y en un teléfono a la vez. La convierte **marked** y la limpia **DOMPurify**. Una de las notas es una trampa: trae escondido un ataque XSS que lee tu cookie. Con un botón la ves con solo marked (y el ataque corre), con marked y DOMPurify (y no) o con tu parser del proyecto 18.

- **Nivel:** Fácil
- **Guía paso a paso:** [domina-js.pages.dev/librerias/notas-markdown](https://domina-js.pages.dev/librerias/notas-markdown)
- **Demo:** [domina-js-proyectos.pages.dev/librerias/02-notas-markdown/final/](https://domina-js-proyectos.pages.dev/librerias/02-notas-markdown/final/)

## Qué vas a usar

- **marked**, para convertir Markdown en HTML, con tablas, casillas y tachado.
- **DOMPurify**, para quitarle al HTML lo que puede correr código, saber qué quitó y marcarlo con un gancho (hook).
- Tu parser del **proyecto 18**, pasado a TypeScript, para comparar.
- **Vite**, **TypeScript**, **Vitest** (con **jsdom**) y **ESLint**, como en el proyecto 1.
- Consultas de contenedor (`@container`), para que la misma página se acomode a la compu y al teléfono.

## Cómo abrirlo

Necesitas [Node](https://nodejs.org) 20.19 o más nuevo. En una terminal, dentro de `final/` (o de `inicial/`, si sigues la guía):

```sh
npm install
npm run dev       # http://localhost:5173
```

`npm test` corre las pruebas, y `npm run build` arma la versión final en `dist/`. La demo en línea es esa carpeta.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- [Plaza de Armas de Arequipa de noche](https://commons.wikimedia.org/wiki/File:Plaza_de_Armas_de_Arequipa_de_noche..JPG), de Ricardo66, CC BY-SA 3.0.
- [Ceviche peruano](https://commons.wikimedia.org/wiki/File:Ceviche_peruano_es_inscrita_en_la_Lista_Representativa_de_Patrimonio_Cultural_Inmaterial_de_la_Humanidad_-_53381967964.jpg), del Ministerio de la Producción del Perú, dominio público.
- [Machu Picchu](https://commons.wikimedia.org/wiki/File:99_-_Machu_Picchu_-_Juin_2009.edit3.jpg), de Martin St-Amant (S23678), CC BY-SA 3.0.
- Fuentes: [Manrope](https://github.com/googlefonts/manrope) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/src/fuentes/`).
