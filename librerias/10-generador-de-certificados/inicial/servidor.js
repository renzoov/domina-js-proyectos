// La pila: el generador de certificados del Taller de carpintería de Don Lucho. Se sube un logo y
// una lista de nombres, y el servidor devuelve un ZIP con un certificado en PDF por persona.
//   - sharp deja el logo listo para el PDF (derecho, cuadrado y en PNG);
//   - pdf-lib dibuja cada certificado, con una fuente incrustada (fontkit);
//   - fflate junta los PDF en un ZIP: de una vez o por partes, mientras se arman.
// registro.js (ya está) anota cada petición, para que la página muestre lo que hace el servidor.
import express from 'express';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { fileURLToPath } from 'node:url';
import { actividad, anotar, conRegistro } from './registro.js';

const PUERTO = Number(process.env.PUERTO ?? 3000);
const PUBLICO = fileURLToPath(new URL('publico', import.meta.url));

// PASO 1: El servidor, con Express
// express.static entrega lo que hay en publico/ (la página ya está hecha), y nada de afuera.
// La página usa fflate en el navegador, para abrir el ZIP mientras llega: el servidor le entrega
// esa librería desde node_modules, con sendFile.
// conRegistro (de registro.js) anota cada petición a /api, y /api/actividad las devuelve.
// Problema es un error que ya trae su código http: 400 (llegó algo mal) o 413 (es demasiado
// grande). Al final del archivo, el manejador de errores lo convierte en respuesta.
// Las importaciones de las librerías llegan con los pasos que las usan.

// Tu código va aquí

// FIN PASO 1


// PASO 2: El logo, con sharp
// Un formulario con un archivo llega como multipart/form-data: las partes van una tras otra,
// separadas por una frontera. Node no lo separa solo, pero la API de fetch sí: new Request()
// envuelve el pedido (Readable.toWeb lo convierte en un stream de la web) y formData() devuelve
// cada campo, con los archivos como File.
// Lo que sube la gente casi nunca está listo para un PDF: una imagen de 2400 px, de lado (el
// celular anota el giro aparte, en el EXIF), con mucho margen blanco y en JPEG, que no tiene
// transparencia. sharp lo arregla, en una cadena que corre de una vez al final:
//   - metadata() lee qué es la imagen sin decodificarla entera; si no es una imagen, lanza;
//   - rotate(), sin números, la gira según el EXIF;
//   - trim() recorta el margen: todo lo que es del color de la esquina (con un poco de tolerancia);
//   - unflatten() vuelve transparente lo blanco (ojo: también el blanco de adentro del logo);
//   - resize(400, 400) con fit 'contain' la deja cuadrada sin deformarla: lo que sobra queda
//     transparente (alpha: 0). En el certificado mide 80 puntos: 400 px alcanzan para imprimirlo;
//   - png({ palette: true }) la guarda con transparencia y con 256 colores como máximo: un logo
//     no necesita más, y el PNG pesa la tercera parte. toBuffer() devuelve los bytes.
// anotar() le cuenta a la página cómo era antes y cómo quedó.

// Tu código va aquí

// FIN PASO 2


// PASO 3: Un certificado, con pdf-lib
// En un PDF todo se mide en puntos (1/72 de pulgada): una hoja A4 apaisada mide 842 × 595. Y el
// (0, 0) está abajo a la izquierda: la y crece hacia arriba.
// Las fuentes que trae todo PDF (StandardFonts) solo saben escribir WinAnsi, las letras de Europa
// occidental: con «Łucja» o «Nguyễn» lanzan un error. Por eso el certificado lleva su propia
// fuente, Cormorant Garamond: fontkit la lee, y subset: true incrusta solo las letras que se usan.
// widthOfTextAtSize dice cuánto mide un texto en puntos: con eso se centra, x = 421 − ancho / 2.
// Cada certificado es un documento aparte: la fuente y el logo se incrustan en cada uno.

// Tu código va aquí

// FIN PASO 3


// PASO 4: Los nombres, como vienen
// La lista llega pegada de una planilla o de un chat: con espacios de más, líneas vacías, saltos
// de línea de Windows (\r\n) y algún nombre repetido. normalize('NFC') junta las tildes que llegan
// en dos pedazos (la «a» y el acento aparte), para que «María» sea siempre la misma «María».
// Y hay nombres que no entran a 46 puntos: arriba, en certificado(), dos líneas bajan el tamaño
// hasta que el nombre (y el motivo) caben.

// Tu código va aquí

// FIN PASO 4


// PASO 5: Todos, en un ZIP
// certificados() es una función generadora (async function*): arma los PDF de uno en uno y los
// entrega con yield, a medida que están. Quien la recorre con for await decide qué hacer con cada
// uno. Así sirve igual para juntarlos todos (este paso) que para mandarlos por partes (el 6).
// El nombre de cada archivo va sin tildes ni espacios: hay programas que no los leen bien en un ZIP.
// zipSync recibe { nombreDelArchivo: bytes } y devuelve el ZIP entero. Con level 0, los PDF van sin
// comprimir: ya vienen comprimidos por dentro, y comprimirlos otra vez casi no ahorra nada. El
// LEEME.txt sí se comprime. attachment() le dice al navegador que lo baje como certificados.zip.

// Tu código va aquí

// FIN PASO 5


// PASO 6: Por partes
// Con zipSync, el navegador no recibe nada hasta que están todos, y el servidor los guarda todos
// en memoria mientras tanto. Zip arma el ZIP de a pedazos: cada vez que tiene uno, llama a la
// función que le pasas, y esa función lo escribe en la respuesta con write(). El primer PDF ya va
// en camino mientras se dibuja el segundo, y el servidor no tiene que guardar los 300 a la vez.
// ZipPassThrough guarda un archivo tal cual (sin comprimir) y ZipDeflate lo comprime. push(bytes,
// true) le da sus bytes y avisa que no hay más. end() escribe el índice del final.
// Los encabezados salen con el primer pedazo: si el logo está mal, todavía se puede contestar 400.
// Y si quien pidió cierra la pestaña, no tiene sentido seguir dibujando: el bucle se corta.

// Tu código va aquí

// FIN PASO 6


// PASO 7: Los límites
// Un servidor que arma archivos con lo que le mandan tiene que poner topes. Si no, alguien sube
// una imagen de 30.000 × 30.000 píxeles (en PNG, de un solo color, pesa unos KB, pero abierta ocupa
// 3,6 GB) o una lista de un millón de nombres, y lo deja sin memoria. Arriba, tres líneas usan
// LIMITES: leerFormulario mira el tamaño de la subida, prepararLogo los píxeles (metadata() los
// dice sin abrir la imagen) y limpiarNombres cuántos nombres son.
// El tamaño se mira dos veces. Content-Length lo manda el navegador, y basta para cortar antes de
// leer; pero un cliente puede no mandarlo (o mentir), así que hastaBytes() además cuenta los bytes
// mientras pasan, y corta el stream al pasarse.

// Tu código va aquí

// FIN PASO 7
