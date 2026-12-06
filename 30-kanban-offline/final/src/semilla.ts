// Los tableros de ejemplo: lo que ve Chamba la primera vez que se abre, antes de guardar nada.
// Las fechas son relativas a hoy: la feria siempre es en 7 días, y las tareas llevan sus días en Haciendo.
// Este archivo ya viene hecho.
import type { Tablero, Tarea } from './tipos';

const DIA = 24 * 60 * 60 * 1000;

/** El momento de hace n días */
const hace = (n: number): number => Date.now() - n * DIA;

/** El día de dentro de n días, como «2026-12-13» */
function enDias(n: number): string {
  const d = new Date(Date.now() + n * DIA);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const lista = (...items: [string, boolean][]) => items.map(([texto, hecho]) => ({ texto, hecho }));

function tarea(t: Partial<Tarea> & Pick<Tarea, 'id' | 'titulo' | 'columna' | 'etiqueta'>): Tarea {
  return { persona: null, foto: null, lista: [], vence: null, movidaEn: hace(1), ...t };
}

export function tablerosDeEjemplo(): Tablero[] {
  const feria: Tablero = {
    id: 'feria',
    nombre: 'Feria Sabores de Barranco',
    fecha: enDias(7),
    siguiente: 24,
    tareas: [
      tarea({ id: 'CH-021', titulo: 'Show de marinera al mediodía', columna: 'ideas', etiqueta: 'Escenario', persona: 'tomas', foto: 'marinera.jpg' }),
      tarea({ id: 'CH-022', titulo: 'Concurso del mejor pisco sour', columna: 'ideas', etiqueta: 'Bebidas', persona: 'lucho', foto: 'pisco-sour.jpg' }),
      tarea({ id: 'CH-023', titulo: 'Puesto de panetón artesanal', columna: 'ideas', etiqueta: 'Comida', foto: 'paneton.jpg' }),
      tarea({ id: 'CH-014', titulo: 'Pedir el permiso a la municipalidad', columna: 'hacer', etiqueta: 'Trámites', persona: 'ana', vence: enDias(3),
        lista: lista(['Carta firmada por la junta vecinal', true], ['Copia del DNI de Ana', false], ['Pagar el derecho de trámite', false]) }),
      tarea({ id: 'CH-016', titulo: 'Afiche con la foto del ceviche', columna: 'hacer', etiqueta: 'Diseño', persona: 'diego', foto: 'ceviche.jpg', vence: enDias(4),
        lista: lista(['Elegir la mejor foto del ceviche', false], ['Escribir la fecha y el lugar', false], ['Mandar a imprimir 50 afiches', false]) }),
      tarea({ id: 'CH-017', titulo: 'Cotizar 40 mesas y sillas', columna: 'hacer', etiqueta: 'Trámites', persona: 'lucho', vence: enDias(5) }),
      tarea({ id: 'CH-019', titulo: 'Puestos de artesanía', columna: 'hacer', etiqueta: 'Artesanía', persona: 'tomas', foto: 'ceramica.jpg',
        lista: lista(['Llamar a la asociación', true], ['Lista de 12 artesanos', true], ['Repartir los toldos', false], ['Mapa de los puestos', false], ['Confirmar luz eléctrica', false], ['Carteles con los nombres', false]) }),
      tarea({ id: 'CH-011', titulo: 'Probar la receta de anticuchos', columna: 'haciendo', etiqueta: 'Comida', persona: 'lucho', foto: 'anticuchos.jpg', vence: enDias(2), movidaEn: hace(4),
        lista: lista(['Comprar 2 kg de corazón de res', true], ['Macerar con ají panca una noche', true], ['Probar en la parrilla de Lucho', true], ['Elegir la salsa: rocoto o ají amarillo', false], ['Calcular para 300 palitos', false]) }),
      tarea({ id: 'CH-012', titulo: 'Reservar la explanada de la Costa Verde', columna: 'haciendo', etiqueta: 'Trámites', persona: 'ana', foto: 'costa-verde.jpg', vence: enDias(3), movidaEn: hace(6),
        lista: lista(['Llamar a la municipalidad', true], ['Pagar la reserva', false]) }),
      tarea({ id: 'CH-013', titulo: 'Menú de causas para 300 personas', columna: 'haciendo', etiqueta: 'Comida', persona: 'diego', foto: 'causa.jpg', vence: enDias(6), movidaEn: hace(1),
        lista: lista(['Receta base de causa', true], ['Probar con pollo y con atún', true], ['Cotizar 30 kg de papa amarilla', false], ['Moldes para 300', false]) }),
      tarea({ id: 'CH-009', titulo: 'Puesto de churros confirmado', columna: 'hecho', etiqueta: 'Comida', persona: 'tomas', foto: 'churros.jpg' }),
      tarea({ id: 'CH-007', titulo: 'Reunión con los vecinos', columna: 'hecho', etiqueta: 'Trámites', persona: 'ana', foto: 'cowork.jpg' }),
      tarea({ id: 'CH-003', titulo: 'Logo de la feria', columna: 'hecho', etiqueta: 'Diseño', persona: 'diego' }),
      tarea({ id: 'CH-001', titulo: 'Elegir la fecha', columna: 'hecho', etiqueta: 'Trámites', persona: 'ana' }),
      tarea({ id: 'CH-002', titulo: 'Grupo de voluntarios', columna: 'hecho', etiqueta: 'Trámites', persona: 'lucho' }),
      tarea({ id: 'CH-004', titulo: 'Cuenta de Instagram', columna: 'hecho', etiqueta: 'Diseño', persona: 'diego' }),
      tarea({ id: 'CH-005', titulo: 'Presupuesto de la feria', columna: 'hecho', etiqueta: 'Trámites', persona: 'ana' }),
      tarea({ id: 'CH-006', titulo: 'Equipo de sonido prestado', columna: 'hecho', etiqueta: 'Escenario', persona: 'tomas' }),
      tarea({ id: 'CH-008', titulo: 'Proveedor de hielo', columna: 'hecho', etiqueta: 'Bebidas', persona: 'lucho' }),
    ],
  };
  const mudanza: Tablero = {
    id: 'mudanza',
    nombre: 'Mudanza de Rosa',
    fecha: enDias(20),
    siguiente: 6,
    tareas: [
      tarea({ id: 'MU-005', titulo: 'Regalar los libros que no entran', columna: 'ideas', etiqueta: 'Trámites', persona: 'ana' }),
      tarea({ id: 'MU-003', titulo: 'Conseguir 30 cajas', columna: 'hacer', etiqueta: 'Trámites', persona: 'lucho', vence: enDias(10) }),
      tarea({ id: 'MU-004', titulo: 'Contratar la camioneta', columna: 'haciendo', etiqueta: 'Trámites', persona: 'tomas', movidaEn: hace(2),
        lista: lista(['Pedir tres precios', true], ['Elegir uno', false]) }),
      tarea({ id: 'MU-001', titulo: 'Avisar al casero', columna: 'hecho', etiqueta: 'Trámites', persona: 'ana' }),
      tarea({ id: 'MU-002', titulo: 'Almuerzo de despedida', columna: 'hecho', etiqueta: 'Comida', persona: 'diego', foto: 'causa.jpg' }),
    ],
  };
  return [feria, mudanza];
}
