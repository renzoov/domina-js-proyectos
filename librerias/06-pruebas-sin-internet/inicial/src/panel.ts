// panel.ts: el panel «¿Llevo paraguas?» de una ciudad, armado dentro de un elemento cualquiera. Así se
// puede montar en la página (main.ts) y también en una prueba, en un <div> suelto (panel.test.ts).
import { pedirConFetch, type Opciones, type Respuesta } from './api';
import type { Ciudad } from './ciudades';
import { LLUVIA, aDias, etiqueta, veredicto, type Dia } from './clima';
import { crearGrafico, mostrar } from './graficos';

// PASO 7: El panel, con sus cuatro estados
// montarPanel() escribe el panel dentro de raiz y devuelve cargar(), que pide el pronóstico y lo
// muestra. El panel pasa por cuatro estados, y cada uno se ve distinto:
// - esperando: raiz lleva aria-busy="true" (un lector de pantalla sabe que está cargando), y encima del
//   gráfico, un aviso con role="status" cuenta los segundos;
// - con datos: el veredicto, la lista de días y el gráfico, con un aria-label que dice los números;
// - vacío: Open-Meteo contestó bien, pero sin días;
// - con error: un aviso con role="alert" (se lee apenas aparece), el mensaje del ErrorClima y el botón
//   Reintentar.
// Los roles y los textos no son un adorno: son lo que buscan las pruebas del paso 8, igual que una
// persona que no ve la pantalla. pedir y tiempo se pueden cambiar: las pruebas usan un tiempo corto.

// Tu código va aquí

// FIN PASO 7
