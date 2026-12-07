// clima.ts: lo que el panel sabe del clima, sin red y sin pantalla: qué le pregunta a Open-Meteo,
// cómo convierte su respuesta en días y qué contesta a «¿llevo paraguas?». Como no toca la red ni
// la página, se prueba con Vitest (clima.test.ts) sin abrir el navegador.
import { CIUDADES, type Ciudad } from './ciudades';

/** Un día del pronóstico, con nuestros nombres */
export interface Dia {
  fecha: string; // '2026-12-07', en la hora de la ciudad
  probabilidad: number; // de 0 a 100
  milimetros: number;
}

/** Lo que contesta Open-Meteo: solo la parte que pedimos */
export interface Pronostico {
  timezone: string;
  daily: {
    time: string[];
    precipitation_probability_max: (number | null)[];
    precipitation_sum: (number | null)[];
  };
}

// PASO 1: La pregunta y la respuesta
// Open-Meteo contesta en https://api.open-meteo.com/v1/forecast, sin clave. La pregunta va en la URL:
// latitud, longitud, qué datos de cada día queremos (daily), cuántos días y en qué hora (timezone=auto:
// la de la ciudad, para que «hoy» sea el hoy de allá). parametros() arma esa pregunta como un objeto,
// y así sirve igual para fetch que para axios.
// La respuesta trae un array por dato, todos del mismo largo: time[i] es la fecha del día i, y
// precipitation_probability_max[i], su probabilidad de lluvia. aDias() los junta en un array de días.
// Un dato que falta llega como null: lo contamos como 0.

// Tu código va aquí

// FIN PASO 1


// PASO 2: ¿Llevo paraguas?
// La respuesta grande del panel sale de los días. Desde el 60 % decimos «lluvia probable» (LLUVIA).
// veredicto() mira hoy primero, y si hoy no llueve, busca el primer día que sí. Devuelve la respuesta
// en tres partes: un código (para el CSS y las pruebas), el título y el detalle.
// etiqueta() escribe una fecha como «Lun 7» con toLocaleDateString. Ojo: new Date('2026-12-07') es
// la medianoche en Londres (UTC), que en Lima todavía es el día 6. Con 'T12:00' es el mediodía en
// la hora de tu computadora, y la fecha no se corre.

// Tu código va aquí

// FIN PASO 2


// PASO 10: Recordar lo que elegiste
// Lo que eliges (la ciudad, la de comparar y si pides con fetch o con axios) se guarda en localStorage
// como JSON, para encontrarlo igual al volver. Lo que se lee de ahí puede ser cualquier cosa: un JSON
// roto, de una versión vieja, o editado a mano en las DevTools. leerPreferencias() no confía: revisa
// cada dato, y el que no sirve se cambia por el de siempre.

// Tu código va aquí

// FIN PASO 10
