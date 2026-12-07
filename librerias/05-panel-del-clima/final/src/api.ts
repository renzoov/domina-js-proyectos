// api.ts: pedirle el pronóstico a Open-Meteo, de dos maneras que dan lo mismo: con fetch (lo que trae el
// navegador) y con axios (una librería). Comparar las dos es la idea del proyecto: lo que fetch te deja
// a ti, axios lo hace solo. Las dos devuelven una Respuesta igual, o fallan con un ErrorClima igual,
// así el resto del panel no sabe ni le importa cuál se usó.
import axios from 'axios';
import type { Ciudad } from './ciudades';
import { API, parametros, type Pronostico } from './clima';

/** Lo que devuelven las dos maneras de pedir */
export interface Respuesta {
  pronostico: Pronostico;
  url: string; // la URL completa que se pidió
  estado: number; // 200
  ms: number; // lo que tardó
}

/** Opciones de un pedido: una señal para cancelarlo, el tiempo máximo y cuántos días pedir */
export interface Opciones {
  senal?: AbortSignal;
  tiempo?: number; // en milisegundos
  dias?: number;
}

/** «1 ms», «8 s» */
const duracion = (ms: number) => (ms < 1000 ? `${ms} ms` : `${ms / 1000} s`);

// PASO 3: Pedir con fetch
// Primero, un error propio. Un pedido puede fallar de cuatro maneras, y el panel quiere saber cuál:
// el servidor contestó con un error (respuesta), tardó demasiado (tiempo), no hubo conexión (red) o
// lo cancelamos nosotros (cancelado). ErrorClima lleva ese tipo y un mensaje para la persona.
// Con fetch, todo eso es trabajo tuyo:
// - la URL se arma a mano, con URLSearchParams (que escribe cada valor como texto);
// - fetch no tiene tiempo máximo: se lo das con AbortSignal.timeout(), y si además te pasan otra
//   señal (para cancelar), AbortSignal.any() junta las dos;
// - un 400 o un 500 NO es un error para fetch: la promesa se cumple igual, y res.ok es false. Si no lo
//   revisas, sigues como si nada con una respuesta de error;
// - el cuerpo llega en otra espera: await res.json().
// El catch traduce lo que lanza fetch: TimeoutError (se acabó el tiempo), AbortError (cancelado) o
// TypeError (no hubo conexión).
export type Tipo = 'respuesta' | 'tiempo' | 'red' | 'cancelado';

export class ErrorClima extends Error {
  tipo: Tipo;
  estado?: number;
  constructor(tipo: Tipo, mensaje: string, estado?: number) {
    super(mensaje);
    this.name = 'ErrorClima';
    this.tipo = tipo;
    this.estado = estado;
  }
}

export async function pedirConFetch(ciudad: Ciudad, { senal, tiempo = 8000, dias }: Opciones = {}): Promise<Respuesta> {
  const params = new URLSearchParams();
  for (const [clave, valor] of Object.entries(parametros(ciudad, dias))) params.set(clave, String(valor));
  const url = `${API}/forecast?${params}`;
  const limite = AbortSignal.timeout(tiempo);
  const inicio = performance.now();
  try {
    const res = await fetch(url, { signal: senal ? AbortSignal.any([senal, limite]) : limite });
    if (!res.ok) {
      const cuerpo = await res.json().catch(() => null);
      throw new ErrorClima('respuesta', `El servidor contestó ${res.status}: ${cuerpo?.reason ?? res.statusText}`, res.status);
    }
    const pronostico: Pronostico = await res.json();
    return { pronostico, url, estado: res.status, ms: performance.now() - inicio };
  } catch (e) {
    if (e instanceof ErrorClima) throw e;
    if (e instanceof DOMException && e.name === 'TimeoutError') throw new ErrorClima('tiempo', `Tardó más de ${duracion(tiempo)} y se canceló.`);
    if (e instanceof DOMException && e.name === 'AbortError') throw new ErrorClima('cancelado', 'Se canceló el pedido.');
    throw new ErrorClima('red', 'No hubo conexión con el servidor del clima.');
  }
}
// FIN PASO 3


// PASO 4: Pedir con axios
// axios.create() arma un cliente con lo que se repite en cada pedido: la dirección base y el tiempo
// máximo. Lo demás que hacías a mano, axios lo hace solo:
// - los params van como objeto, y axios arma la URL (clima.getUri() te la muestra);
// - el JSON ya llega leído, en res.data: una sola espera;
// - un 400 o un 500 SÍ es un error: la promesa falla con un AxiosError, que trae la respuesta en
//   error.response (con el status y el cuerpo);
// - timeout es una opción más: si se pasa, falla con el código ECONNABORTED.
// Y agrega algo que fetch no tiene: los interceptores, funciones que corren en TODOS los pedidos del
// cliente. Uno anota la hora en que sale cada pedido (en un WeakMap: una nota pegada a cada config,
// que se borra sola cuando el pedido termina), y otro traduce cualquier error de axios a un ErrorClima.
// Así, el manejo de errores está en un solo lugar, y no en cada función que pide algo.
const salidas = new WeakMap<object, number>();

export function deAxios(e: unknown): ErrorClima {
  if (axios.isCancel(e)) return new ErrorClima('cancelado', 'Se canceló el pedido.');
  if (axios.isAxiosError<{ reason?: string }>(e)) {
    if (e.response) {
      const { status, statusText, data } = e.response;
      return new ErrorClima('respuesta', `El servidor contestó ${status}: ${data?.reason ?? statusText}`, status);
    }
    if (e.code === 'ECONNABORTED' || e.code === 'ETIMEDOUT') return new ErrorClima('tiempo', `Tardó más de ${duracion(e.config?.timeout ?? 0)} y se canceló.`);
  }
  return new ErrorClima('red', 'No hubo conexión con el servidor del clima.');
}

export const clima = axios.create({ baseURL: API, timeout: 8000 });
clima.interceptors.request.use((config) => {
  salidas.set(config, performance.now());
  return config;
});
clima.interceptors.response.use((res) => res, (e) => Promise.reject(deAxios(e)));

export async function pedirConAxios(ciudad: Ciudad, { senal, tiempo = 8000, dias }: Opciones = {}): Promise<Respuesta> {
  const res = await clima.get<Pronostico>('/forecast', { params: parametros(ciudad, dias), signal: senal, timeout: tiempo });
  const salio = salidas.get(res.config) ?? performance.now();
  return { pronostico: res.data, url: clima.getUri(res.config), estado: res.status, ms: performance.now() - salio };
}
// FIN PASO 4


// PASO 7: Uno a la vez
// Si cambias de ciudad dos veces seguidas, salen dos pedidos, y nadie asegura que vuelvan en orden: si
// el primero llega después, el panel mostraría la ciudad equivocada. crearTurnos() devuelve una función
// que da una señal nueva para cada pedido y cancela la del anterior: lo viejo ya no importa.
// AbortController sirve igual para fetch (signal) que para axios (signal).
export function crearTurnos(): () => AbortSignal {
  let actual: AbortController | null = null;
  return () => {
    actual?.abort();
    actual = new AbortController();
    return actual.signal;
  };
}
// FIN PASO 7
