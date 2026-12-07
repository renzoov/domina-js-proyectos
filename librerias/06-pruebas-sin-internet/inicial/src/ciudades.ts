// ciudades.ts (del proyecto 5, ya hecho): las ciudades, con sus coordenadas. El panel de este proyecto usa Cusco.
// Open-Meteo no busca por nombre, sino por latitud y longitud.

export interface Ciudad {
  id: string;
  nombre: string;
  pais: string;
  lat: number;
  lng: number;
}

export const CIUDADES: Ciudad[] = [
  { id: 'lima', nombre: 'Lima', pais: 'Perú', lat: -12.05, lng: -77.04 },
  { id: 'cusco', nombre: 'Cusco', pais: 'Perú', lat: -13.53, lng: -71.97 },
  { id: 'bogota', nombre: 'Bogotá', pais: 'Colombia', lat: 4.71, lng: -74.07 },
  { id: 'mexico', nombre: 'Ciudad de México', pais: 'México', lat: 19.43, lng: -99.13 },
  { id: 'buenos-aires', nombre: 'Buenos Aires', pais: 'Argentina', lat: -34.61, lng: -58.38 },
  { id: 'santiago', nombre: 'Santiago', pais: 'Chile', lat: -33.45, lng: -70.67 },
  { id: 'madrid', nombre: 'Madrid', pais: 'España', lat: 40.42, lng: -3.7 },
  { id: 'londres', nombre: 'Londres', pais: 'Reino Unido', lat: 51.51, lng: -0.13 },
  { id: 'tokio', nombre: 'Tokio', pais: 'Japón', lat: 35.68, lng: 139.69 },
];

/** La ciudad con ese id (o la primera de la lista, si no existe) */
export const porId = (id: string): Ciudad => CIUDADES.find((c) => c.id === id) ?? CIUDADES[0];
