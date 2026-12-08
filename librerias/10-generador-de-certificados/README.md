# 10. Generador de certificados

![La pila: a la izquierda, el logo tal como lo mandó el celular (de lado y con margen blanco) junto al que dejó sharp, la lista de nombres y los datos del curso; al centro, la pila de certificados que van cayendo a medida que llegan; a la derecha, el ZIP que se llena, lo que anotó el servidor de cada PDF, la memoria del proceso y la ruta que lo arma](captura.png)

**La pila.** Subes el logo del taller y pegas la lista de nombres: el servidor arma un certificado en PDF por persona y te los manda todos en un ZIP. **sharp** endereza el logo según el EXIF, le recorta el margen blanco y lo deja transparente; **pdf-lib** dibuja cada certificado con una fuente incrustada (así salen «Łucja» y «Nguyễn») y achica los nombres largos hasta que caben; **fflate** arma el ZIP, primero todo junto y después por partes, para que el primer certificado salga antes de que esté el último. La página abre el ZIP mientras llega y apila cada certificado apenas está entero.

- **Nivel:** Avanzado
- **Guía paso a paso:** [domina-js.pages.dev/librerias/generador-de-certificados](https://domina-js.pages.dev/librerias/generador-de-certificados)
- **Sin demo en línea:** es un servidor de Node, corre en tu computadora.

## Qué vas a usar

- **sharp**: `metadata()`, `rotate()`, `trim()`, `unflatten()`, `resize()` con `fit: 'contain'` y `png({ palette: true })`.
- **pdf-lib**: `PDFDocument.create()`, `registerFontkit()` con `@pdf-lib/fontkit`, `embedFont()` con `subset`, `embedPng()`, `drawText()`, `drawRectangle()`, `drawLine()`, `drawImage()`, `drawSvgPath()` y `widthOfTextAtSize()`.
- **fflate**: `zipSync()` y `strToU8()`; `Zip` con `ZipPassThrough` y `ZipDeflate` para mandar el ZIP por partes; en el navegador, `Unzip` con `UnzipInflate`.
- **Express**: archivos estáticos, rutas `POST` y un manejador de errores; el formulario se lee con `Request.formData()`, sin multer.
- **Unicode**: `normalize('NFC')` y `normalize('NFD')` para los nombres y los nombres de archivo.

## Cómo abrirlo

Necesitas [Node](https://nodejs.org) 22.13 o más nuevo. En una terminal, dentro de `final/`:

```sh
npm install
npm run dev   # http://localhost:3000
```

Si sigues la guía, empieza en `inicial/`.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fuentes: [Cormorant Garamond](https://github.com/CatharsisFonts/Cormorant), [Young Serif](https://github.com/noirblancrouge/YoungSerif), [Work Sans](https://github.com/weiweihuanghuang/Work-Sans) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/publico/fuentes/`).
- El logo de ejemplo es el sello de la Ferretería Don Lucho, la tienda del proyecto 5.
