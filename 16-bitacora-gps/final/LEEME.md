# Bitácora de paseos con GPS: el proyecto terminado

Puedes abrir `index.html` con doble clic, pero conviene servirlo por http (en VS Code, la extensión Live Server): así funcionan el Service Worker y la instalación. Para grabar un paseo de verdad, ábrelo en tu teléfono desde la demo en línea.

- **Grabar:** «Empezar» pide permiso para usar tu ubicación y empieza a grabar. Mientras caminas, tu recorrido se dibuja en amarillo, y el del fantasma, punteado. El aviso de arriba dice si vas adelante o atrás.
- **El ejemplo:** «Probar con un paseo de ejemplo» reproduce un paseo por el malecón, 30 veces más rápido, como si viniera del GPS.
- **Pausar y Terminar:** «Pausar» detiene el tiempo y «Terminar» guarda el paseo.
- **La pantalla:** mientras grabas, queda encendida.
- **Resultado:** al terminar, dice si le ganaste al fantasma y compara cada kilómetro. «Exportar GPX» descarga el recorrido para abrirlo en otras apps.
- **Paseos:** elige el fantasma del próximo paseo. Los paseos con «(ejemplo)» vienen de muestra.
- **Instalar:** en Chrome y Edge, servido por http, aparece el botón «Instalar en el teléfono». Una vez instalada, la app abre aunque no haya conexión.

Los paseos se guardan en tu navegador (IndexedDB), y el fantasma elegido, en localStorage.

El código está en `app.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`. El Service Worker está en `sw.js`, y el manifest en `manifest.webmanifest`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/bitacora-gps
Demo en línea: https://domina-js-proyectos.pages.dev/16-bitacora-gps/final/

## Llévalo más lejos

- **Importar un GPX:** traer un recorrido de otra app y usarlo como fantasma (pista: `DOMParser`).
- **Borrar un paseo** de la lista, con su confirmación.
- **Desnivel:** el GPS también da la altitud (`coords.altitude`). Dibuja cuánto subiste y bajaste.
- **Avisar en voz alta** al pasar cada kilómetro, con `speechSynthesis`, como en el proyecto 15.

Fotos de los paseos de ejemplo: Wikimedia Commons, créditos en `fotos/CREDITOS.md`. Los recorridos de ejemplo son inventados.
Fuente: Space Grotesk, con licencia SIL Open Font License 1.1 (`fuentes/OFL.txt`).
