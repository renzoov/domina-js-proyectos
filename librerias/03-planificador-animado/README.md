# 3. Planificador del día animado

![Mi día: a la izquierda, las tareas de la mañana, la tarde y la noche, con su hora; «Revisar los correos» acaba de bajar al final de la mañana y brilla en amarillo. Al centro, un reloj de 24 horas con un arco de color por tarea y su nombre afuera, y en medio la hora y la tarea que sigue. Abajo, fotos de Lima de mañana, de tarde y de noche, y a la derecha, el registro: «GSAP llevó su arco de las 08:00 a las 10:55 en 0,9 s»](captura.png)

**Mi día** es un planificador: las tareas se arrastran entre la mañana, la tarde y la noche, con el mouse, con el dedo o con el teclado, y la hora de cada una se recalcula sola. Al centro, el día entero es un reloj de 24 horas con un arco por tarea. Cuando sueltas una, **SortableJS** la deja en su lugar y **GSAP** lleva su arco despacio hasta su hora nueva. La pantalla entra con una línea de tiempo de GSAP.

- **Nivel:** Fácil
- **Guía paso a paso:** [domina-js.pages.dev/librerias/planificador-animado](https://domina-js.pages.dev/librerias/planificador-animado)
- **Demo:** [domina-js-proyectos.pages.dev/librerias/03-planificador-animado/final/](https://domina-js-proyectos.pages.dev/librerias/03-planificador-animado/final/)

## Qué vas a usar

- **SortableJS**, para arrastrar entre tres listas, también con el dedo (con una espera para no confundirlo con el scroll).
- **GSAP**, para la entrada de la pantalla con una línea de tiempo, y para animar los números de cada arco del reloj.
- SVG hecho con código: arcos (`A` en el atributo `d`) calculados con seno y coseno.
- **Vite**, **TypeScript**, **Vitest** y **ESLint**, como en los proyectos 1 y 2.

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

- [Malecón de Miraflores](https://commons.wikimedia.org/wiki/File:Malec%C3%B3n_de_Miraflores_-_Lima.jpg), de Angela Vanessa Ortiz, CC BY-SA 4.0.
- [Barranco Sunset](https://commons.wikimedia.org/wiki/File:Barranco_Sunset.jpg), de Ejrms, CC BY-SA 4.0.
- [Miraflores de noche](https://commons.wikimedia.org/wiki/File:Miraflores_-_Lima,_Peru_at_Night.jpg), de geezaweezer, CC BY 2.0.
- Fuentes: [Manrope](https://github.com/googlefonts/manrope) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/src/fuentes/`).
