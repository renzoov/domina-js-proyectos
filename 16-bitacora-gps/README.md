# 16. Bitácora de paseos con GPS

![Contra tu fantasma: tres pantallas de la app en azul petróleo. Grabando por el malecón, con el aviso celeste «Vas 33 s atrás», tu recorrido amarillo junto al del fantasma punteado y las cifras; el resultado con la tabla por kilómetro; y la lista de paseos guardados para elegir el próximo fantasma](captura.png)

Graba un paseo con el GPS y míralo dibujado, **sin librerías de mapas**. Cada paseo compite contra uno anterior, **tu fantasma**: su recorrido avanza punteado junto al tuyo, y un aviso dice si vas adelante o atrás. Al terminar, la app compara cada kilómetro y te deja exportar el paseo a GPX. La pantalla queda encendida mientras grabas, los paseos se guardan en el teléfono, y la app se instala y funciona sin conexión.

¿No puedes salir a caminar ahora? «Probar con un paseo de ejemplo» reproduce un paseo por el malecón de Miraflores, 30 veces más rápido.

- **Nivel:** Intermedio
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/bitacora-gps](https://domina-js.pages.dev/proyectos/bitacora-gps)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/16-bitacora-gps/final/)

## Qué vas a usar

`navigator.geolocation.watchPosition`, la fórmula de Haversine, SVG creado desde JavaScript con `ResizeObserver`, `Intl.NumberFormat` con unidades, `Temporal.Instant` y `Temporal.Duration`, la Screen Wake Lock API, IndexedDB y `navigator.storage.persist()`, un template tag que escapa XML para exportar a GPX, un Service Worker con su caché y un manifest para instalar la app.

## Cómo abrirlo

Puedes abrir `index.html` con doble clic, y el paseo de ejemplo funciona así. Para lo demás conviene servirlo por http (en VS Code, la extensión Live Server): el Service Worker no trabaja con `file://`. Para grabar un paseo de verdad, abre la demo en tu teléfono: el GPS pide permiso la primera vez, y solo funciona en páginas seguras (`https` o `localhost`).

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos de los paseos de ejemplo: Wikimedia Commons, con licencias Creative Commons (autor y enlace de cada una en `final/fotos/CREDITOS.md`).
- Fuente: [Space Grotesk](https://github.com/floriankarsten/space-grotesk), con licencia SIL Open Font License 1.1 (ver `final/fuentes/OFL.txt`).
- Los recorridos de ejemplo son inventados: siguen calles reales, pero nadie los caminó.
