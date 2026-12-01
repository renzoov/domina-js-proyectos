// Pruebas del Puzzle deslizante (Cromos deslizantes), una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright:
// abre la página con el app.js tal como queda después de cada paso y evalúa cada prueba en ella.
// Una prueba es código que corre en la página y devuelve true si el paso funciona
// (o una promesa que termina en true). Corren en orden, en la misma página.
// Cada paso abre la página en un navegador limpio: localStorage empieza vacío.

/** Deja correr lo pendiente y un poco más */
const respirar = (ms = 30) => `await new Promise((listo) => setTimeout(listo, ${ms}))`;

/** Pone un tablero conocido en el estado y en pantalla */
const poner = (matriz) => `estado.n = ${matriz.length}; estado.tablero = ${JSON.stringify(matriz)}; estado.movimientos = 0; estado.armado = false; armarPiezas(); pintar();`;

// Un 4 × 4 al que le falta una jugada: el hueco en (3, 2) y la 15 a su derecha
const CASI = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 0, 15]];
// El hueco al medio de la fila 1, para mover filas y columnas enteras
const MEDIO = [[1, 2, 3, 4], [5, 0, 6, 7], [9, 10, 11, 8], [13, 14, 15, 12]];

export const pruebas = [
  {
    paso: 1,
    que: 'la colección, reloj() con padStart y crear()',
    codigo: `COLECCION.length === 8 && TAMAÑOS.join() === '3,4,5' && COLECCION.every((c) => /^#[0-9a-f]{6}$/.test(c.color))
      && reloj(84) === '1:24' && reloj(5) === '0:05' && reloj(3725) === '1:02:05' && reloj(59.9) === '0:59'
      && tamañoTexto(4) === '4 × 4' && plural(1, 'movimiento') === '1 movimiento'
      && crear('b', { textContent: '7', dataset: { numero: 7 } }).outerHTML === '<b data-numero="7">7</b>'`,
  },
  {
    paso: 2,
    que: 'el tablero es una matriz: armado(), buscar() y enSuSitio()',
    codigo: `JSON.stringify(armado(3)) === '[[1,2,3],[4,5,6],[7,8,0]]'
      && JSON.stringify(armado(4)[3]) === '[13,14,15,0]'
      && JSON.stringify(buscar(armado(4), 0)) === '{"fila":3,"col":3}'
      && JSON.stringify(buscar([[5, 0], [1, 2]], 1)) === '{"fila":1,"col":0}' && buscar(armado(3), 99) === null
      && enSuSitio(armado(5)) === 24 && enSuSitio(${JSON.stringify(CASI)}) === 14
      && estaArmado(armado(4)) && !estaArmado(${JSON.stringify(CASI)})
      && JSON.stringify(enFilas([1, 2, 3, 4, 5, 6, 7, 8, 0], 3)) === '[[1,2,3],[4,5,6],[7,8,0]]'`,
  },
  {
    paso: 3,
    que: 'inversiones() y tieneSolucion(), y mezclar() siempre da un desorden con solución',
    codigo: `(() => {
      const lista = [1, 2, 3, 4, 5, 6, 8, 7, 0];
      const imposible = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 15, 14, 0];
      let todos = true;
      for (let i = 0; i < 300; i++) {
        const n = TAMAÑOS[i % 3];
        const m = mezclar(n);
        const plano = m.flat();
        todos &&= m.length === n && m.every((f) => f.length === n) && tieneSolucion(plano, n) && !estaArmado(m)
          && plano.toSorted((a, b) => a - b).every((v, j) => v === j);
      }
      const copia = [1, 2, 3];
      const mezclada = barajar(copia);
      return inversiones(lista) === 1 && inversiones(armado(4).flat()) === 0
        && tieneSolucion(armado(3).flat(), 3) && tieneSolucion(armado(4).flat(), 4) && tieneSolucion(armado(5).flat(), 5)
        && !tieneSolucion(lista, 3) && !tieneSolucion(imposible, 4)
        && tieneSolucion([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0, 13, 14, 15, 12], 4)
        && todos && copia.join() === '1,2,3' && mezclada.length === 3;
    })()`,
  },
  {
    paso: 4,
    que: 'el estado se pinta: 15 piezas, cada una con su parte de la foto y su lugar',
    codigo: `(() => {
      ${poner(CASI)}
      const quince = piezas.get(15);
      const siete = piezas.get(7);
      return tablero.children.length === 15 && piezas.size === 15 && tablero.dataset.n === '4'
        && quince.style.getPropertyValue('--fila') === '3' && quince.style.getPropertyValue('--col') === '3'
        && quince.style.backgroundPosition === '66.6667% 100%' && siete.classList.contains('en-su-sitio') && !quince.classList.contains('en-su-sitio')
        && titulo.textContent === 'Arequipa' && tablero.style.getPropertyValue('--foto').includes('fotos/arequipa.jpg')
        && sitioTexto.textContent === '14/15' && movimientosTexto.textContent === '0';
    })()`,
  },
  {
    paso: 5,
    que: 'deslizar() mueve una fila o una columna entera hacia el hueco, y un toque juega',
    codigo: `(async () => {
      const m = ${JSON.stringify(MEDIO)};
      const camino = caminoAlHueco(m, 1, 3);
      const movidas = deslizar(m, 1, 3);
      const filaBien = JSON.stringify(m[1]) === '[5,6,7,0]';
      const columna = deslizar(m, 3, 3);
      const columnaBien = m[1][3] === 8 && m[2][3] === 12 && m[3][3] === 0;
      const nada = deslizar(m, 0, 0);
      ${poner(MEDIO)}
      piezas.get(7).click();
      ${respirar()};
      return camino.length === 2 && movidas === 2 && filaBien && columna === 2 && columnaBien && nada === 0
        && estado.movimientos === 2 && movimientosTexto.textContent === '2'
        && piezas.get(7).style.getPropertyValue('--col') === '2' && piezas.get(6).style.getPropertyValue('--col') === '1';
    })()`,
  },
  {
    paso: 6,
    que: 'las flechas mueven la pieza que está junto al hueco',
    codigo: `(() => {
      ${poner(MEDIO)}
      const tecla = (key) => document.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      tecla('ArrowLeft');  // la 6, a la derecha del hueco, va a la izquierda
      const izquierda = estado.tablero[1][1] === 6 && estado.tablero[1][2] === 0;
      tecla('ArrowUp');    // la 11, debajo del hueco, sube
      const arriba = estado.tablero[1][2] === 11 && estado.tablero[2][2] === 0;
      tecla('ArrowDown');  // vuelve a bajar
      return izquierda && arriba && estado.tablero[2][2] === 11 && estado.movimientos === 3;
    })()`,
  },
  {
    paso: 7,
    que: 'arrastrar una pieza con Pointer Events: si pasa un tercio de la casilla, se mueve',
    codigo: `(async () => {
      ${poner(MEDIO)}
      const pieza = piezas.get(6);
      const caja = pieza.getBoundingClientRect();
      const x = caja.left + caja.width / 2;
      const y = caja.top + caja.height / 2;
      const puntero = (tipo, dx) => pieza.dispatchEvent(new PointerEvent(tipo, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, button: tipo === 'pointermove' ? -1 : 0, clientX: x + dx, clientY: y }));
      // poquito: vuelve a su lugar
      puntero('pointerdown', 0); puntero('pointermove', -10); puntero('pointerup', -10);
      const sinMover = estado.tablero[1][2] === 6;
      // hacia el lado contrario: no avanza
      puntero('pointerdown', 0); puntero('pointermove', 40);
      const traba = pieza.style.translate === '' || pieza.style.translate.startsWith('0px') || pieza.style.translate === '-0px';
      puntero('pointerup', 40);
      // más de un tercio hacia el hueco: se mueve
      puntero('pointerdown', 0); puntero('pointermove', -caja.width * 0.6);
      const sigue = pieza.classList.contains('arrastrando') && parseFloat(pieza.style.translate) < 0;
      puntero('pointerup', -caja.width * 0.6);
      ${respirar()};
      return sinMover && traba && sigue && estado.tablero[1][1] === 6 && estado.movimientos === 1
        && !pieza.classList.contains('arrastrando') && pieza.style.translate === '';
    })()`,
  },
  {
    paso: 8,
    que: 'el reloj arranca con la primera jugada y cuenta con Date.now()',
    codigo: `(async () => {
      ${poner(MEDIO)}
      estado.segundos = 0;
      detenerReloj();
      const quieto = intervalo === null;
      jugar(1, 2);
      const corre = intervalo !== null;
      inicio = Date.now() - 65000;
      tic();
      const texto = tiempoTexto.textContent;
      detenerReloj();
      return quieto && corre && texto === '1:05' && Math.round(estado.segundos) === 65 && intervalo === null;
    })()`,
  },
  {
    paso: 9,
    que: 'cuadrada() recorta al cuadrado y achica con Canvas, y tu foto se vuelve un cromo',
    codigo: `(async () => {
      const lienzo = (ancho, alto) => {
        const c = document.createElement('canvas');
        c.width = ancho; c.height = alto;
        const ctx = c.getContext('2d');
        ctx.fillStyle = '#c8102e'; ctx.fillRect(0, 0, ancho / 2, alto);
        ctx.fillStyle = '#1d4ed8'; ctx.fillRect(ancho / 2, 0, ancho / 2, alto);
        return new Promise((listo) => c.toBlob(listo, 'image/png'));
      };
      const medidas = async (url) => { const i = new Image(); i.src = url; await i.decode(); return i.width + 'x' + i.height; };
      const grande = await cuadrada(await lienzo(2000, 1000));
      const chica = await cuadrada(await lienzo(600, 900));
      const archivoFoto = new File([await lienzo(1200, 800)], 'mi-perro.png', { type: 'image/png' });
      await abrirSobre(archivoFoto);
      ${respirar(60)};
      await abrirSobre(new File(['hola'], 'nota.txt', { type: 'text/plain' }));
      return grande.startsWith('data:image/jpeg') && await medidas(grande) === '800x800' && await medidas(chica) === '600x600'
        && estado.cromo === 'tu-foto' && tuFoto?.startsWith('data:image/jpeg') && localStorage.getItem(CLAVE_FOTO) === tuFoto
        && titulo.textContent === 'Tu foto' && fotoDe('tu-foto') === tuFoto && piezas.size === 15
        && !aviso.hidden && /no es una imagen/.test(aviso.textContent);
    })()`,
  },
  {
    paso: 10,
    que: 'el mazo se arma con <template>, se cambia de cromo y de tamaño, y la partida se guarda y se revisa',
    codigo: `(async () => {
      const antes = estado.cromo;
      const cartas = mazo.querySelectorAll('[data-cromo]');
      const elegida = mazo.querySelector('[aria-pressed="true"]')?.dataset.cromo;
      mazo.querySelector('[data-cromo="madrid"]').click();
      ${respirar()};
      const cambio = estado.cromo === 'madrid' && titulo.textContent === 'Plaza Mayor' && mazo.querySelector('[aria-pressed="true"]').dataset.cromo === 'madrid';
      const tres = tamaños.querySelector('[value="3"]');
      tres.checked = true;
      tres.dispatchEvent(new Event('change', { bubbles: true }));
      const enTres = estado.n === 3 && piezas.size === 8;
      const guardada = JSON.parse(localStorage.getItem(CLAVE_PARTIDA));
      const malas = [
        null,
        { n: 4, cromo: 'madrid', tablero: [[1, 2], [3, 0]] },
        { n: 3, cromo: 'madrid', tablero: [[1, 2, 3], [4, 5, 6], [7, 8, 8]] },
        { n: 3, cromo: 'luna', tablero: armado(3) },
        { n: 6, cromo: 'madrid', tablero: armado(6) },
      ];
      localStorage.setItem(CLAVE_PARTIDA, JSON.stringify({ ...guardada, tablero: ${JSON.stringify([[1, 2, 3], [4, 5, 6], [7, 0, 8]])}, movimientos: 9 }));
      estado.movimientos = 0;
      const cargo = cargarPartida();
      localStorage.setItem(CLAVE_PARTIDA, '{roto');
      return cartas.length === (tuFoto ? 9 : 8) && elegida === antes && cambio && enTres
        && guardada.cromo === 'madrid' && guardada.n === 3 && esPartida(guardada) && malas.every((p) => !esPartida(p))
        && cargo && estado.movimientos === 9 && estado.tablero[2][1] === 0 && !cargarPartida();
    })()`,
  },
  {
    paso: 11,
    que: 'al completar el cromo se guarda el récord, se llena el dorso y el cromo se da vuelta',
    codigo: `(async () => {
      ${poner(CASI)}
      estado.segundos = 0;
      const clave = claveRecord(estado.cromo, 4);
      jugar(3, 3);
      await new Promise((listo) => setTimeout(listo, 700));
      const records = JSON.parse(localStorage.getItem(CLAVE_RECORDS));
      const ok = estado.armado && cromo.classList.contains('volteado') && reverso.inert === false && cara.inert === true
        && records[clave]?.movimientos === 1 && !selloRecord.hidden && completoMovimientos.textContent === '1'
        && partidas.children.length === 1 && partidas.firstElementChild.classList.contains('esta') && sinPartidas.hidden
        && !jugar(3, 2);
      otraVezBoton.click();
      ${respirar()};
      espiar(true);
      const viendo = marco.classList.contains('viendo') && verBoton.ariaPressed === 'true';
      espiar(false);
      return ok && !estado.armado && !cromo.classList.contains('volteado') && viendo && !marco.classList.contains('viendo')
        && esMejor({ segundos: 50, movimientos: 90 }, { segundos: 60, movimientos: 20 })
        && esMejor({ segundos: 60, movimientos: 19 }, { segundos: 60, movimientos: 20 })
        && !esMejor({ segundos: 61, movimientos: 5 }, { segundos: 60, movimientos: 20 })
        && esMejor({ segundos: 99, movimientos: 99 }, undefined)
        && recordDelCromo(records, estado.cromo) === 'Récord 4×4' && recordDelCromo(records, 'huacachina') === 'Sin armar';
    })()`,
  },
];
