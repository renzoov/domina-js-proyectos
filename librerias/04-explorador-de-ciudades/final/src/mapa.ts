// mapa.ts: el mapa, con Leaflet. Crear el mapa, poner marcadores y volar hasta una ciudad.
import * as L from 'leaflet';

// PASO 4: el mapa
// Leaflet no trae el mapa: dibuja las «teselas» (tiles), imágenes de 256 × 256 px que baja de un
// servidor, una por cuadrado del mundo en cada nivel de zoom. Aquí vienen de OpenStreetMap: son
// libres, pero hay que decir de dónde salen (attribution) y no abusar de su servidor.
// El mapa oscuro no existe en OpenStreetMap: es el claro, dado vuelta con un filter de CSS.
// Los marcadores son divIcon: un <div> que se pinta con CSS. El icono por defecto de Leaflet es una
// imagen que Vite no encuentra sin configurar nada; un divIcon, además, se ve como uno quiere.

const MUNDO: L.LatLngExpression = [25, -30];
/** ¿La persona pidió menos movimiento en su sistema? Entonces el mapa salta, sin volar */
const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function crearMapa(contenedor: HTMLElement): L.Map {
  const mapa = L.map(contenedor, { zoomControl: false, worldCopyJump: true, minZoom: 2 }).setView(MUNDO, 3);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 18,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(mapa);
  L.control.zoom({ position: 'topright' }).addTo(mapa);
  mapa.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  return mapa;
}

/** Un marcador para la ciudad: un punto y su nombre. `clase` dice cómo se ve (elegida, favorita) */
export function marcador(ciudad: { nombre: string; lat: number; lng: number }, clase: string): L.Marker {
  const icono = L.divIcon({ className: `pin ${clase}`, html: '<i></i><span></span>', iconSize: [0, 0] });
  const m = L.marker([ciudad.lat, ciudad.lng], { icon: icono, title: ciudad.nombre, keyboard: false });
  m.on('add', () => { m.getElement()!.querySelector('span')!.textContent = ciudad.nombre; });
  return m;
}

/** Una capa: un grupo de marcadores que se vacía de una vez */
export const capa = (mapa: L.Map): L.LayerGroup => L.layerGroup().addTo(mapa);

/** Vuela (o salta, si se pidió menos movimiento) hasta la ciudad */
export function volarA(mapa: L.Map, ciudad: { lat: number; lng: number }, zoom = 6): void {
  if (quieto()) mapa.setView([ciudad.lat, ciudad.lng], zoom);
  else mapa.flyTo([ciudad.lat, ciudad.lng], zoom, { duration: 2 });
}
// FIN PASO 4
