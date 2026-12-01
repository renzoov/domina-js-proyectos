// Pruebas del Recetario en modo cocina (Mantel de hule), una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright:
// abre la página con el app.js tal como queda después de cada paso y evalúa cada prueba en ella.
// Una prueba es código que corre en la página y devuelve true si el paso funciona
// (o una promesa que termina en true). Corren en orden, en la misma página.
// Cada paso abre la página en un navegador limpio: localStorage empieza vacío.
//
// Lo que no se puede probar de verdad en un navegador sin pantalla (la voz, la
// vibración, la pantalla encendida, el diálogo de imprimir) se cambia por
// funciones falsas que anotan que las llamaron.

const respirar = (ms = 60) => `await new Promise((listo) => setTimeout(listo, ${ms}))`;
/** speak falso: anota lo que le pidieron leer */
const sinVoz = `window.leido = []; speechSynthesis.speak = (dicho) => leido.push(dicho);`;

export const pruebas = [
  {
    paso: 1,
    que: 'las tres recetas, los pasillos, el estado y crear()',
    codigo: `(() => RECETAS.length === 3 && RECETAS.every((r) => r.ingredientes.length && r.pasos.length === 6 && r.porciones === 4)
      && RECETAS[0].ingredientes[0].unidad === 'g' && Array.isArray(RECETAS[0].ingredientes[1].nombre)
      && RECETAS[0].pasos.filter((p) => p.minutos).length === 4 && PASILLOS.length === 4
      && cuantasPorciones(1) === '1 porción' && cuantasPorciones(6) === '6 porciones'
      && estado.temporizadores instanceof Map && crear('b', { textContent: 'x' }).outerHTML === '<b>x</b>')()`,
  },
  {
    paso: 2,
    que: 'las fracciones de cocina, los gramos y litros con Intl, y los plurales',
    codigo: `(() => {
      const t = (ing, f = 1) => { const { cuanto, que } = textoIngrediente(ing, f); return cuanto + ' ' + que; };
      return enFraccion(1.5) === '1 ½' && enFraccion(0.75) === '¾' && enFraccion(3) === '3' && enFraccion(2.4) === '2,4'
        && enFraccion(1 / 3) === '⅓' && enFraccion(1.98) === '2' && enFraccion(4.5) === '4 ½'
        && /^900\\sg de lomo fino$/.test(t({ cantidad: 600, unidad: 'g', nombre: 'lomo fino' }, 1.5))
        && /^1,5\\skg de papas$/.test(t({ cantidad: 1000, unidad: 'g', nombre: 'papas' }, 1.5))
        && /^375\\sml de agua$/.test(t({ cantidad: 250, unidad: 'ml', nombre: 'agua' }, 1.5))
        && /^1,5\\sl de leche$/.test(t({ cantidad: 1000, unidad: 'ml', nombre: 'leche' }, 1.5))
        && t({ cantidad: 0.5, unidad: 'taza', nombre: 'culantro' }, 1.5) === '¾ taza de culantro'
        && t({ cantidad: 1, unidad: 'taza', nombre: 'arroz' }, 1.5) === '1 ½ tazas de arroz'
        && t({ cantidad: 1, nombre: ['cebolla roja', 'cebollas rojas'] }) === '1 cebolla roja'
        && t({ cantidad: 2, nombre: ['cebolla roja', 'cebollas rojas'] }, 1.5) === '3 cebollas rojas';
    })()`,
  },
  {
    paso: 3,
    que: 'la receta en la hoja: las pestañas, la foto, los ingredientes y elegir otra',
    codigo: `(() => {
      const pestanas = [...recetasNav.querySelectorAll('.receta-pestana')];
      const inicio = pestanas.length === 3 && pestanas[0].getAttribute('aria-pressed') === 'true' && titulo.textContent === 'Lomo saltado'
        && foto.getAttribute('src') === 'fotos/lomo-saltado.jpg' && ingredientesLista.children.length === 10
        && /^600\\sg de lomo fino$/.test(ingredientesLista.children[0].textContent) && /para 4 porciones/.test(para.textContent);
      pestanas[1].click();
      const ceviche = titulo.textContent === 'Ceviche' && pestanas[1].getAttribute('aria-pressed') === 'true'
        && localStorage.getItem('recetario-receta') === 'ceviche' && ingredientesLista.children.length === 8;
      pestanas[0].click();
      return inicio && ceviche && titulo.textContent === 'Lomo saltado';
    })()`,
  },
  {
    paso: 4,
    que: '− y + cambian las porciones, los ingredientes se reescriben y cada receta las recuerda',
    codigo: `(() => {
      masBoton.click();
      masBoton.click();
      const seis = porcionesSalida.value === '6' && /^900\\sg de lomo fino$/.test(ingredientesLista.children[0].textContent)
        && /para 6 porciones/.test(para.textContent) && localStorage.getItem('recetario-porciones-lomo-saltado') === '6';
      recetasNav.children[1].click();
      const otra = porcionesSalida.value === '4';
      recetasNav.children[0].click();
      const recuerda = porcionesSalida.value === '6';
      cambiarPorciones(-20);
      const minimo = porcionesSalida.value === '1' && menosBoton.disabled && !masBoton.disabled;
      cambiarPorciones(3);
      localStorage.setItem('recetario-porciones-ceviche', 'muchas');
      const revisa = leerPorciones(RECETAS[1]) === 4;
      return seis && otra && recuerda && minimo && revisa && porcionesSalida.value === '4';
    })()`,
  },
  {
    paso: 5,
    que: 'los pasos de a uno: Anterior y Siguiente, los puntos y las flechas',
    codigo: `(() => {
      const inicio = pasoNumero.textContent === 'Paso 1 de 6' && anteriorBoton.disabled && !siguienteBoton.disabled
        && pasoTexto.textContent === 'Corta el lomo en tiras gruesas y sazónalo.' && puntos.children.length === 6;
      siguienteBoton.click();
      const dos = pasoNumero.textContent === 'Paso 2 de 6' && puntos.querySelector('[aria-current="step"]').textContent === '2'
        && puntos.querySelector('button').classList.contains('hecho');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }));
      const tres = estado.paso === 2;
      puntos.querySelectorAll('button')[5].click();
      const ultimo = siguienteBoton.disabled && pasoNumero.textContent === 'Paso 6 de 6';
      puntos.querySelector('button').click();
      return inicio && dos && tres && ultimo && estado.paso === 0;
    })()`,
  },
  {
    paso: 6,
    que: 'esperar() es una promesa que se cumple a tiempo y que AbortController cancela',
    codigo: `(async () => {
      const antes = Date.now();
      await esperar(40);
      const espero = Date.now() - antes >= 35;
      const control = new AbortController();
      const promesa = esperar(5000, control.signal);
      control.abort();
      let error = null;
      try { await promesa; } catch (e) { error = e; }
      const yaCancelada = await esperar(10, AbortSignal.abort()).then(() => false, (e) => e.name === 'AbortError');
      return espero && error?.name === 'AbortError' && yaCancelada
        && reloj(102000) === '1:42' && reloj(300) === '0:01' && reloj(-5) === '0:00' && minutosLargos.format(8) === '8 minutos';
    })()`,
  },
  {
    paso: 7,
    que: 'los imanes: varios a la vez, ordenados, que suenan, suman un minuto y se quitan',
    codigo: `(async () => {
      ${sinVoz}
      irAPaso(2);
      const boton = !temporizarBoton.hidden && /^Poner 8 minutos · Papas fritas$/.test(temporizarBoton.textContent.trim());
      temporizarBoton.click();
      const papas = estado.temporizadores.size === 1 && listaImanes.children.length === 1 && temporizarBoton.disabled && sinImanes.hidden;
      const rapido = ponerTemporizador('Rápido', 0.5);
      const orden = listaImanes.firstElementChild.dataset.id === String(rapido.id);
      const prueba = ponerTemporizador('Prueba', 0.001);
      ${respirar(250)};
      const iman = imanes.get(prueba.id);
      const sono = prueba.listo && iman.classList.contains('listo') && iman.querySelector('[data-tiempo]').textContent === '¡Listo!'
        && listaImanes.firstElementChild === iman && rapido.listo === false && imanes.get(rapido.id).classList.contains('pronto');
      iman.querySelector('[data-accion="mas"]').click();
      const mas = !prueba.listo && prueba.termina > Date.now() + 55000;
      for (const t of [...estado.temporizadores.values()]) quitar(t);
      irAPaso(0);
      return boton && papas && orden && sono && mas && estado.temporizadores.size === 0 && listaImanes.children.length === 0
        && !sinImanes.hidden && temporizarBoton.hidden;
    })()`,
  },
  {
    paso: 8,
    que: 'al sonar: pitidos con Web Audio, vibración y un aviso',
    codigo: `(() => {
      ${sinVoz}
      const vibro = [];
      navigator.vibrate = (patron) => vibro.push(patron);
      prepararSonido();
      sonar({ nombre: 'Arroz' });
      return audio instanceof AudioContext && vibro.length === 1 && aviso.textContent === '¡Listo: Arroz!' && !aviso.hidden;
    })()`,
  },
  {
    paso: 9,
    que: '«Leer en voz alta» lee el paso en español, y el temporizador avisa en voz alta',
    codigo: `(() => {
      ${sinVoz}
      leerBoton.click();
      const paso = leido.length === 1 && leido[0] instanceof SpeechSynthesisUtterance && leido[0].lang === 'es'
        && leido[0].text.startsWith('Paso 1. Corta el lomo') && !leerBoton.hidden;
      sonar({ nombre: 'Masa' });
      return paso && leido.length === 2 && /Masa/.test(leido[1].text);
    })()`,
  },
  {
    paso: 10,
    que: 'la pantalla encendida con Wake Lock: se pide, se suelta y se vuelve a pedir',
    codigo: `(async () => {
      let pedidos = 0;
      const candadoFalso = () => {
        const falso = new EventTarget();
        falso.release = async () => falso.dispatchEvent(new Event('release'));
        return falso;
      };
      navigator.wakeLock.request = async (tipo) => (pedidos++, tipo === 'screen' ? candadoFalso() : null);
      pantallaBoton.click();
      ${respirar()};
      const prendida = pantallaBoton.getAttribute('aria-pressed') === 'true' && estado.quierePantalla && pedidos === 1;
      // el sistema lo suelta (como al cambiar de pestaña) y, al volver, se pide otra vez
      candado.dispatchEvent(new Event('release'));
      const soltado = pantallaBoton.getAttribute('aria-pressed') === 'false';
      document.dispatchEvent(new Event('visibilitychange'));
      ${respirar()};
      const otraVez = pedidos === 2 && pantallaBoton.getAttribute('aria-pressed') === 'true';
      pantallaBoton.click();
      ${respirar()};
      return prendida && soltado && otraVez && pantallaBoton.getAttribute('aria-pressed') === 'false' && !estado.quierePantalla;
    })()`,
  },
  {
    paso: 11,
    que: 'la lista de compras: agrupada por pasillo, con lo marcado guardado, y para imprimir',
    codigo: `(() => {
      abrirComprasBoton.click();
      const pasillos = [...comprasLista.querySelectorAll('h3')].map((h) => h.textContent).join('|');
      const abierta = comprasDialogo.open && pasillos === 'Verduras y frutas|Carnes y pescados|Abarrotes'
        && /^Lomo saltado, para 4 porciones$/.test(comprasPara.textContent) && comprasLista.querySelectorAll('input').length === 10;
      const casilla = comprasLista.querySelector('input');
      casilla.checked = true;
      casilla.dispatchEvent(new Event('change', { bubbles: true }));
      comprasDialogo.close();
      abrirComprasBoton.click();
      const recuerda = comprasLista.querySelector('input').checked && localStorage.getItem('recetario-compras-lomo-saltado') === '[1]';
      desmarcarBoton.click();
      const desmarcada = !comprasLista.querySelector('input:checked');
      let imprimio = false;
      window.print = () => (imprimio = true);
      imprimirBoton.click();
      comprasDialogo.close();
      return abierta && recuerda && desmarcada && imprimio;
    })()`,
  },
];
