// ciudades.ts: las ciudades que se pueden buscar. Ya está hecho: son datos, no hay nada que programar.
// Cada una tiene un id, su nombre en español, el país, dónde está (latitud y longitud, en grados) y,
// si tiene, otros nombres con los que se la conoce («Kyoto», «New York», «CDMX»).

export interface Ciudad {
  id: string;
  nombre: string;
  pais: string;
  lat: number;
  lng: number;
  alias?: string[];
}

const c = (id: string, nombre: string, pais: string, lat: number, lng: number, ...alias: string[]): Ciudad =>
  alias.length ? { id, nombre, pais, lat, lng, alias } : { id, nombre, pais, lat, lng };

export const CIUDADES: Ciudad[] = [
  // Europa
  c('barcelona', 'Barcelona', 'España', 41.3874, 2.1686),
  c('madrid', 'Madrid', 'España', 40.4168, -3.7038),
  c('sevilla', 'Sevilla', 'España', 37.3891, -5.9845),
  c('valencia', 'Valencia', 'España', 39.4699, -0.3763),
  c('cordoba-es', 'Córdoba', 'España', 37.8882, -4.7794),
  c('bilbao', 'Bilbao', 'España', 43.263, -2.935),
  c('lisboa', 'Lisboa', 'Portugal', 38.7223, -9.1393, 'Lisbon'),
  c('oporto', 'Oporto', 'Portugal', 41.1579, -8.6291, 'Porto'),
  c('barcelos', 'Barcelos', 'Portugal', 41.5388, -8.6151),
  c('paris', 'París', 'Francia', 48.8566, 2.3522, 'Paris'),
  c('marsella', 'Marsella', 'Francia', 43.2965, 5.3698, 'Marseille'),
  c('londres', 'Londres', 'Reino Unido', 51.5072, -0.1276, 'London'),
  c('edimburgo', 'Edimburgo', 'Reino Unido', 55.9533, -3.1883, 'Edinburgh'),
  c('dublin', 'Dublín', 'Irlanda', 53.3498, -6.2603, 'Dublin'),
  c('amsterdam', 'Ámsterdam', 'Países Bajos', 52.3676, 4.9041, 'Amsterdam'),
  c('bruselas', 'Bruselas', 'Bélgica', 50.8503, 4.3517, 'Brussels', 'Bruxelles'),
  c('berlin', 'Berlín', 'Alemania', 52.52, 13.405, 'Berlin'),
  c('munich', 'Múnich', 'Alemania', 48.1351, 11.582, 'München', 'Munich'),
  c('basilea', 'Basilea', 'Suiza', 47.5596, 7.5886, 'Basel'),
  c('roma', 'Roma', 'Italia', 41.9028, 12.4964, 'Rome'),
  c('florencia', 'Florencia', 'Italia', 43.7696, 11.2558, 'Firenze', 'Florence'),
  c('venecia', 'Venecia', 'Italia', 45.4408, 12.3155, 'Venezia', 'Venice'),
  c('bari', 'Bari', 'Italia', 41.1171, 16.8719),
  c('viena', 'Viena', 'Austria', 48.2082, 16.3738, 'Wien', 'Vienna'),
  c('praga', 'Praga', 'Chequia', 50.0755, 14.4378, 'Praha', 'Prague'),
  c('budapest', 'Budapest', 'Hungría', 47.4979, 19.0402),
  c('cracovia', 'Cracovia', 'Polonia', 50.0647, 19.945, 'Kraków', 'Krakow'),
  c('copenhague', 'Copenhague', 'Dinamarca', 55.6761, 12.5683, 'København', 'Copenhagen'),
  c('estocolmo', 'Estocolmo', 'Suecia', 59.3293, 18.0686, 'Stockholm'),
  c('bergen', 'Bergen', 'Noruega', 60.3913, 5.3221),
  c('reikiavik', 'Reikiavik', 'Islandia', 64.1466, -21.9426, 'Reykjavík', 'Reykjavik'),
  c('atenas', 'Atenas', 'Grecia', 37.9838, 23.7275, 'Athens'),
  c('estambul', 'Estambul', 'Turquía', 41.0082, 28.9784, 'İstanbul', 'Istanbul'),
  // América del Sur
  c('lima', 'Lima', 'Perú', -12.0464, -77.0428),
  c('cusco', 'Cusco', 'Perú', -13.532, -71.9675, 'Cuzco'),
  c('arequipa', 'Arequipa', 'Perú', -16.409, -71.5375),
  c('trujillo', 'Trujillo', 'Perú', -8.1116, -79.0287),
  c('iquitos', 'Iquitos', 'Perú', -3.7437, -73.2516),
  c('bogota', 'Bogotá', 'Colombia', 4.711, -74.0721),
  c('medellin', 'Medellín', 'Colombia', 6.2442, -75.5812),
  c('cartagena', 'Cartagena', 'Colombia', 10.391, -75.4794),
  c('barranquilla', 'Barranquilla', 'Colombia', 10.9685, -74.7813),
  c('quito', 'Quito', 'Ecuador', -0.1807, -78.4678),
  c('guayaquil', 'Guayaquil', 'Ecuador', -2.1709, -79.9224),
  c('la-paz', 'La Paz', 'Bolivia', -16.4897, -68.1193),
  c('santiago', 'Santiago', 'Chile', -33.4489, -70.6693, 'Santiago de Chile'),
  c('valparaiso', 'Valparaíso', 'Chile', -33.0472, -71.6127),
  c('buenos-aires', 'Buenos Aires', 'Argentina', -34.6037, -58.3816),
  c('cordoba-ar', 'Córdoba', 'Argentina', -31.4201, -64.1888),
  c('montevideo', 'Montevideo', 'Uruguay', -34.9011, -56.1645),
  c('asuncion', 'Asunción', 'Paraguay', -25.2637, -57.5759),
  c('caracas', 'Caracas', 'Venezuela', 10.4806, -66.9036),
  c('barcelona-ve', 'Barcelona', 'Venezuela', 10.1333, -64.7),
  c('sao-paulo', 'São Paulo', 'Brasil', -23.5505, -46.6333, 'Sao Paulo'),
  c('rio', 'Río de Janeiro', 'Brasil', -22.9068, -43.1729, 'Rio de Janeiro'),
  // América del Norte, Central y el Caribe
  c('cdmx', 'Ciudad de México', 'México', 19.4326, -99.1332, 'CDMX', 'México D. F.'),
  c('guadalajara', 'Guadalajara', 'México', 20.6597, -103.3496),
  c('oaxaca', 'Oaxaca', 'México', 17.0732, -96.7266),
  c('la-habana', 'La Habana', 'Cuba', 23.1136, -82.3666, 'Havana'),
  c('san-jose', 'San José', 'Costa Rica', 9.9281, -84.0907),
  c('panama', 'Panamá', 'Panamá', 8.9824, -79.5199, 'Ciudad de Panamá'),
  c('nueva-york', 'Nueva York', 'Estados Unidos', 40.7128, -74.006, 'New York', 'NYC'),
  c('los-angeles', 'Los Ángeles', 'Estados Unidos', 34.0522, -118.2437, 'Los Angeles'),
  c('miami', 'Miami', 'Estados Unidos', 25.7617, -80.1918),
  c('montreal', 'Montreal', 'Canadá', 45.5019, -73.5674, 'Montréal'),
  // África
  c('el-cairo', 'El Cairo', 'Egipto', 30.0444, 31.2357, 'Cairo'),
  c('marrakech', 'Marrakech', 'Marruecos', 31.6295, -7.9811, 'Marrakesh'),
  c('ciudad-del-cabo', 'Ciudad del Cabo', 'Sudáfrica', -33.9249, 18.4241, 'Cape Town'),
  c('nairobi', 'Nairobi', 'Kenia', -1.2921, 36.8219),
  c('dakar', 'Dakar', 'Senegal', 14.7167, -17.4677),
  // Asia y Oceanía
  c('tokio', 'Tokio', 'Japón', 35.6762, 139.6503, 'Tokyo'),
  c('kioto', 'Kioto', 'Japón', 35.0116, 135.7681, 'Kyoto'),
  c('seul', 'Seúl', 'Corea del Sur', 37.5665, 126.978, 'Seoul'),
  c('pekin', 'Pekín', 'China', 39.9042, 116.4074, 'Beijing'),
  c('hong-kong', 'Hong Kong', 'China', 22.3193, 114.1694),
  c('bangkok', 'Bangkok', 'Tailandia', 13.7563, 100.5018),
  c('hanoi', 'Hanói', 'Vietnam', 21.0278, 105.8342, 'Hanoi'),
  c('singapur', 'Singapur', 'Singapur', 1.3521, 103.8198, 'Singapore'),
  c('bombay', 'Bombay', 'India', 19.076, 72.8777, 'Mumbai'),
  c('dubai', 'Dubái', 'Emiratos Árabes Unidos', 25.2048, 55.2708, 'Dubai'),
  c('jerusalen', 'Jerusalén', 'Israel', 31.7683, 35.2137, 'Jerusalem'),
  c('sidney', 'Sídney', 'Australia', -33.8688, 151.2093, 'Sydney'),
  c('melbourne', 'Melbourne', 'Australia', -37.8136, 144.9631),
  c('auckland', 'Auckland', 'Nueva Zelanda', -36.8485, 174.7633),
];

/** Las favoritas que trae la base de datos la primera vez que se abre */
export const INICIALES = ['lima', 'cusco', 'kioto', 'lisboa'].map((id) => CIUDADES.find((ciudad) => ciudad.id === id)!);
