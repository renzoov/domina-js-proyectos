// Los enlaces de ejemplo de Cortito y sus clics de las últimas dos semanas.
// Ya viene hecho: el servidor los carga la primera vez, cuando la base de datos está vacía.
// Los clics salen de un generador con semilla fija, así que son los mismos cada vez.

const DIA = 86_400_000;

/** Los seis enlaces de Ana: el viaje a Cusco con sus amigos, dos recetas y la pichanga del sábado */
export const ENLACES = [
  { clave: 'cusco', destino: 'https://es.wikipedia.org/wiki/Cuzco?utm_source=whatsapp&utm_medium=grupo&utm_campaign=viaje-diciembre-2026#Turismo', titulo: 'Cuzco · Wikipedia, la enciclopedia libre', foto: 'fotos/cusco.jpg', hace: 8, clics: 1284 },
  { clave: 'machu', destino: 'https://es.wikipedia.org/wiki/Santuario_hist%C3%B3rico_de_Machu_Picchu?utm_source=whatsapp&utm_campaign=viaje-diciembre-2026', titulo: 'Santuario histórico de Machu Picchu · Wikipedia', foto: 'fotos/machu-picchu.jpg', hace: 7, clics: 642 },
  { clave: 'ceviche', destino: 'https://es.wikipedia.org/wiki/Cebiche?utm_source=whatsapp&utm_campaign=recetas-de-la-tia-rosa#Per%C3%BA', titulo: 'Cebiche · Wikipedia, la enciclopedia libre', foto: 'fotos/ceviche.jpg', hace: 6, clics: 318 },
  { clave: 'huacachina', destino: 'https://es.wikipedia.org/wiki/Huacachina?utm_source=whatsapp&utm_campaign=viaje-diciembre-2026', titulo: 'Huacachina · Wikipedia, la enciclopedia libre', foto: 'fotos/huacachina.jpg', hace: 6, clics: 211 },
  { clave: 'pichanga', destino: 'https://www.openstreetmap.org/search?query=Estadio%20Nacional%20Lima#map=17/-12.06726/-77.03372', titulo: 'Estadio Nacional, Lima · OpenStreetMap', foto: null, hace: 5, clics: 97 },
  { clave: 'causa', destino: 'https://es.wikipedia.org/wiki/Causa_lime%C3%B1a?utm_source=whatsapp&utm_campaign=recetas-de-la-tia-rosa', titulo: 'Causa limeña · Wikipedia, la enciclopedia libre', foto: 'fotos/causa.jpg', hace: 4, clics: 54 },
];

/** Números al azar, pero siempre los mismos (mulberry32) */
function generador(semilla) {
  return () => {
    semilla = (semilla + 0x6d2b79f5) | 0;
    let t = Math.imul(semilla ^ (semilla >>> 15), 1 | semilla);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ORIGENES = [['web.whatsapp.com', 0.55], ['directo', 0.3], ['l.facebook.com', 0.1], ['t.co', 0.05]];

/** Los clics de ejemplo: [{ clave, fecha, visitante, origen }], desde que se creó cada enlace hasta ahora */
export function clicsDeEjemplo(ahora = Date.now()) {
  const azar = generador(2026);
  const clics = [];
  for (const enlace of ENLACES) {
    const desde = ahora - enlace.hace * DIA;
    // Unas 2 de cada 3 visitas son de alguien nuevo; el resto, de alguien que ya entró
    const visitantes = Array.from({ length: Math.round(enlace.clics * 0.63) }, (_, i) => `ejemplo-${enlace.clave}-${i}`);
    for (let i = 0; i < enlace.clics; i++) {
      // Más clics al principio, cuando se compartió en el grupo, y menos después
      const fecha = Math.round(desde + (ahora - desde) * azar() ** 1.6);
      const visitante = i < visitantes.length ? visitantes[i] : visitantes[Math.floor(azar() * visitantes.length)];
      let r = azar();
      const origen = ORIGENES.find(([, peso]) => (r -= peso) < 0)?.[0] ?? 'directo';
      clics.push({ clave: enlace.clave, fecha, visitante, origen });
    }
  }
  return clics;
}
