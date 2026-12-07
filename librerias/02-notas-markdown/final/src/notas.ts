// notas.ts: las notas de la libreta. Qué es una nota, las de ejemplo, su título y su dirección,
// y (en el paso 9) guardarlas en el navegador. No toca la pantalla: Vitest lo prueba en Node.

// PASO 1: las notas y su título
// Una nota es solo su texto en Markdown, con un id. El título no se guarda aparte: es la primera
// línea que empieza con «# », y si no hay ninguna, la primera línea con algo escrito. Así, al
// cambiar el título en el texto, cambia en la lista sin hacer nada más.
// direccionDe() convierte el título en el pedazo de dirección que se ve en la barra del navegador
// de la compu: sin tildes, en minúsculas y con guiones («Arequipa en dos días» → arequipa-en-dos-dias).

export interface Nota {
  id: string;
  texto: string;
}

export const EJEMPLOS: Nota[] = [
  {
    id: 'arequipa',
    texto: `# Arequipa en dos días

![La Plaza de Armas de noche](fotos/arequipa.jpg)

- **Sábado:** Monasterio de Santa Catalina
- **Domingo:** mirador de *Yanahuara* y el Mundo Alpaca

> Pedir rocoto relleno en una picantería, y queso helado de postre.

## Para llevar

| Qué | Cuánto |
| --- | --- |
| Pasajes de bus | S/ 120 |
| Entrada a Santa Catalina | S/ 40 |

Más ideas en https://es.wikipedia.org/wiki/Arequipa`,
  },
  {
    id: 'mercado',
    texto: `# Ceviche para el domingo

![Un plato de ceviche con camote y choclo](fotos/ceviche.jpg)

## Del mercado

- [x] 1 kg de pescado fresco
- [x] 20 limones
- [ ] 2 cebollas moradas
- [ ] Ají limo y culantro
- [ ] ~~Lechuga~~ camote y choclo

## Cómo se hace

1. Cortar el pescado en cubos y salarlo.
2. Exprimir los limones **justo antes**, sin apretar de más.
3. Mezclar con la cebolla y el ají, y servir *enseguida*.`,
  },
  {
    id: 'trampa',
    texto: `# Me llegó por WhatsApp

![Machu Picchu al amanecer](fotos/machu.jpg)

¡Vuelos a Cusco desde **S/ 89**! Solo por hoy. Lo copié tal cual del mensaje:

<img src="x" onerror="robar(document.cookie)">

<script>robar(document.cookie)</script>

[Reclama tu descuento](javascript:robar(document.cookie))

<a href="https://ofertas-cusco.example" onclick="robar(document.cookie)">Ver la oferta</a>`,
  },
];

/** El título de una nota: su primer «# Título», o su primera línea con algo escrito */
export function tituloDe(texto: string): string {
  const lineas = texto.split('\n');
  const titulo = lineas.find((l) => /^#\s+\S/.test(l))?.replace(/^#\s+/, '') ?? lineas.find((l) => l.trim());
  return titulo?.trim() || 'Sin título';
}

/** La dirección de la nota, para la barra del navegador: arequipa-en-dos-dias */
export function direccionDe(titulo: string): string {
  const limpia = titulo
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return limpia || 'nota';
}
// FIN PASO 1


// PASO 9: guardar las notas en el navegador
// localStorage guarda texto, así que las notas viajan como JSON. cargar() desconfía de lo que
// encuentra: puede no haber nada (la primera vez), o algo roto (otra versión de la app, o alguien
// que lo editó a mano en las DevTools). En esos casos vuelve a las notas de ejemplo.
// Recibe el almacén como parámetro: en el navegador es localStorage, y en las pruebas, uno falso.

export const CLAVE = 'notas-markdown';

export interface Libreta {
  notas: Nota[];
  actual: string;
}

type Almacen = Pick<Storage, 'getItem' | 'setItem'>;

const esNota = (n: unknown): n is Nota =>
  typeof n === 'object' && n !== null && typeof (n as Nota).id === 'string' && typeof (n as Nota).texto === 'string';

export function cargar(almacen: Almacen): Libreta {
  const ejemplos = { notas: EJEMPLOS.map((n) => ({ ...n })), actual: EJEMPLOS[0].id };
  try {
    const guardada = JSON.parse(almacen.getItem(CLAVE) ?? 'null') as Partial<Libreta> | null;
    if (!Array.isArray(guardada?.notas) || !guardada.notas.length || !guardada.notas.every(esNota)) return ejemplos;
    const actual = guardada.notas.some((n) => n.id === guardada.actual) ? guardada.actual! : guardada.notas[0].id;
    return { notas: guardada.notas, actual };
  } catch {
    return ejemplos; // no era JSON
  }
}

export function guardar(almacen: Almacen, libreta: Libreta): void {
  almacen.setItem(CLAVE, JSON.stringify(libreta));
}

/** Una nota nueva, con un id al azar y un título para empezar */
export const notaNueva = (): Nota => ({ id: crypto.randomUUID(), texto: '# Nota nueva\n\n' });
// FIN PASO 9
