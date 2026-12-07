// main.ts: arranca la página. Monta el panel de Cusco y, desde el paso 9, pone a MSW a contestar en
// lugar de Open-Meteo. Desde el paso 7, cada paso le agrega unas líneas.
import './estilos.css';

// ARRANQUE (desde el PASO 7): el panel de Cusco, que pide el pronóstico a Open-Meteo (todavía, a internet)
import { porId } from './ciudades';
import { montarPanel } from './panel';
import { arrancarMocks } from './mocks/navegador'; // PASO 9
import { ESCENARIOS, type Escenario } from './mocks/handlers'; // PASO 10
import { alPedir, elegir, escenarioDeLaDireccion } from './mocks/navegador'; // PASO 10
import { anotar, marcarEscenario, pintarEscenarios } from './vista'; // PASO 10

const panel = montarPanel(document.getElementById('panel')!, porId('cusco'));

// MSW tiene que estar listo antes del primer pedido: si no, ese pedido sale a internet // PASO 9
await arrancarMocks(); // PASO 9

// Los escenarios: elegir uno cambia el handler, lo marca, muestra su código y vuelve a pedir // PASO 10
function cambiarA(escenario: Escenario) { // PASO 10
  elegir(escenario); // PASO 10
  marcarEscenario(escenario); // PASO 10
  panel.cargar(); // PASO 10
} // PASO 10
pintarEscenarios(ESCENARIOS, cambiarA); // PASO 10
alPedir(anotar); // PASO 10
const inicial = escenarioDeLaDireccion(); // PASO 10
elegir(inicial); // PASO 10
marcarEscenario(inicial); // PASO 10

panel.cargar();
