// vista.ts: lo que el panel escribe en la página, aparte de los gráficos: la respuesta grande, la lista
// de días, la lluvia del fondo, cómo se pidió y los avisos de error.
import type { Respuesta } from './api';
import { LLUVIA, etiqueta, veredicto, type Dia, type Via } from './clima';

const $ = (id: string) => document.getElementById(id)!;

// PASO 6: La respuesta, los días y la lluvia
// pintarRespuesta() escribe el veredicto debajo de la pregunta: el título («Sí», «Hoy no») en <strong>
// y el detalle como texto. Se arma con nodos y textContent, no con innerHTML: así nada del texto se
// interpreta como HTML.
// pintarDias() hace la lista de la semana: una fila por día, con una barra de ancho igual a su
// probabilidad (una variable de CSS, --p) y la clase «si» cuando la lluvia es probable.
// lluvia() llena el fondo con gotas: más probabilidad, más gotas. Cada gota es un <i> con su propia
// posición, velocidad y demora, también en variables de CSS; la animación la hace el CSS.

// Tu código va aquí

// FIN PASO 6


// PASO 8: Cómo se pidió
// Abajo a la izquierda, el panel dice cómo consiguió los datos: la línea de código de cada manera,
// el status, lo que tardó y la URL completa. Así se ve que, con fetch o con axios, la URL es la misma
// y la respuesta también: lo que cambia es el código que tuviste que escribir.

// Tu código va aquí

// FIN PASO 8


// PASO 9: Cuando falla
// Si un pedido falla, su gráfico se apaga y encima aparece un aviso con el mensaje del ErrorClima y un
// botón para reintentar. Con null, el aviso se esconde. El aviso tiene role="alert": un lector de
// pantalla lo lee apenas aparece.

// Tu código va aquí

// FIN PASO 9
