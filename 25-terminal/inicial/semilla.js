// Los archivos de ejemplo de Ana: Caracol los guarda en el disco del navegador la primera vez que abre.
// Este archivo ya está hecho: no hay que tocarlo.

const PLATOS = [
  ['ceviche', 'Ceviche de pescado', 'Costa', 25, 4,
    ['1 kg de pescado blanco', '12 limones', '1 cebolla roja', '2 ajíes limo', 'Culantro picado', 'Camote sancochado', 'Choclo desgranado', 'Sal'],
    ['Corta el pescado en cubos y sálalo.', 'Exprime los limones sobre el pescado y deja 2 minutos.', 'Suma la cebolla en pluma, el limo y el culantro.', 'Sirve con camote y choclo.']],
  ['lomo-saltado', 'Lomo saltado', 'Costa', 35, 4,
    ['600 g de lomo de res', '2 tomates', '1 cebolla roja', '1 ají amarillo', 'Sillao', 'Vinagre tinto', 'Papas fritas', 'Arroz blanco'],
    ['Corta la carne en tiras y saltéala a fuego muy alto.', 'Suma la cebolla y el tomate en gajos.', 'Moja con sillao y vinagre.', 'Mezcla con las papas y sirve con arroz.']],
  ['aji-de-gallina', 'Ají de gallina', 'Costa', 50, 6,
    ['1 pechuga de gallina', '4 ajíes amarillos', '1 cebolla', '4 panes remojados en leche', 'Pecanas', 'Queso parmesano', 'Huevo duro', 'Aceitunas'],
    ['Sancocha la gallina y deshiláchala.', 'Haz un aderezo con cebolla y ají amarillo.', 'Suma el pan licuado y cocina hasta que espese.', 'Agrega la gallina, el queso y las pecanas.']],
  ['causa', 'Causa limeña', 'Costa', 40, 6,
    ['1 kg de papa amarilla', '3 ajíes amarillos', '4 limones', '1 lata de atún', 'Mayonesa', '1 palta', 'Huevo duro', 'Aceitunas'],
    ['Sancocha y prensa las papas.', 'Sazona la masa con ají, limón y aceite.', 'Arma capas de masa, relleno y palta.', 'Decora con huevo y aceitunas.']],
  ['anticuchos', 'Anticuchos', 'Costa', 30, 4,
    ['1 corazón de res', '4 ajíes panca', 'Comino', 'Ajo molido', 'Vinagre tinto', 'Papas sancochadas', 'Choclo', 'Sal'],
    ['Limpia el corazón y córtalo en trozos.', 'Marina con ají panca, ajo, comino y vinagre.', 'Ensarta en palitos.', 'Asa a la parrilla y pinta con la marinada.']],
  ['papa-a-la-huancaina', 'Papa a la huancaína', 'Sierra', 25, 4,
    ['1 kg de papa amarilla', '4 ajíes amarillos', '200 g de queso fresco', 'Leche evaporada', 'Galletas de soda', 'Huevo duro', 'Aceitunas', 'Lechuga'],
    ['Sancocha las papas.', 'Licúa el ají, el queso, la leche y las galletas.', 'Corta las papas en rodajas.', 'Báñalas con la crema y decora.']],
  ['rocoto-relleno', 'Rocoto relleno', 'Sierra', 70, 6,
    ['6 rocotos', '500 g de carne picada', '1 cebolla', 'Maní tostado', 'Pasas', 'Queso andino', 'Leche', 'Huevo'],
    ['Desvena los rocotos y hiérvelos tres veces.', 'Prepara el relleno con la carne, el maní y las pasas.', 'Rellena y cubre con queso.', 'Hornea con leche y huevo batido.']],
  ['arroz-con-pollo', 'Arroz con pollo', 'Costa', 60, 6,
    ['6 piezas de pollo', '2 tazas de arroz', '1 atado de culantro', '1 cebolla', 'Arvejas', 'Zanahoria', 'Ají amarillo', 'Cerveza negra'],
    ['Dora el pollo y resérvalo.', 'Haz un aderezo con cebolla, ají y culantro licuado.', 'Suma el arroz, las verduras y el caldo.', 'Cocina tapado y sirve con el pollo.']],
  ['picarones', 'Picarones', 'Postres', 90, 8,
    ['500 g de zapallo', '250 g de camote', 'Harina', 'Levadura', 'Anís', 'Chancaca', 'Canela y clavo', 'Aceite'],
    ['Sancocha el zapallo y el camote con anís.', 'Haz la masa con harina y levadura, y déjala crecer.', 'Fríe en aros.', 'Sirve con miel de chancaca.']],
];

/** Ruta (desde ~) → contenido de cada archivo de texto */
const SEMILLA = {
  'LEEME.txt': `Hola, Ana. Esta es Caracol, una terminal que guarda tus archivos en el navegador.
Lo que escribas aquí sigue aquí mañana, aunque cierres la pestaña.

Para empezar:
  ls            mira qué hay
  cd viajes     entra a una carpeta
  help          todos los comandos
  man grep      el manual de un comando, al costado
`,
  'viajes/itinerario.txt': `Día 1 · Lima → Cusco (vuelo 07:40)
Día 2 · Valle Sagrado, Pisac y Ollantaytambo
Día 3 · Tren a Aguas Calientes
Día 4 · Machu Picchu y Huayna Picchu
Día 5 · Vuelta a Cusco por la tarde
Día 6 · Cusco → Ica, noche en Huacachina
Día 7 · Paracas y vuelta a Lima
`,
  'viajes/notas.md': `# Antes de viajar

- Cambiar soles
- Reservar el tren a Aguas Calientes
- Llevar bloqueador y gorro
- Imprimir las entradas
- Comprar entradas a Huayna Picchu
`,
  'viajes/presupuesto.csv': `concepto,soles
vuelo,420
tren,280
entradas,152
hotel,390
bus a Ica,95
comida,240
`,
};
for (const [archivo, nombre, region, minutos, porciones, ingredientes, pasos] of PLATOS) {
  SEMILLA[`recetas/${archivo}.txt`] = `${nombre}
${region} · ${minutos} minutos · ${porciones} porciones

Ingredientes
${ingredientes.map((i) => `- ${i}`).join('\n')}

Preparación
${pasos.map((p, i) => `${i + 1}. ${p}`).join('\n')}
`;
}

/** Las fotos: se copian desde la carpeta fotos/ de la página */
const FOTOS_SEMILLA = {
  'viajes/fotos/machu-picchu.jpg': 'fotos/machu-picchu.jpg',
  'viajes/fotos/cusco.jpg': 'fotos/cusco.jpg',
  'viajes/fotos/huacachina.jpg': 'fotos/huacachina.jpg',
};

/** Los permisos de partida (en octal): las notas son privadas */
const PERMISOS_SEMILLA = {
  'viajes/notas.md': 0o640,
};
