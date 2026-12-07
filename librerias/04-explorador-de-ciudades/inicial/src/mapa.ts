// mapa.ts: el mapa, con Leaflet. Crear el mapa, poner marcadores y volar hasta una ciudad.
import * as L from 'leaflet';

// PASO 4: el mapa
// Leaflet no trae el mapa: dibuja las «teselas» (tiles), imágenes de 256 × 256 px que baja de un
// servidor, una por cuadrado del mundo en cada nivel de zoom. Aquí vienen de OpenStreetMap: son
// libres, pero hay que decir de dónde salen (attribution) y no abusar de su servidor.
// El mapa oscuro no existe en OpenStreetMap: es el claro, dado vuelta con un filter de CSS.
// Los marcadores son divIcon: un <div> que se pinta con CSS. El icono por defecto de Leaflet es una
// imagen que Vite no encuentra sin configurar nada; un divIcon, además, se ve como uno quiere.

// Tu código va aquí

// FIN PASO 4
