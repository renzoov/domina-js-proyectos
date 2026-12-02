// ─────────────────────────────────────────────────────────────
// Bóveda de secretos: Cielo de bits
// Proyecto 19 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: letras al azar, con getRandomValues
// azar(n) da un número entre 0 y n - 1 con crypto.getRandomValues, que pide
// el azar al sistema operativo. Un byte va de 0 a 255; si n no divide a 256,
// los primeros valores saldrían un poco más seguido, así que los bytes que
// se pasan del último múltiplo de n se descartan y se pide otro.

// Tu código va aquí

// FIN PASO 1


// PASO 2: la fuerza, en bits
// Si cada letra sale de un alfabeto de N letras, cada una suma log2(N) bits,
// y la clave entera, largo × log2(N). Cada bit duplica los intentos que
// necesita alguien que prueba todas las claves; en promedio acierta a la
// mitad, así que tarda 2^(bits - 1) intentos.

// Tu código va aquí

// FIN PASO 2


// PASO 3: el cielo: una estrella por bit
// Las estrellas salen de un generador de números «pseudoaleatorio» con
// semilla: la misma clave da siempre el mismo cielo. Ese azar es solo para
// el dibujo; la clave sigue saliendo de getRandomValues.
// Las letras (o palabras) de la clave son estrellas doradas, unidas por una
// línea: la constelación.

// Tu código va aquí

// FIN PASO 3


// PASO 4: claves de palabras
// Una frase de palabras al azar es más fácil de recordar y de dictar.
// Cada palabra sale de una lista de 256: suma log2(256) = 8 bits.
// Al final van dos números (de 00 a 99), que suman log2(100), unos 6,6.

// Tu código va aquí

// FIN PASO 4


// PASO 5: las últimas claves
// Las últimas 12 se guardan en memoria, nunca en localStorage: al recargar
// la página se pierden, y así no quedan contraseñas escritas en el disco.
// La que está en uso va encerrada en un círculo; tocar otra la vuelve a usar.

// Tu código va aquí

// FIN PASO 5


// PASO 6: copiar, y que se borre solo
// navigator.clipboard.writeText copia; 30 segundos después, la página
// escribe un texto vacío para borrar lo copiado. El navegador solo deja
// escribir en el portapapeles si la pestaña tiene el foco: si no lo tiene,
// espera a que vuelvas.

// Tu código va aquí

// FIN PASO 6


// PASO 7: el mensaje en bytes, y bytes en base64
// Web Crypto cifra bytes (Uint8Array), no texto. TextEncoder convierte el
// texto a UTF-8: una «é» ocupa 2 bytes. El paquete junta el texto y la foto
// en un solo Uint8Array: 4 bytes con el largo del texto, el texto y la foto.
// Para que entre en un enlace, los bytes se escriben en base64url: solo
// letras, números, «-» y «_».

// Tu código va aquí

// FIN PASO 7


// PASO 8: la foto, reducida
// La foto viaja dentro del enlace, así que tiene que ser chica. reducirFoto
// la dibuja en un canvas de 480 píxeles como máximo y la vuelve a guardar
// como JPEG con canvas.toBlob. Funciona con tu foto (input type="file") y
// con las de ejemplo, que vienen como data URL en ejemplos.js.

// Tu código va aquí

// FIN PASO 8


// PASO 9: cifrar con AES-GCM y armar el enlace
// La contraseña no sirve directo como llave: PBKDF2 la mezcla 600.000 veces
// con una «sal» al azar y saca una llave AES de 256 bits. Así, probar cada
// contraseña cuesta 600.000 veces más. AES-GCM cifra el paquete con un IV
// (número que se usa una sola vez) y le agrega una etiqueta de 16 bytes que
// detecta cualquier cambio. La sal y el IV no son secretos: van en el enlace.
// El enlace lleva todo después del #: esa parte nunca se manda al servidor.

// Tu código va aquí

// FIN PASO 9


// PASO 10: abrir un enlace
// leerEnlace separa las cuatro partes y las vuelve a bytes. descifrar deriva
// la misma llave (misma contraseña, misma sal) y AES-GCM revisa la etiqueta:
// si la contraseña es otra, decrypt falla con un OperationError y no
// devuelve nada, ni siquiera una parte. La foto se muestra con un Blob.
// El menú cambia entre crear y abrir, y la página escucha hashchange.

// Tu código va aquí

// FIN PASO 10
