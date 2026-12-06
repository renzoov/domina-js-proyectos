# 27. Transferencia de archivos

![Al toque, un tablero de salidas de aeropuerto azul marino: cada archivo es un vuelo, con su hora, su miniatura, de dónde sale, adónde llega, su peso y su estado («Llegó» en cian); abajo, lo de ayer agrupado; a la derecha, la puerta de embarque con el código de 6 cifras, el panel «Aterrizando» con la foto que acaba de llegar y la huella SHA-256 del último aterrizaje](captura.png)

**Al toque** pasa archivos de un equipo a otro **directo**, sin subirlos a ningún servidor: del teléfono de Ana a su laptop, o entre dos pestañas. Se ve como el **tablero de salidas** de un aeropuerto. Cada archivo es un vuelo: está «Programado» hasta que el otro equipo se conecta, «En vuelo» mientras viaja en trozos, y «Llegó» cuando su huella coincide con la del que lo mandó.

- **Nivel:** Avanzado
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/transferencia-p2p](https://domina-js.pages.dev/proyectos/transferencia-p2p)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/27-transferencia-p2p/final/), en dos pestañas o en dos equipos.

## Qué vas a usar

- **WebRTC**: `RTCPeerConnection` y un `RTCDataChannel`, con la oferta y la respuesta (SDP) y los candidatos ICE.
- La **presentación** entre los dos lados: un código de 6 cifras y un `BroadcastChannel` entre pestañas, o una invitación que copias y pegas, comprimida con `CompressionStream` y escrita en **base64url** (`Uint8Array.prototype.toBase64`).
- El archivo **en trozos**: `File.slice`, `ArrayBuffer` y una **cabecera binaria** con `DataView`, con control de flujo (`bufferedAmount` y `bufferedamountlow`).
- Una **huella SHA-256** con `crypto.subtle.digest` para saber si llegó igual que salió.
- `Blob` y URLs de Blob para ver y **guardar** lo que llegó, una miniatura en un `canvas` y el historial en `localStorage`.
- `Intl.NumberFormat` con unidades (kB, MB, «%», «s»), `Intl.DateTimeFormat` y `Intl.RelativeTimeFormat` («ayer»).

## Cómo abrirlo

Ábrelo con un servidor local: en VS Code, instala la extensión Live Server, haz clic derecho en `index.html` y elige «Open with Live Server». Después abre la misma dirección en otra pestaña o ventana. Con doble clic no lee los archivos de ejemplo, y Safari no deja que dos pestañas de archivos de tu computadora se hablen.

Para probarlo entre dos equipos, abre la [demo](https://domina-js-proyectos.pages.dev/27-transferencia-p2p/final/) en los dos (tienen que estar en la misma red Wi-Fi) y usa «Con una invitación». Con Live Server desde tu teléfono también se conectan, pero esa dirección (`http://192.168…`) no es segura y el navegador no deja calcular la huella.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos: Wikimedia Commons, con licencias Creative Commons (autor y enlace de cada una en `final/fotos/CREDITOS.md` y `final/ejemplos/CREDITOS.md`). El boleto en PDF es inventado.
- Fuentes: [Archivo Narrow](https://github.com/Omnibus-Type/ArchivoNarrow) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/fuentes/`).
