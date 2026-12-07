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
Chart.register(BarController, BarElement, LineController, LineElement, PointElement, CategoryScale, LinearScale, Tooltip, Legend);
Chart.defaults.font.family = "'Sora', system-ui, sans-serif";

const CIELO = '#7ce3ff';
const NUBE = '#7ce3ff44';
const SOL = '#ffd166';
const TINTA = '#8fb7c0';

export type Grafico = Chart<'bar' | 'line', number[], string>;

export function crearGrafico(lienzo: HTMLCanvasElement): Grafico {
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return new Chart<'bar' | 'line', number[], string>(lienzo, {
    data: {
      labels: [],
      datasets: [
        { type: 'bar', label: 'Probabilidad', data: [], backgroundColor: [], borderRadius: 8, yAxisID: 'y' },
        { type: 'line', label: 'Milímetros', data: [], borderColor: SOL, backgroundColor: SOL, tension: 0.35, pointRadius: 4, borderWidth: 2.5, yAxisID: 'mm' },
      ],
    },
    options: {
      maintainAspectRatio: false,
      animation: quieto ? false : { delay: (c) => (c.type === 'data' && c.mode === 'default' ? c.dataIndex * 90 : 0) },
      plugins: {
        legend: { position: 'top', align: 'end', labels: { color: TINTA, boxWidth: 12 } },
        tooltip: { callbacks: { label: (c) => ` ${c.dataset.label}: ${c.parsed.y} ${c.datasetIndex ? 'mm' : '%'}` } },
      },
      scales: {
        x: { ticks: { color: TINTA }, grid: { display: false } },
        y: { min: 0, max: 100, ticks: { color: '#4d7882', callback: (v) => `${v}%` }, grid: { color: '#12343d' } },
        mm: { position: 'right', min: 0, suggestedMax: 5, ticks: { color: '#c9a54a', callback: (v) => `${v} mm` }, grid: { display: false } },
      },
    },
  });
}

export function mostrar(grafico: Grafico, nombre: string, dias: Dia[]): void {
  const etiquetas = dias.map((d) => etiqueta(d.fecha));
  const probabilidades = dias.map((d) => d.probabilidad);
  const [barras, linea] = grafico.data.datasets;
  grafico.data.labels = etiquetas;
  barras.data = probabilidades;
  barras.backgroundColor = probabilidades.map((p) => (p >= LLUVIA ? CIELO : NUBE));
  linea.data = dias.map((d) => d.milimetros);
  grafico.update();
  grafico.canvas.setAttribute('aria-label', dias.length
    ? `${nombre}: probabilidad de lluvia de ${etiquetas[0]} a ${etiquetas.at(-1)}: ${probabilidades.join(', ')} %.`
    : `${nombre}: sin pronóstico.`);
}
// FIN PASO 5
