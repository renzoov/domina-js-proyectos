# Generador de certificados: el proyecto terminado

**La pila**: subes el logo del taller, pegas la lista de nombres y bajas un ZIP con un certificado en PDF por persona. **sharp** prepara el logo, **pdf-lib** dibuja cada certificado y **fflate** arma el ZIP. Necesitas Node 22.13 o más nuevo (`node --version` te lo dice). Dentro de esta carpeta:

```sh
npm install   # una sola vez: baja Express, sharp, pdf-lib, @pdf-lib/fontkit y fflate
npm run dev   # el servidor en http://localhost:3000
```

Para probarlo:

1. Abre http://localhost:3000. Arriba a la izquierda está el logo de ejemplo tal como lo guardó un celular: de lado (orientación 6 en el EXIF) y con mucho margen blanco. Al lado, el que devolvió sharp: derecho, recortado, transparente y de 400 × 400.
2. «Cambiar el logo» sube otro. Prueba con un archivo que no sea imagen: sharp no lo puede leer y el servidor contesta 400.
3. «Ver uno» abre el certificado del primer nombre. La fuente va incrustada en el PDF: por eso «Łucja Kowalczyk» y «Nguyễn Văn An» salen bien.
4. «Armar los certificados» con «Todo junto»: el servidor arma los 24 PDF, después el ZIP, y recién ahí manda el primer byte. Mira cuándo llegó y cómo caen todos de golpe.
5. Cambia a «Por partes» y arma de nuevo: el primer byte llega casi enseguida y los certificados caen uno por uno, a medida que el servidor los termina.
6. Toca un certificado de la pila para abrir su PDF, o baja el ZIP entero. El nombre de Rosa María de los Ángeles es largo: en su certificado la letra es más chica.
7. Pega 301 nombres: el servidor no acepta más de 300 y contesta 413.

El código está ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`, en `servidor.js`. Ya están hechos `registro.js` (lo que la página muestra de cada petición: cuánto tardó cada PDF y la memoria del proceso) y la página (`publico/`).

Guía paso a paso: https://domina-js.pages.dev/librerias/generador-de-certificados

## Lo que no hace

- No guarda nada: cada vez que armas, los certificados se hacen de nuevo y no queda registro de a quién se le dio uno.
- El número del certificado es solo el orden en la lista: no se puede verificar en línea que un certificado sea auténtico.
- No firma los PDF digitalmente. La firma del dibujo es un trazo, no una firma electrónica.
- Si el nombre es muy largo, la letra no baja de 24 puntos: un nombre larguísimo podría salirse del borde.
- Solo acepta logos JPEG, PNG y WebP.
