# Tarjetas de idiomas con voz: el proyecto terminado

Abre `index.html` con doble clic. No necesita internet, salvo para reconocer tu voz en Chrome.

- La palabra empieza borrosa, con su traducción arriba: «¿Cómo se dice la playa?». Intenta decirla de memoria.
- «Cantarla» enciende el micrófono: si te escucha decir la palabra, la tarjeta sube de caja y suma los puntos de la confianza del reconocimiento. Funciona en Chrome, Edge y Safari (en Brave no: lo trae apagado).
- «Escuchar» revela la palabra y la pronuncia, y la palabra se pinta mientras suena, como en un karaoke.
- «La sabía» y «No la sabía» sirven siempre, y son el plan B si tu navegador no reconoce la voz o no le diste permiso al micrófono.
- La que no sabías vuelve a la caja 1 y al final de la ronda. Las cajas vuelven cada 1, 2, 4, 7 y 14 días.
- Al terminar, la aplicación te dice cuándo vuelve la próxima tarjeta. «Adelantar un día» mueve el «hoy» de la aplicación, para ver la repetición espaciada sin esperar.
- «Palabras» muestra el mazo en orden alfabético, con la caja de cada tarjeta y cuándo vuelve.
- «Importar CSV» crea un mazo nuevo desde un archivo. Prueba con `datos/frances.csv`, en francés.

Los mazos y en qué caja está cada tarjeta se guardan en tu navegador (IndexedDB).

El código está en `app.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/tarjetas-de-idiomas
Demo en línea: https://domina-js-proyectos.pages.dev/14-tarjetas-de-idiomas/final/

## Llévalo más lejos

- Al revés: que la aplicación diga la palabra en el otro idioma y tú escribas o digas la traducción.
- Que «Escuchar» antes de contestar cuente como pista: la tarjeta acierta, pero no sube de caja.
- Exportar el mazo con su avance a CSV, para pasarlo a otro navegador.
- Fotos para los mazos importados: una columna más en el CSV con la dirección de una imagen.

Fotos: Wikimedia Commons (licencias Creative Commons), créditos en `fotos/CREDITOS.md`.
Fuentes: Bungee y Rubik, con licencia SIL Open Font License 1.1 (`fuentes/OFL.txt`).
