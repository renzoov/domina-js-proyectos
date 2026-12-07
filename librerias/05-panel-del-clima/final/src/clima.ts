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
export const API = 'https://api.open-meteo.com/v1';

export function parametros(ciudad: Ciudad, dias = 7) {
  return {
    latitude: ciudad.lat,
    longitude: ciudad.lng,
    daily: 'precipitation_probability_max,precipitation_sum',
    timezone: 'auto',
    forecast_days: dias,
  };
}

export function aDias(pronostico: Pronostico): Dia[] {
  const d = pronostico?.daily;
  if (!Array.isArray(d?.time)) return [];
  return d.time.map((fecha, i) => ({
    fecha,
    probabilidad: d.precipitation_probability_max?.[i] ?? 0,
    milimetros: d.precipitation_sum?.[i] ?? 0,
  }));
}
// FIN PASO 1


// PASO 2: ¿Llevo paraguas?
// La respuesta grande del panel sale de los días. Desde el 60 % decimos «lluvia probable» (LLUVIA).
// veredicto() mira hoy primero, y si hoy no llueve, busca el primer día que sí. Devuelve la respuesta
// en tres partes: un código (para el CSS y las pruebas), el título y el detalle.
// etiqueta() escribe una fecha como «Lun 7» con toLocaleDateString. Ojo: new Date('2026-12-07') es
// la medianoche en Londres (UTC), que en Lima todavía es el día 6. Con 'T12:00' es el mediodía en
// la hora de tu computadora, y la fecha no se corre.
export const LLUVIA = 60;

export function etiqueta(fecha: string, formato: 'corto' | 'largo' = 'corto'): string {
  const dia = new Date(`${fecha}T12:00`);
  if (formato === 'largo') return dia.toLocaleDateString('es', { weekday: 'long' });
  const texto = dia.toLocaleDateString('es', { weekday: 'short', day: 'numeric' });
  return texto[0].toUpperCase() + texto.slice(1);
}

export interface Veredicto {
  respuesta: 'si' | 'quizas' | 'no' | 'nose';
  titulo: string; // «Sí», «Por si acaso», «Hoy no», «No»
  detalle: string;
}

export function veredicto(dias: Dia[]): Veredicto {
  const [hoy, manana] = dias;
  if (!hoy) return { respuesta: 'nose', titulo: 'No sé', detalle: 'no hay pronóstico para esta ciudad.' };
  if (hoy.probabilidad >= LLUVIA) {
    const tambien = manana && manana.probabilidad >= LLUVIA ? `, y mañana, ${manana.probabilidad} %` : '';
    return { respuesta: 'si', titulo: 'Sí', detalle: `hoy hay ${hoy.probabilidad} % de probabilidad de lluvia${tambien}.` };
  }
  if (hoy.probabilidad >= 30) {
    return { respuesta: 'quizas', titulo: 'Por si acaso', detalle: `hoy hay ${hoy.probabilidad} % de probabilidad de lluvia.` };
  }
  const despues = dias.find((d) => d.probabilidad >= LLUVIA);
  if (despues) {
    return { respuesta: 'no', titulo: 'Hoy no', detalle: `solo ${hoy.probabilidad} %. El ${etiqueta(despues.fecha, 'largo')}, sí: ${despues.probabilidad} %.` };
  }
  const maxima = Math.max(...dias.map((d) => d.probabilidad));
  return { respuesta: 'no', titulo: 'No', detalle: maxima ? `ningún día de la semana pasa del ${maxima} %.` : 'no se espera lluvia en toda la semana.' };
}
// FIN PASO 2


// PASO 10: Recordar lo que elegiste
// Lo que eliges (la ciudad, la de comparar y si pides con fetch o con axios) se guarda en localStorage
// como JSON, para encontrarlo igual al volver. Lo que se lee de ahí puede ser cualquier cosa: un JSON
// roto, de una versión vieja, o editado a mano en las DevTools. leerPreferencias() no confía: revisa
// cada dato, y el que no sirve se cambia por el de siempre.
export type Via = 'fetch' | 'axios';

export interface Preferencias {
  ciudad: string;
  comparar: string;
  via: Via;
}

export const CLAVE = 'panel-del-clima';
export const DE_SIEMPRE: Preferencias = { ciudad: 'cusco', comparar: 'tokio', via: 'axios' };

export function leerPreferencias(almacen: Pick<Storage, 'getItem'>): Preferencias {
  let guardado: Partial<Record<keyof Preferencias, unknown>> = {};
  try {
    guardado = JSON.parse(almacen.getItem(CLAVE) ?? '{}') ?? {};
  } catch {
    // un JSON roto es como no tener nada guardado
  }
  const existe = (id: unknown) => CIUDADES.some((c) => c.id === id);
  return {
    ciudad: existe(guardado.ciudad) ? (guardado.ciudad as string) : DE_SIEMPRE.ciudad,
    comparar: existe(guardado.comparar) ? (guardado.comparar as string) : DE_SIEMPRE.comparar,
    via: guardado.via === 'fetch' || guardado.via === 'axios' ? guardado.via : DE_SIEMPRE.via,
  };
}
// FIN PASO 10
