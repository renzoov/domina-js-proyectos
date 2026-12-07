// reloj.ts: la geometría del reloj de 24 horas. Pasa minutos a ángulos y a puntos, dibuja arcos y
// reparte las etiquetas para que no se pisen. Solo hace cuentas: Vitest lo prueba en Node.

// PASO 4: de la hora al reloj
// El reloj es un círculo de 24 horas, con las 00:00 arriba y las 12:00 abajo, que avanza como las
// agujas. Un minuto del día es un ángulo: 1440 minutos son una vuelta entera (2π). Se le resta un
// cuarto de vuelta porque, en el SVG, el ángulo 0 apunta a la derecha y no arriba.
// arco() arma el atributo «d» de un <path>: «M» va al punto de inicio y «A» dibuja el arco hasta el
// final. El cuarto número de «A» dice si es el arco largo (más de media vuelta) o el corto.
// separar() recibe las alturas de las etiquetas de un lado del reloj, ya ordenadas de arriba abajo,
// y empuja hacia abajo las que quedan muy juntas.

export const CENTRO = 320;
export const RADIO = 226;

export interface Punto {
  x: number;
  y: number;
}

export const angulo = (minutos: number): number => (minutos / 1440) * 2 * Math.PI - Math.PI / 2;

export function punto(minutos: number, radio = RADIO): Punto {
  const a = angulo(minutos);
  return { x: CENTRO + radio * Math.cos(a), y: CENTRO + radio * Math.sin(a) };
}

const r1 = (n: number) => Math.round(n * 10) / 10;

export function arco(inicio: number, fin: number, radio = RADIO): string {
  const largo = Math.min(fin - inicio, 1439.9); // una vuelta entera no se puede dibujar con un solo «A»
  if (largo <= 0) return '';
  const a = punto(inicio, radio);
  const b = punto(inicio + largo, radio);
  return `M${r1(a.x)} ${r1(a.y)} A${radio} ${radio} 0 ${largo > 720 ? 1 : 0} 1 ${r1(b.x)} ${r1(b.y)}`;
}

export function separar(alturas: number[], minimo: number): number[] {
  const salida: number[] = [];
  for (const y of alturas) salida.push(salida.length ? Math.max(y, salida.at(-1)! + minimo) : y);
  return salida;
}
// FIN PASO 4
