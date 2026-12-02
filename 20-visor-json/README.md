# 20. Visor de JSON gigante

![Explorador, un visor de JSON en pizarra con acento azul: a la izquierda los archivos abiertos y cuánto tardó cada parte; al centro fotos.json como un árbol con números de línea y colores, con 100.004 nodos; y a la derecha el registro de Arequipa con su foto, su ruta datos.fotos[2] y sus campos](captura.png)

Un visor de JSON que abre archivos enormes **sin congelarse**: un **Web Worker** los lee en otro hilo, unos **generadores** recorren el árbol de a poco, y una **lista virtual** dibuja solo las filas que se ven. Busca en 100.000 nodos mientras sigues usando la página, muestra cada nodo con su ruta (lista para copiar) y su foto, y cuando el archivo está roto dice **la línea y la columna exactas** del error.

Trae un archivo de ejemplo con 10.000 fotos (100.004 nodos), uno roto, y abre los tuyos.

- **Nivel:** Avanzado
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/visor-json](https://domina-js.pages.dev/proyectos/visor-json)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/20-visor-json/final/)

## Qué vas a usar

Un Web Worker creado desde un Blob, con `postMessage` envuelto en promesas; funciones generadoras (`function*`, `yield` y `yield*`) para recorrer un árbol y para buscar de a trozos sin trabar la página; una lista virtual con `translateY`; un lector carácter por carácter que encuentra la línea exacta de un error de JSON; `performance.mark`, `performance.measure` y un `PerformanceObserver`; `File.text()` y arrastrar y soltar; `navigator.clipboard` e `Intl.NumberFormat`.

## Cómo abrirlo

Abre `index.html` con doble clic: no necesita servidor.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos de los registros de ejemplo: Wikimedia Commons, con licencias Creative Commons (autor y enlace de cada una en `final/fotos/CREDITOS.md`).
- Fuentes: [IBM Plex Sans](https://github.com/IBM/plex) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/fuentes/OFL.txt`).
