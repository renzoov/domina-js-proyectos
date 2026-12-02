# 19. Bóveda de secretos

![Cielo de bits, una bóveda de contraseñas en azul de noche: al centro, un cielo con una estrella por cada bit de azar y la contraseña unida como una constelación dorada; debajo, el largo, la fuerza en bits y una clave débil para comparar; a la derecha, un mensaje con la foto de la Plaza de Armas del Cusco, su texto cifrado y el enlace para compartirlo](captura.png)

Un generador de contraseñas que **mide su fuerza en bits** y la dibuja como un cielo: cada bit de azar es una estrella. Con esa contraseña, **cifra un mensaje con su foto** usando Web Crypto (PBKDF2 y AES-GCM) y lo convierte en un enlace. Todo va después del `#`, así que el mensaje **nunca llega a un servidor**: quien recibe el enlace escribe la contraseña y lo abre en su navegador.

- **Nivel:** Avanzado
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/boveda-de-secretos](https://domina-js.pages.dev/proyectos/boveda-de-secretos)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/19-boveda-de-secretos/final/)

## Qué vas a usar

`crypto.getRandomValues` sin sesgo y el cálculo de la entropía en bits; un generador pseudoaleatorio con semilla para el dibujo; Web Crypto: `importKey`, `deriveKey` con PBKDF2 y `encrypt` y `decrypt` con AES-GCM; `TextEncoder`, `TextDecoder`, `Uint8Array` y `DataView` para armar un paquete binario; base64url con `toBase64` y `fromBase64` (ES2026) y su plan B con `btoa`; un canvas y `toBlob` para reducir una foto; el `#` de la URL y `hashchange`; `navigator.clipboard` con un portapapeles que se borra solo.

## Cómo abrirlo

Abre `index.html` con doble clic: no necesita servidor.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos de ejemplo: Wikimedia Commons, con licencias Creative Commons (autor y enlace de cada una en `final/fotos/CREDITOS.md`).
- Fuentes: [Fraunces](https://github.com/undercasetype/Fraunces), [Figtree](https://github.com/erikdkennedy/figtree) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/fuentes/OFL.txt`).
