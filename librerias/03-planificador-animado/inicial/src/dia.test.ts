// Pruebas del día: las tareas, el horario, mover y guardar. Corren en Node, sin navegador.
import { describe, expect, it } from 'vitest';
import { CLAVE, EJEMPLO, cargar, copiar, donde, duracion, guardar, hhmm, horario, mover, tareaNueva, totales, vecino, type Dia } from './dia';

const inicioDe = (dia: Dia, id: string) => horario(dia).find((b) => b.tarea.id === id)!;

describe('las tareas y los momentos (paso 1)', () => {
  it('el día de ejemplo tiene tres tareas en cada momento', () => {
    expect(EJEMPLO.manana.map((t) => t.id)).toEqual(['correr', 'correos', 'dentista']);
    expect(EJEMPLO.tarde).toHaveLength(3);
    expect(EJEMPLO.noche[1].titulo).toBe('Regar las plantas');
  });
  it('hhmm y duracion escriben horas y tiempos', () => {
    expect(hhmm(390)).toBe('06:30');
    expect(hhmm(1440)).toBe('00:00');
    expect(duracion(40)).toBe('40 min');
    expect(duracion(125)).toBe('2 h 05');
  });
  it('copiar() da un día nuevo: cambiarlo no toca el ejemplo', () => {
    const otro = copiar(EJEMPLO);
    otro.manana[0].titulo = 'Nadar';
    expect(EJEMPLO.manana[0].titulo).toBe('Correr en el malecón');
  });
});

describe('el horario (paso 2)', () => {
  it('cada tarea empieza a la hora que pidió', () => {
    const b = horario(EJEMPLO);
    expect(b.map((x) => hhmm(x.inicio))).toEqual(['06:30', '08:00', '10:30', '13:00', '15:00', '17:30', '19:00', '20:30', '22:00']);
    expect(b[0]).toMatchObject({ momento: 'manana', fin: 430, pasada: false });
  });
  it('si la anterior no terminó, empieza 15 minutos después de que termina', () => {
    const dia = copiar(EJEMPLO);
    dia.manana[1].hora = 6 * 60 + 40; // 06:40, pero correr termina a las 07:10
    expect(hhmm(inicioDe(dia, 'correos').inicio)).toBe('07:25');
  });
  it('sin hora, la primera empieza cuando empieza su momento', () => {
    const dia = copiar(EJEMPLO);
    delete dia.noche[0].hora;
    expect(hhmm(inicioDe(dia, 'lentejas').inicio)).toBe('19:00');
    delete dia.tarde[0].hora;
    expect(hhmm(inicioDe(dia, 'almuerzo').inicio)).toBe('13:00');
  });
  it('una hora que no cae en su momento no cuenta, y lo que se pasa queda marcado', () => {
    const dia = copiar(EJEMPLO);
    dia.manana.push({ id: 'x', titulo: 'Larga', minutos: 120, icono: 'punto', hora: 20 * 60 });
    const b = inicioDe(dia, 'x');
    expect(hhmm(b.inicio)).toBe('10:55');
    expect(b.pasada).toBe(true);
  });
  it('totales() suma los minutos de cada momento', () => {
    expect(totales(EJEMPLO)).toEqual({ manana: 80, tarde: 165, noche: 85 });
  });
});

describe('mover (paso 3)', () => {
  it('donde() encuentra una tarea', () => {
    expect(donde(EJEMPLO, 'plantas')).toEqual({ momento: 'noche', indice: 1 });
    expect(donde(EJEMPLO, 'nada')).toBeNull();
  });
  it('mover() la pasa a otra lista, sin tocar el día que recibe', () => {
    const dia = mover(EJEMPLO, 'plantas', { momento: 'manana', indice: 3 });
    expect(dia.manana.map((t) => t.id)).toEqual(['correr', 'correos', 'dentista', 'plantas']);
    expect(dia.noche.map((t) => t.id)).toEqual(['lentejas', 'leer']);
    expect(EJEMPLO.noche).toHaveLength(3);
    // olvidó las 20:30: ahora va después del dentista
    expect(hhmm(inicioDe(dia, 'plantas').inicio)).toBe('10:55');
  });
  it('dentro de la misma lista, la posición es la final', () => {
    const dia = mover(EJEMPLO, 'correr', { momento: 'manana', indice: 2 });
    expect(dia.manana.map((t) => t.id)).toEqual(['correos', 'dentista', 'correr']);
  });
  it('vecino() sube y baja, y en el borde cambia de momento', () => {
    expect(vecino(EJEMPLO, 'plantas', -1)).toEqual({ momento: 'noche', indice: 0 });
    expect(vecino(EJEMPLO, 'lentejas', -1)).toEqual({ momento: 'tarde', indice: 3 });
    expect(vecino(EJEMPLO, 'pan', 1)).toEqual({ momento: 'noche', indice: 0 });
    expect(vecino(EJEMPLO, 'correr', -1)).toBeNull();
    expect(vecino(EJEMPLO, 'leer', 1)).toBeNull();
  });
});

describe('guardar (paso 10)', () => {
  const almacen = () => {
    const datos = new Map<string, string>();
    return { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => void datos.set(k, v) };
  };
  it('lo que se guarda vuelve igual', () => {
    const a = almacen();
    const dia = mover(EJEMPLO, 'pan', { momento: 'noche', indice: 0 });
    guardar(a, dia);
    expect(cargar(a)).toEqual(dia);
  });
  it('sin nada guardado, o con algo roto, vuelve una copia del ejemplo', () => {
    const a = almacen();
    expect(cargar(a)).toEqual(EJEMPLO);
    expect(cargar(a)).not.toBe(EJEMPLO);
    a.setItem(CLAVE, '{roto');
    expect(cargar(a)).toEqual(EJEMPLO);
    a.setItem(CLAVE, JSON.stringify({ manana: [], tarde: [{ id: 1 }], noche: [] }));
    expect(cargar(a)).toEqual(EJEMPLO);
  });
  it('tareaNueva() arma una tarea con un id al azar', () => {
    const t = tareaNueva('  Pagar la luz ', 15);
    expect(t).toMatchObject({ titulo: 'Pagar la luz', minutos: 15, icono: 'punto' });
    expect(t.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(tareaNueva('', 10).titulo).toBe('Tarea nueva');
  });
});
