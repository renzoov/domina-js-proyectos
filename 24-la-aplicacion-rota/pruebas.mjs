// Pruebas de La aplicación rota, una por paso (una por falla).
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright:
// abre Sazón con el app.js tal como queda después de cada paso y evalúa cada prueba en ella.
// Cada prueba usa la misma medición que el «Parte de cocina» (parte.js): lo que ve la prueba
// es lo que ve quien sigue la guía.

const medida = (n) => `(async () => (await parte.medir(${n})).ok === true)()`;

export const pruebas = [
  { paso: 1, que: '«Guardar» guarda la receta abierta, sin errores en la consola', codigo: medida(1) },
  { paso: 2, que: 'Favoritas se abre sin ReferenceError y muestra cuántas hay', codigo: medida(2) },
  { paso: 3, que: 'la receta muestra sus ingredientes, ni uno más', codigo: medida(3) },
  { paso: 4, que: 'cuando los comentarios fallan, la promesa rechazada se atrapa y se avisa', codigo: medida(4) },
  { paso: 5, que: 'la página prepara los datos en menos de 200 ms antes de pintar', codigo: medida(5) },
  { paso: 6, que: 'ajustar las fotos de las 512 tarjetas toma menos de 120 ms (sin diseño forzado)', codigo: medida(6) },
  { paso: 7, que: 'abrir y cerrar una receta no deja oyentes vivos en document', codigo: medida(7) },
  { paso: 8, que: 'las tarjetas borradas al buscar no quedan guardadas en la caché', codigo: medida(8) },
];
