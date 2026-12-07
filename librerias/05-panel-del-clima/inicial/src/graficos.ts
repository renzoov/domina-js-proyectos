// graficos.ts: los gráficos de Chart.js. Cada uno junta dos datos de la semana en el mismo dibujo:
// la probabilidad de lluvia en barras y los milímetros en una línea, cada uno con su propio eje.
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart,
  Legend,
  LinearScale,
  LineController,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { LLUVIA, etiqueta, type Dia } from './clima';

// PASO 5: Un gráfico con dos ejes
// Chart.js viene en piezas: el controlador de cada tipo de gráfico (barras, líneas), sus elementos
// (la barra, la línea, el punto), las escalas y los extras (el tooltip, la leyenda). Chart.register()
// carga solo las que usas, y Vite deja afuera del archivo final las demás.
// crearGrafico() arma un gráfico vacío, mixto: el primer dataset son barras (la probabilidad, en el eje
// «y», de 0 a 100) y el segundo, una línea (los milímetros, en el eje «mm», a la derecha). Cada dataset
// dice en qué eje va con yAxisID. Con prefers-reduced-motion, sin animación.
// mostrar() le pone los datos de una ciudad: las etiquetas de los días, un número por barra y por punto,
// y un color por barra (claras las de lluvia probable). Después, update() lo vuelve a dibujar, animando
// desde lo que había. Un canvas es una imagen: para quien usa un lector de pantalla, el aria-label dice
// los números.

// Tu código va aquí

// FIN PASO 5
