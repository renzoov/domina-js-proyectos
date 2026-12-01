# Recetario en modo cocina: el proyecto terminado

Abre `index.html` con doble clic. No necesita internet.

- Arriba, las tres recetas: lomo saltado, ceviche y churros con chocolate.
- «Porciones» cambia de 1 a 24, y los ingredientes se reescriben con fracciones de cocina: «1 ½ tazas», «¾ taza», «1,5 kg».
- El paso actual va en grande. Anterior y Siguiente, los números de abajo o las flechas del teclado te mueven entre los pasos.
- Los pasos que piden esperar tienen su botón «Poner 8 minutos · Papas fritas». Cada temporizador es un imán a la derecha (en el teléfono, arriba). Corren a la vez, el que termina antes va primero, laten en el último minuto y, al terminar, suenan, vibran y avisan en voz alta. «+1 min» les suma un minuto y la X los quita.
- «Leer en voz alta» lee el paso con una voz en español.
- «No apagar la pantalla» mantiene la pantalla encendida mientras cocinas (Wake Lock). Si cambias de pestaña se suelta, y al volver se pide otra vez.
- «Compras» abre la lista de compras para las porciones elegidas, agrupada por pasillo. Lo que marques se guarda, y «Imprimir» imprime solo la lista.

La receta elegida, sus porciones y lo que marcaste en la lista se guardan en tu navegador (localStorage).

El código está en `app.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/recetario
Demo en línea: https://domina-js-proyectos.pages.dev/15-recetario/final/

## Llévalo más lejos

- Tus propias recetas: un formulario que las guarde en IndexedDB, con su foto.
- Pausar un temporizador y retomarlo después (pista: guarda cuánto le quedaba).
- Que la lista de compras junte varias recetas y sume los ingredientes repetidos.
- Pasar de paso con la voz: «siguiente», con SpeechRecognition (y su plan B).

Fotos: Wikimedia Commons, créditos en `fotos/CREDITOS.md`.
Fuentes: Young Serif y Chivo, con licencia SIL Open Font License 1.1 (`fuentes/OFL.txt`).
