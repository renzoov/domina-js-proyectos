// Los datos de Sazón: 512 recetas (las versiones de 9 platos, de 57 cocineras y cocineros)
// y un «servidor» de mentira para los comentarios. Este archivo está bien: no hay que tocarlo.

const PLATOS = [
  {
    nombre: 'Ceviche de pescado', foto: 'ceviche', proporcion: 0.75, region: 'Costa', minutos: 25,
    ingredientes: ['1 kg de pescado blanco', '12 limones', '1 cebolla roja', '2 ajíes limo', 'Culantro picado', 'Camote sancochado', 'Choclo desgranado', 'Sal'],
    pasos: ['Corta el pescado en cubos y sálalo.', 'Exprime los limones sobre el pescado y deja 2 minutos.', 'Suma la cebolla en pluma, el ají y el culantro.', 'Sirve con camote y choclo.'],
  },
  {
    nombre: 'Lomo saltado', foto: 'lomo', proporcion: 0.75, region: 'Costa', minutos: 35,
    ingredientes: ['600 g de lomo de res', '2 tomates', '1 cebolla roja', '1 ají amarillo', 'Sillao', 'Vinagre tinto', 'Papas fritas', 'Arroz blanco'],
    pasos: ['Corta la carne en tiras y saltéala a fuego muy alto.', 'Suma la cebolla y el tomate en gajos.', 'Moja con sillao y vinagre.', 'Mezcla con las papas y sirve con arroz.'],
  },
  {
    nombre: 'Ají de gallina', foto: 'aji', proporcion: 0.75, region: 'Costa', minutos: 50,
    ingredientes: ['1 pechuga de gallina', '4 ajíes amarillos', '1 cebolla', '4 panes remojados en leche', 'Pecanas', 'Queso parmesano', 'Huevo duro', 'Aceitunas'],
    pasos: ['Sancocha la gallina y deshiláchala.', 'Haz un aderezo con cebolla y ají amarillo.', 'Suma el pan licuado y cocina hasta que espese.', 'Agrega la gallina, el queso y las pecanas.'],
  },
  {
    nombre: 'Causa limeña', foto: 'causa', proporcion: 0.81, region: 'Costa', minutos: 40,
    ingredientes: ['1 kg de papa amarilla', '3 ajíes amarillos', '4 limones', '1 lata de atún', 'Mayonesa', '1 palta', 'Huevo duro', 'Aceitunas'],
    pasos: ['Sancocha y prensa las papas.', 'Sazona la masa con ají, limón y aceite.', 'Arma capas de masa, relleno y palta.', 'Decora con huevo y aceitunas.'],
  },
  {
    nombre: 'Anticuchos', foto: 'anticuchos', proporcion: 0.75, region: 'Costa', minutos: 30,
    ingredientes: ['1 corazón de res', '4 ajíes panca', 'Comino', 'Ajo molido', 'Vinagre tinto', 'Papas sancochadas', 'Choclo', 'Sal'],
    pasos: ['Limpia el corazón y córtalo en trozos.', 'Marina con ají panca, ajo, comino y vinagre.', 'Ensarta en palitos.', 'Asa a la parrilla y pinta con la marinada.'],
  },
  {
    nombre: 'Papa a la huancaína', foto: 'huancaina', proporcion: 0.73, region: 'Sierra', minutos: 25,
    ingredientes: ['1 kg de papa amarilla', '4 ajíes amarillos', '200 g de queso fresco', 'Leche evaporada', 'Galletas de soda', 'Huevo duro', 'Aceitunas', 'Lechuga'],
    pasos: ['Sancocha las papas.', 'Licúa el ají, el queso, la leche y las galletas.', 'Corta las papas en rodajas.', 'Báñalas con la crema y decora.'],
  },
  {
    nombre: 'Rocoto relleno', foto: 'rocoto', proporcion: 1.19, region: 'Sierra', minutos: 70,
    ingredientes: ['6 rocotos', '500 g de carne picada', '1 cebolla', 'Maní tostado', 'Pasas', 'Queso andino', 'Leche', 'Huevo'],
    pasos: ['Desvena los rocotos y hiérvelos tres veces.', 'Prepara el relleno con la carne, el maní y las pasas.', 'Rellena y cubre con queso.', 'Hornea con leche y huevo batido.'],
  },
  {
    nombre: 'Arroz con pollo', foto: 'arroz', proporcion: 1.33, region: 'Costa', minutos: 60,
    ingredientes: ['6 piezas de pollo', '2 tazas de arroz', '1 atado de culantro', '1 cebolla', 'Arvejas', 'Zanahoria', 'Ají amarillo', 'Cerveza negra'],
    pasos: ['Dora el pollo y resérvalo.', 'Haz un aderezo con cebolla, ají y culantro licuado.', 'Suma el arroz, las verduras y el caldo.', 'Cocina tapado y sirve con el pollo.'],
  },
  {
    nombre: 'Picarones', foto: 'picarones', proporcion: 0.75, region: 'Postres', minutos: 90,
    ingredientes: ['500 g de zapallo', '250 g de camote', 'Harina', 'Levadura', 'Anís', 'Chancaca', 'Canela y clavo', 'Aceite'],
    pasos: ['Sancocha el zapallo y el camote con anís.', 'Haz la masa con harina y levadura, y déjala crecer.', 'Fríe en aros.', 'Sirve con miel de chancaca.'],
  },
];

