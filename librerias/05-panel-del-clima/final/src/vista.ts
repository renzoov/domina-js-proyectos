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
export function pintarRespuesta(dias: Dia[]): void {
  const { respuesta, titulo, detalle } = veredicto(dias);
  const p = $('respuesta');
  p.dataset.respuesta = respuesta;
  const fuerte = document.createElement('strong');
  fuerte.textContent = `${titulo}:`;
  p.replaceChildren(fuerte, ` ${detalle}`);
}

export function pintarDias(dias: Dia[]): void {
  $('dias').replaceChildren(...dias.map((d) => {
    const li = document.createElement('li');
    li.classList.toggle('si', d.probabilidad >= LLUVIA);
    li.style.setProperty('--p', `${d.probabilidad}%`);
    const nombre = document.createElement('b');
    nombre.textContent = etiqueta(d.fecha);
    const barra = document.createElement('span');
    barra.className = 'barra';
    const numero = document.createElement('em');
    numero.textContent = `${d.probabilidad} %`;
    li.append(nombre, barra, numero);
    return li;
  }));
}

export function lluvia(probabilidad: number): void {
  const gotas = Math.round(probabilidad * 0.8);
  $('lluvia').replaceChildren(...Array.from({ length: gotas }, (_, i) => {
    const gota = document.createElement('i');
    gota.style.setProperty('--x', `${(i * 37) % 100}.${i % 10}%`);
    gota.style.setProperty('--v', `${0.7 + (i % 5) * 0.15}s`);
    gota.style.setProperty('--d', `${(i % 9) * 0.13}s`);
    gota.style.setProperty('--o', `${0.25 + (i % 4) * 0.15}`);
    return gota;
  }));
}
// FIN PASO 6


// PASO 8: Cómo se pidió
// Abajo a la izquierda, el panel dice cómo consiguió los datos: la línea de código de cada manera,
// el status, lo que tardó y la URL completa. Así se ve que, con fetch o con axios, la URL es la misma
// y la respuesta también: lo que cambia es el código que tuviste que escribir.
const CODIGO: Record<Via, string> = {
  fetch: 'fetch(url) → if (!res.ok) … → await res.json()',
  axios: "clima.get('/forecast', { params })",
};

export function pintarPeticion(via: Via, r: Respuesta): void {
  $('pet-codigo').textContent = CODIGO[via];
  $('pet-dato').textContent = `${r.estado} · ${Math.round(r.ms)} ms`;
  const url = $('pet-url') as HTMLAnchorElement;
  url.href = r.url;
  url.textContent = decodeURIComponent(r.url.replace(/^https:\/\//, ''));
}
// FIN PASO 8


// PASO 9: Cuando falla
// Si un pedido falla, su gráfico se apaga y encima aparece un aviso con el mensaje del ErrorClima y un
// botón para reintentar. Con null, el aviso se esconde. El aviso tiene role="alert": un lector de
// pantalla lo lee apenas aparece.
export function pintarAviso(cual: 'principal' | 'comparar', error: Error | null): void {
  const aviso = $(`aviso-${cual}`);
  aviso.hidden = !error;
  aviso.closest('.tarjeta')!.classList.toggle('apagada', !!error);
  aviso.querySelector('p')!.textContent = error?.message ?? '';
}
// FIN PASO 9
