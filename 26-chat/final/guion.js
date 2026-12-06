// Tambo: la gente, las salas, la conversación de ejemplo y el guion de lo que dicen solas Rosa y Lucho.
// Este archivo ya viene hecho. Lo usan las dos partes del proyecto:
//   - en el navegador se carga con <script> y deja PERSONAS, SALAS… como variables globales;
//   - en Node, servidor.js lo importa: `import tambo from './guion.js'` (module.exports).

const PERSONAS = {
  ana: { nombre: 'Ana', color: '#7c5cff', foto: 'fotos/ana.jpg' },
  rosa: { nombre: 'Rosa', color: '#e0567a', dorsal: 7 },
  lucho: { nombre: 'Lucho', color: '#2f9e8f', dorsal: 10 },
  mati: { nombre: 'Mati', color: '#d98b2b', dorsal: 9 },
  carmen: { nombre: 'Carmen', color: '#4a7bd0', dorsal: 4 },
};

const SALAS = ['general', 'recetas', 'viaje-cusco', 'fulbito'];

/** La sala con la que abre Tambo */
const SALA_INICIAL = 'viaje-cusco';

/** Cuántos mensajes de cada sala están sin leer al abrir Tambo por primera vez */
const SIN_LEER = { general: 2, recetas: 4, 'viaje-cusco': 0, fulbito: 12 };

// La conversación de ejemplo: [sala, persona, minutos antes de ahora, texto, foto]
const EJEMPLO = [
  ['general', 'carmen', 240, 'Buenos días a todos'],
  ['general', 'lucho', 232, 'Buenas, Carmen'],
  ['general', 'mati', 200, '¿Alguien tiene un cargador de laptop que me preste?'],
  ['general', 'ana', 195, 'Yo, pásate por mi casa'],
  ['general', 'carmen', 34, 'El sábado hay pachamanca en mi casa. ¿Quiénes vienen?'],
  ['general', 'carmen', 30, 'Lleven sus táperes'],

  ['recetas', 'ana', 300, 'Quiero hacer causa el domingo. ¿Papa amarilla o blanca?'],
  ['recetas', 'carmen', 290, 'Amarilla, siempre. Y bien prensada.'],
  ['recetas', 'rosa', 70, 'Así me salió el ceviche de ayer', 'ceviche'],
  ['recetas', 'lucho', 66, 'Uff, ¿cuántos limones?'],
  ['recetas', 'rosa', 64, 'Doce, y un ají limo picado sin venas'],
  ['recetas', 'mati', 50, 'Yo hice lomo saltado, mírenlo', 'lomo-saltado'],

  ['fulbito', 'lucho', 26, 'Pichanga el viernes a las 8, cancha de siempre'],
  ['fulbito', 'mati', 25, 'Voy'],
  ['fulbito', 'carmen', 25, 'Voy, pero llego a las 8:15'],
  ['fulbito', 'rosa', 24, 'Yo llevo la pelota'],
  ['fulbito', 'lucho', 22, '¿Quién más? Somos 8'],
  ['fulbito', 'mati', 20, 'Le aviso a mi primo'],
  ['fulbito', 'lucho', 18, 'Buenazo. ¿Pecheras quién trae?'],
  ['fulbito', 'rosa', 17, 'Yo tengo las naranjas'],
  ['fulbito', 'carmen', 15, '¿Cuánto es la cancha?'],
  ['fulbito', 'lucho', 14, '120 soles, entre todos'],
  ['fulbito', 'mati', 12, 'Mi primo confirma'],
  ['fulbito', 'lucho', 9, 'Faltan dos para completar'],

  ['viaje-cusco', 'lucho', 6, 'Ya compré los boletos del tren a Aguas Calientes. Salimos el jueves a las 07:40.'],
  ['viaje-cusco', 'rosa', 5, 'Así estaba ayer a las 6 de la mañana', 'machu-picchu'],
  ['viaje-cusco', 'carmen', 4, '¡Qué bonito! ¿Llevaron bloqueador?'],
  ['viaje-cusco', 'ana', 3, 'Yo llevo. ¿A qué hora salimos del hotel?'],
  ['viaje-cusco', 'mati', 2, 'A las 5:30. La cola del bus a Machu Picchu es larguísima.'],
];

/** Los mensajes de ejemplo, con la hora contada desde ahora (en milisegundos, como Date.now()) */
function historialInicial(ahora = Date.now()) {
  return EJEMPLO.map(([sala, persona, minutos, texto, foto], i) => ({
    id: `ejemplo-${i + 1}`,
    sala,
    persona,
    texto,
    foto: foto ?? null,
    hora: ahora - minutos * 60_000,
  }));
}

// Lo que dicen solas Rosa y Lucho mientras Tambo está abierto, una frase cada tantos segundos.
// Las corre una sola pestaña (la líder) o el servidor: si las corriera cada pestaña, se repetirían.
const ACTORES = ['rosa', 'lucho'];
const GUION = [
  { sala: 'viaje-cusco', persona: 'rosa', texto: 'Les paso otra de la plaza, de noche', foto: 'cusco' },
  { sala: 'fulbito', persona: 'lucho', texto: 'Falta uno nomás' },
  { sala: 'viaje-cusco', persona: 'lucho', texto: 'Ojo que en Aguas Calientes llueve, lleven casaca' },
  { sala: 'recetas', persona: 'rosa', texto: '¿Alguien tiene la receta de los anticuchos de su abuela?' },
  { sala: 'viaje-cusco', persona: 'rosa', texto: 'Y esta es de Huacachina, del viaje pasado', foto: 'huacachina' },
  { sala: 'general', persona: 'lucho', texto: 'Carmen, yo llevo la chicha morada' },
  { sala: 'viaje-cusco', persona: 'lucho', texto: '¿Quién se anima a subir el Huayna Picchu?' },
  { sala: 'fulbito', persona: 'rosa', texto: 'Completamos, nos vemos el viernes' },
];

/**
 * Corre el guion: avisa que alguien escribe, unos segundos después manda su frase, y así.
 * Además, cada 5 segundos da un latido por cada actor, para que se vean conectados.
 * acciones: { escribiendo(persona, sala), enviar(mensaje), latido(persona) }. Devuelve una función para pararlo.
 */
function correrGuion(acciones, { pausa = 12_000, primera = 4_000 } = {}) {
  let i = 0;
  let reloj;
  const siguiente = () => {
    const linea = GUION[i++ % GUION.length];
    acciones.escribiendo(linea.persona, linea.sala);
    reloj = setTimeout(() => {
      acciones.enviar({ id: crypto.randomUUID(), foto: null, ...linea, hora: Date.now() });
      reloj = setTimeout(siguiente, pausa * (0.6 + Math.random() * 0.8));
    }, 1500 + linea.texto.length * 40);
  };
  const latir = () => ACTORES.forEach((persona) => acciones.latido(persona));
  latir();
  const pulso = setInterval(latir, 5_000);
  reloj = setTimeout(siguiente, primera);
  return () => {
    clearTimeout(reloj);
    clearInterval(pulso);
  };
}

// En Node no hay variables globales entre archivos: se exporta todo junto
if (typeof module !== 'undefined') module.exports = { PERSONAS, SALAS, SALA_INICIAL, SIN_LEER, historialInicial, ACTORES, GUION, correrGuion };