const COCINERAS = [
  ['Rosa', 'Chiclayo'], ['Julio', 'Lima'], ['Marisol', 'Arequipa'], ['Teodoro', 'Trujillo'], ['Carmen', 'Piura'], ['Wilfredo', 'Cusco'],
  ['Elena', 'Huancayo'], ['Raúl', 'Callao'], ['Doris', 'Ica'], ['Fermín', 'Tacna'], ['Yolanda', 'Puno'], ['Abel', 'Cajamarca'],
  ['Norma', 'Ayacucho'], ['César', 'Tumbes'], ['Gladys', 'Huaraz'], ['Alberto', 'Iquitos'], ['Pilar', 'Moquegua'], ['Hugo', 'Chimbote'],
  ['Lucía', 'Lima'], ['Ernesto', 'Arequipa'], ['Maruja', 'Chincha'], ['Óscar', 'Pucallpa'], ['Betty', 'Huánuco'], ['Gonzalo', 'Tarapoto'],
  ['Flor', 'Lambayeque'], ['Andrés', 'Cusco'], ['Teresa', 'Barranco'], ['Víctor', 'Juliaca'], ['Zoila', 'Sullana'], ['Mario', 'Huacho'],
  ['Inés', 'Chachapoyas'], ['Félix', 'Abancay'], ['Nelly', 'Talara'], ['Jorge', 'Moyobamba'], ['Silvia', 'Pisco'], ['Ramón', 'Jaén'],
  ['Olga', 'Tarma'], ['Luis', 'Nazca'], ['Delia', 'Huancavelica'], ['Pedro', 'Ilo'], ['Rocío', 'Surco'], ['Manuel', 'Paita'],
  ['Hilda', 'Puerto Maldonado'], ['Eduardo', 'Cerro de Pasco'], ['Susana', 'Chosica'], ['Walter', 'Andahuaylas'], ['Luz', 'Huaral'],
  ['Germán', 'Cañete'], ['Ana', 'Ferreñafe'], ['Tomás', 'Sicuani'], ['Celia', 'Mollendo'], ['Rubén', 'Bagua'], ['Margot', 'Chancay'],
  ['Augusto', 'Yurimaguas'], ['Irma', 'Camaná'], ['Simón', 'Oxapampa'], ['Patricia', 'Lima'],
];

// Cada versión le pone su toque
const TOQUES = ['Un toque de kion', 'Ají amarillo extra', 'Hierba buena', 'Rocoto en rodajas', 'Ajo tostado', 'Pimienta de chapa',
  'Huacatay', 'Un chorrito de pisco', 'Cebolla china', 'Maíz cancha', 'Orégano seco', 'Leche de tigre', 'Ajonjolí', 'Panca molido'];

const RECETAS = Array.from({ length: 512 }, (_, id) => {
  const plato = PLATOS[id % PLATOS.length];
  const [cocinera, ciudad] = COCINERAS[Math.floor(id / PLATOS.length) % COCINERAS.length];
  const toques = [TOQUES[(id * 5) % TOQUES.length], TOQUES[(id * 11 + 3) % TOQUES.length]];
  return {
    id,
    plato: plato.nombre,
    foto: plato.foto,
    proporcion: plato.proporcion,
    region: plato.region,
    cocinera,
    ciudad,
    minutos: Math.max(15, plato.minutos + (((id * 13) % 5) - 2) * 5),
    porciones: 2 + ((id * 7) % 5),
    estrellas: 3.5 + ((id * 17) % 4) * 0.5,
    ingredientes: [...plato.ingredientes, ...new Set(toques)],
    pasos: plato.pasos,
  };
});

const COMENTARIOS = [
  ['Mili', 'Me salió igualito al de mi abuela.'], ['Javier', 'Le puse menos ají y quedó perfecto para los chicos.'],
  ['Sofía', 'El toque final hace la diferencia.'], ['Kike', 'Lo hice el domingo y no sobró nada.'],
  ['Paola', 'La próxima vez le pongo el doble.'], ['Beto', 'Rápido y rico, como dice la receta.'],
];

/**
 * El «servidor» de los comentarios: contesta después de un rato, y a veces falla
 * (como cualquier red de verdad): una de cada 7 recetas falla la primera vez que se pide.
 * Devuelve una promesa.
 */
const yaFallaron = new Set();
function pedirComentarios(id) {
  return new Promise((resolver, rechazar) => {
    setTimeout(() => {
      if (id % 7 === 3 && !yaFallaron.has(id)) {
        yaFallaron.add(id);
        rechazar(new Error('La red falló'));
      } else {
        resolver(Array.from({ length: id % 4 }, (_, i) => COMENTARIOS[(id + i) % COMENTARIOS.length]));
      }
    }, 250 + (id % 4) * 60);
  });
}
