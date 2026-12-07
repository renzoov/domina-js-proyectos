# 1. Importador de contactos

![Socios, una bandeja de tres columnas: a la izquierda, el botón Importar CSV, los filtros Todos 2.384, Listos 2.341 y Con errores 43, y un anillo que dice «39 / 39 partes leídas sin trabar la página»; al medio, la lista de socios del Club Ciclista Rímac con sus fotos, y en rosado los que tienen un error; a la derecha, la ficha de Joaquín Mendoza con el teléfono «98765» marcado en rosado, «Tiene 5 dígitos: un celular tiene 9», la fila tal como vino en el CSV y sus dos ids](captura.png)

**Socios** importa la lista del Club Ciclista Rímac desde un CSV de 2.384 filas. Lo lee de a partes sin trabar la página, revisa cada fila y marca el error en la celda exacta, para corregirlo ahí mismo. Al final baja un CSV limpio, con un id para cada socio.

- **Nivel:** Fácil
- **Guía paso a paso:** [domina-js.pages.dev/librerias/importador-de-contactos](https://domina-js.pages.dev/librerias/importador-de-contactos)
- **Demo:** [domina-js-proyectos.pages.dev/librerias/01-importador-de-contactos/final/](https://domina-js-proyectos.pages.dev/librerias/01-importador-de-contactos/final/)

## Qué vas a usar

- **Papa Parse**, para leer el CSV de a partes (comillas, comas dentro de un nombre, finales de línea de Windows) y para escribir el CSV limpio.
- **Zod**, para describir cómo es un socio, limpiar sus datos y decir qué campo está mal y por qué.
- **uuid**, para los ids versión 7, que empiezan con la hora, al lado de `crypto.randomUUID()`, que ya viene con el navegador.
- **Vite**, **TypeScript**, **Vitest** y **ESLint**, como en el proyecto 30.
- Arrastrar y soltar un archivo, y descargar un archivo hecho en el navegador con un `Blob`.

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

- Fotos de los socios: [Pravatar](https://pravatar.cc), retratos de ejemplo. Los nombres y los datos son inventados.
- Fuentes: [Manrope](https://github.com/googlefonts/manrope) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/src/fuentes/`).
