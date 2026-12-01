// Pruebas de Dividir la cuenta (La boleta), una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright:
// abre la página con el app.js tal como queda después de cada paso y evalúa cada prueba en ella.
// Una prueba es código que corre en la página y devuelve true si el paso funciona
// (o una promesa que termina en true). Corren en orden, en la misma página.
// Cada paso abre la página en un navegador limpio: localStorage empieza vacío.

/** Deja correr lo pendiente y un poco más */
const respirar = (ms = 40) => `await new Promise((listo) => setTimeout(listo, ${ms}))`;

/** Vuelve a la cuenta de ejemplo */
const deNuevo = 'cuenta = expandir(EJEMPLO); pintar();';

const SALDOS = [47960, 10560, -20440, -23040, -15040];

export const pruebas = [
  {
    paso: 1,
    que: 'los formatos de Intl: soles, la boleta, listas y plurales',
    codigo: `EJEMPLO.gastos.length === 7 && EJEMPLO.personas.length === 5 && Object.keys(CATEGORIAS).length === 5
      && /^S\\/\\s1,502\\.00$/.test(dinero(150200)) && montoBoleta(4480) === '44.80' && montoBoleta(150200) === '1,502.00'
      && conSigno(-20440) === '−204.40' && conSigno(47960) === '+479.60' && conSigno(0) === '0.00'
      && formatoLista.format(['Ana', 'Beto', 'Carla']) === 'Ana, Beto y Carla'
      && cuantos(1, 'gasto', 'gastos') === '1 gasto' && cuantos(7, 'gasto', 'gastos') === '7 gastos'
      && crear('b', { textContent: 'Ana', dataset: { i: 0 } }).outerHTML === '<b data-i="0">Ana</b>'`,
  },
  {
    paso: 2,
    que: 'aCentimos() lee montos sin decimales flotantes, y repartir() no pierde céntimos',
    codigo: `0.1 + 0.2 !== 0.3
      && aCentimos('18.6') === 1860 && aCentimos('18,60') === 1860 && aCentimos('18') === 1800 && aCentimos(' 7.5 ') === 750
      && aCentimos('0') === null && aCentimos('abc') === null && aCentimos('1.234') === null && aCentimos('-5') === null && aCentimos('') === null
      && JSON.stringify(repartir(1000, 3)) === '[334,333,333]' && repartir(150200, 5).every((p) => p === 30040)
      && repartir(7, 4).reduce((a, b) => a + b) === 7`,
  },
  {
    paso: 3,
    que: 'calcular() saca lo pagado, lo que le toca a cada uno y los saldos con reduce',
    codigo: `(() => {
      const prueba = { personas: ['A', 'B', 'C'], gastos: [
        { centimos: 1000, pago: 0, entre: [0, 1, 2] },
        { centimos: 300, pago: 1, entre: [1, 2] },
      ] };
      const { total, pagado, toca, saldos } = calcular(prueba);
      return total === 1300 && JSON.stringify(pagado) === '[1000,300,0]' && JSON.stringify(toca) === '[334,483,483]'
        && JSON.stringify(saldos) === '[666,-183,-483]' && saldos.reduce((a, b) => a + b) === 0;
    })()`,
  },
  {
    paso: 4,
    que: 'expandir() arma la cuenta, y la boleta muestra gastos, total, la parte de cada uno y los saldos',
    codigo: `(async () => {
      const { saldos } = calcular(cuenta);
      const gasto = cuenta.gastos[0];
      const pintada = lineas.children.length === 7 && totalTexto.textContent === '1,502.00' && /300\\.40/.test(porPersona.textContent)
        && meta.textContent === '5 personas · 7 gastos' && saldosLista.children.length === 5
        && saldosLista.children[0].className === 'positivo' && saldosLista.children[2].className === 'negativo'
        && /pagó Ana, entre todos/.test(lineas.children[0].textContent);
      nombre.value = 'Paseo a Paracas';
      nombre.dispatchEvent(new Event('input'));
      ${respirar()};
      const renombrada = cuenta.nombre === 'Paseo a Paracas';
      ${deNuevo}
      return pintada && renombrada && JSON.stringify(saldos) === '${JSON.stringify(SALDOS)}'
        && typeof gasto.id === 'string' && gasto.entre.length === 5 && gasto.foto === null && entreQuienes({ entre: [0, 2] }) === 'entre Ana y Carla';
    })()`,
  },
  {
    paso: 5,
    que: 'las fotos de los gastos, la más reciente primero, y borrar un gasto',
    codigo: `(async () => {
      const primera = fotos.querySelector('img').getAttribute('src');
      const hostal = fotos.lastElementChild.querySelector('img').getAttribute('src');
      const taxi = [...fotos.children].find((f) => /Taxi/.test(f.textContent));
      taxi.querySelector('[data-accion="borrar"]').click();
      ${respirar()};
      const borrado = cuenta.gastos.length === 6 && fotos.children.length === 6 && lineas.children.length === 6 && !/Taxi/.test(lineas.textContent);
      ${deNuevo}
      return fotos.children.length === 7 && primera === 'fotos/lomo-saltado.jpg' && hostal === 'fotos/categoria-alojamiento.jpg' && borrado
        && fotoDe({ foto: null, categoria: 'paseos' }) === 'fotos/categoria-paseos.jpg';
    })()`,
  },
  {
    paso: 6,
    que: 'agregar y quitar personas, sin repetir nombres y corriendo los índices de los gastos',
    codigo: `(() => {
      const ok = agregarPersona('Fer') === '';
      const entra = cuenta.personas.length === 6 && cuenta.gastos.every((g) => g.entre.length === 6) && personasLista.children.length === 6;
      const repetida = agregarPersona('ána') !== '' && agregarPersona('   ') !== '' && cuenta.personas.length === 6;
      quitarPersona(5);
      const sale = cuenta.personas.length === 5 && cuenta.gastos.every((g) => g.entre.length === 5);
      quitarPersona(0); // Ana pagó: no se puede
      const ana = cuenta.personas[0] === 'Ana' && personasLista.querySelector('button').disabled;
      cuenta = expandir({ nombre: 'x', personas: ['A', 'B', 'C'], gastos: [['g', 300, 2, 'comida', null, [1, 2]]] });
      quitarPersona(0);
      const corrido = cuenta.personas.join() === 'B,C' && cuenta.gastos[0].pago === 1 && cuenta.gastos[0].entre.join() === '0,1';
      ${deNuevo}
      return ok && entra && repetida && sale && ana && corrido;
    })()`,
  },
  {
    paso: 7,
    que: 'el formulario agrega un gasto, avisa los errores y edita uno existente',
    codigo: `(async () => {
      const opciones = pagoSelect.options.length === 5 && chipsEntre.querySelectorAll(':checked').length === 5
        && categoriasCampo.querySelectorAll('input').length === 5 && pagoSelect.value === '0';
      campos.concepto.value = 'Helados';
      campos.monto.value = 'veinte';
      formGasto.requestSubmit();
      const error = !errorGasto.hidden && /monto/.test(errorGasto.textContent) && cuenta.gastos.length === 7;
      campos.monto.value = '25';
      pagoSelect.value = '2';
      chipsEntre.querySelector('[value="4"]').checked = false;
      formGasto.requestSubmit();
      ${respirar()};
      const nuevo = cuenta.gastos.at(-1);
      const agregado = cuenta.gastos.length === 8 && nuevo.concepto === 'Helados' && nuevo.centimos === 2500 && nuevo.pago === 2
        && nuevo.entre.join() === '0,1,2,3' && nuevo.foto === null && errorGasto.hidden && campos.concepto.value === ''
        && lineas.lastElementChild.classList.contains('nueva');
      editarGasto(cuenta.gastos[1]);
      const cargado = campos.monto.value === '300.00' && /Editar/.test(tituloForm.textContent) && !cancelarBoton.hidden;
      campos.monto.value = '320';
      campos.categoria.value = 'entradas';
      formGasto.requestSubmit();
      ${respirar()};
      const editado = cuenta.gastos[1].centimos === 32000 && cuenta.gastos[1].foto === null && cuenta.gastos.length === 8 && editando === null && cancelarBoton.hidden;
      ${deNuevo}
      return opciones && error && agregado && cargado && editado;
    })()`,
  },
  {
    paso: 8,
    que: 'la menor cantidad de transferencias, y los cupones se marcan como pagados',
    codigo: `(async () => {
      ${deNuevo}
      const lista = transferencias(${JSON.stringify(SALDOS)});
      const esperada = '[{"de":3,"a":0,"centimos":23040},{"de":2,"a":0,"centimos":20440},{"de":4,"a":0,"centimos":4480},{"de":4,"a":1,"centimos":10560}]';
      let siempre = true;
      for (let k = 0; k < 300; k++) {
        const n = 2 + (k % 9);
        const saldos = Array.from({ length: n - 1 }, () => Math.round(Math.random() * 20000) - 10000);
        saldos.push(-saldos.reduce((a, b) => a + b, 0));
        const t = transferencias(saldos);
        const quedan = [...saldos];
        for (const { de, a, centimos } of t) { quedan[de] += centimos; quedan[a] -= centimos; }
        siempre &&= t.length <= n - 1 && quedan.every((s) => s === 0) && t.every((x) => x.centimos > 0);
      }
      const antes = cupones.children.length === 4 && /4 transferencias en vez de 10/.test(resumen.textContent);
      cupones.querySelector('.cupon').click();
      ${respirar()};
      const marcada = cuenta.pagadas.length === 1 && cupones.querySelector('.cupon').ariaPressed === 'true';
      cupones.querySelector('.cupon').click();
      ${respirar()};
      return JSON.stringify(lista) === esperada && siempre && antes && marcada && cuenta.pagadas.length === 0
        && sinSimplificar() === 10 && transferencias([0, 0, 0]).length === 0;
    })()`,
  },
  {
    paso: 9,
    que: 'compactar() da la forma corta, se guarda en localStorage y lo que se lee se revisa entero',
    codigo: `(() => {
      ${deNuevo}
      const corta = compactar(cuenta);
      guardar();
      const leida = leerGuardada();
      const base = { nombre: 'x', personas: ['A', 'B'], gastos: [['g', 100, 0, 'comida', null]] };
      const malas = [
        null, 'hola', { ...base, nombre: '' },
        { ...base, personas: ['A', 'A'] },
        { ...base, gastos: [['g', 100, 5, 'comida', null]] },
        { ...base, gastos: [['g', 1.5, 0, 'comida', null]] },
        { ...base, gastos: [['g', 100, 0, 'joyas', null]] },
        { ...base, gastos: [['g', 100, 0, 'comida', 'https://ejemplo.com/x']] },
        { ...base, gastos: [['g', 100, 0, 'comida', null, []]] },
        { ...base, gastos: [['g', 100, 0, 'comida', null, [0, 0]]] },
      ];
      localStorage.setItem(CLAVE, '{roto');
      const rota = leerGuardada() === null;
      guardar();
      return JSON.stringify(corta) === JSON.stringify({ ...EJEMPLO, pagadas: [] })
        && leida?.gastos.length === 7 && leida.personas.length === 5 && esCuentaValida(base)
        && esCuentaValida({ ...base, gastos: [['g', 100, 0, 'comida', 'torta', [1]]] })
        && malas.every((c) => !esCuentaValida(c)) && rota;
    })()`,
  },
  {
    paso: 10,
    que: 'la cuenta se comprime con CompressionStream y viaja en base64url en el enlace',
    codigo: `(async () => {
      const bytes = new Uint8Array([0, 255, 62, 63, 250]);
      const ida = aBase64url(bytes);
      const vuelta = deBase64url(ida);
      const json = JSON.stringify(compactar(cuenta));
      const codigo = await comprimir(json);
      const texto = await descomprimir(codigo);
      await actualizarEnlace();
      return /^[\\w-]+$/.test(ida) && !ida.includes('=') && vuelta.join() === bytes.join()
        && texto === json && /^[\\w-]+$/.test(codigo) && codigo.length < json.length
        && enlace.value.endsWith('#c=' + codigo) && /letras/.test(enlaceInfo.textContent);
    })()`,
  },
  {
    paso: 11,
    que: 'abrir un enlace reemplaza la cuenta (si es válido), y se puede empezar otra',
    codigo: `(async () => {
      const otra = { nombre: 'Cena de los viernes', personas: ['Xime', 'Yuri'], gastos: [['Pizza', 4000, 0, 'comida', null]] };
      history.replaceState(null, '', '#c=' + await comprimir(JSON.stringify(otra)));
      const abrio = await abrirEnlace();
      const ok = abrio && cuenta.nombre === 'Cena de los viernes' && location.hash === '' && cupones.children.length === 1
        && JSON.parse(localStorage.getItem(CLAVE)).nombre === 'Cena de los viernes';
      history.replaceState(null, '', '#c=esto-no-es-una-cuenta');
      const rota = !(await abrirEnlace()) && cuenta.nombre === 'Cena de los viernes' && !aviso.hidden;
      const sinEnlace = !(await abrirEnlace());
      const confirmar = window.confirm;
      window.confirm = () => true;
      nuevaCuenta();
      window.confirm = confirmar;
      const vacia = cuenta.personas.length === 0 && cuenta.gastos.length === 0 && /Nadie/.test(resumen.textContent);
      ${deNuevo}
      return ok && rota && sinEnlace && vacia;
    })()`,
  },
];
