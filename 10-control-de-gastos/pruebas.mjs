// Pruebas del Control de gastos (Gastos del viaje), una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright:
// abre la página con el app.js tal como queda después de cada paso y evalúa cada prueba en ella.
// Una prueba es código que corre en la página y devuelve true si el paso funciona
// (o una promesa que termina en true). Corren en orden, en la misma página.
// Cada paso abre la página en un navegador limpio: localStorage empieza vacío.

/** Deja correr las microtareas (los efectos) y un poco más */
const respirar = 'await new Promise((listo) => setTimeout(listo, 30))';

/** Espera hasta que la condición se cumpla (o pase el tiempo) */
const esperarHasta = (condicion, ms = 3000) => `await (async () => {
  const fin = Date.now() + ${ms};
  while (!(${condicion}) && Date.now() < fin) await new Promise((listo) => setTimeout(listo, 30));
})()`;

export const pruebas = [
  {
    paso: 1,
    que: 'los datos del viaje, los topes que suman el presupuesto y los montos con Intl',
    codigo: `EJEMPLOS.length === 16 && MONEDAS.includes('MXN') && TRAMOS.length === 3
      && Object.values(CATEGORIAS).reduce((suma, c) => suma + c.tope, 0) === PRESUPUESTO
      && /^S\\/\\s1,920\\.66$/.test(dinero(1920.66)) && /^€\\s312\\.00$/.test(dinero(312, 'EUR'))
      && diaYMes('2026-03-10') === '10 mar'
      && fotoDe({ foto: null, categoria: 'paseos' }) === 'fotos/categoria-paseos.jpg' && fotoDe({ foto: 'fotos/taxi.jpg', categoria: 'transporte' }) === 'fotos/taxi.jpg'
      && crear('b', { textContent: 'Lima', dataset: { cat: 'comida' } }).outerHTML === '<b data-cat="comida">Lima</b>'`,
  },
  {
    paso: 2,
    que: 'reactivo() envuelve con un Proxy que deja leer y escribir, y da siempre el mismo Proxy',
    codigo: `(() => {
      const original = { a: 1, b: { c: 2 } };
      const p = reactivo(original);
      p.b.c = 3;
      p.d = [p.b];
      const congelado = Object.freeze({ x: 1 });
      return original.b.c === 3 && p.b === p.b && reactivo(original) === p && crudo(p) === original
        && original.d[0] === original.b && reactivo(congelado) === congelado && 'd' in original;
    })()`,
  },
  {
    paso: 3,
    que: 'un efecto vuelve a correr una sola vez, en una microtarea, aunque cambien varias cosas',
    codigo: `(async () => {
      const p = reactivo({ n: 1, m: 1 });
      const lista = reactivo([]);
      let veces = 0;
      let visto = 0;
      let largo = -1;
      efecto(() => { veces++; visto = p.n + p.m; });
      efecto(() => { largo = lista.length; });
      p.n = 2; p.n = 3; p.m = 5;
      lista.push('x');
      const enseguida = veces;
      ${respirar};
      return enseguida === 1 && veces === 2 && visto === 8 && largo === 1;
    })()`,
  },
  {
    paso: 4,
    que: 'el estado tiene los 16 gastos, enSoles es un getter que no se guarda, y se guardan en localStorage',
    codigo: `(() => {
      const gasto = estado.gastos[0];
      const descriptor = Object.getOwnPropertyDescriptor(crudo(gasto), 'enSoles');
      const guardados = JSON.parse(localStorage.getItem(CLAVE));
      return estado.gastos.length === 16 && typeof gasto.enSoles === 'number' && gasto.enSoles > 0
        && descriptor && typeof descriptor.get === 'function' && descriptor.enumerable === false
        && !Object.keys(gasto).includes('enSoles') && !JSON.stringify(gasto).includes('enSoles')
        && Array.isArray(guardados) && guardados.length === 16;
    })()`,
  },
  {
    paso: 5,
    que: 'las tasas se pintan, y hace() escribe cuánto pasó con Intl.RelativeTimeFormat',
    codigo: `typeof cargarTasas === 'function' && /1 EUR/.test(tasasBillete.textContent) && /1 MXN/.test(tasasBillete.textContent)
      && estado.tasas.PEN === 1 && estado.tasas.EUR > 1 && hace(Date.now() - 2 * 3600 * 1000) === 'hace 2 horas'`,
  },
  {
    paso: 6,
    que: 'totales() suma por categoría con Object.groupBy, y el resumen se pinta',
    codigo: `(() => {
      const { total, categorias } = totales();
      const suma = estado.gastos.reduce((t, g) => t + g.enSoles, 0);
      const comida = categorias.find((c) => c.clave === 'comida');
      return categorias.length === 5 && Math.abs(total - suma) < 1e-9 && comida.gastos.length === 9
        && leyenda.children.length === 5 && totalNumero.querySelector('small')?.textContent === 'S/'
        && /\\d/.test(porcentajeTexto.textContent) && serie.textContent.length === 7;
    })()`,
  },
  {
    paso: 7,
    que: 'el anillo dibuja cuatro ondas por tramo, y onda() arma el camino',
    codigo: `(() => {
      const ondas = anillo.querySelectorAll('path.onda');
      return ondas.length >= 8 && ondas.length % 4 === 0 && anillo.querySelectorAll('.marcas line').length === 72
        && onda(0, 10, 0).startsWith('M ') && onda(0, 10, 0).split(' L ').length === 11;
    })()`,
  },
  {
    paso: 8,
    que: 'los sellos se ordenan con toSorted, sin cambiar el orden del estado',
    codigo: `(async () => {
      const total = sellos.querySelectorAll('.sello').length;
      const primeroReciente = sellos.querySelector('[data-meta]').textContent;
      estado.orden = 'mayor';
      ${respirar};
      const mayor = Math.max(...estado.gastos.map((g) => g.enSoles));
      const primeroMayor = sellos.querySelector('[data-soles]').textContent;
      estado.orden = 'reciente';
      ${respirar};
      return total === 16 && /11 mar/.test(primeroReciente) && primeroMayor === dinero(mayor)
        && estado.gastos[0].concepto === 'Ceviche en Barranco' && codigo({ concepto: 'Hotel en Gran Vía', fecha: '2026-03-10' }) === 'HG0310';
    })()`,
  },
  {
    paso: 9,
    que: 'los filtros se currifican y se componen: EUR + Comida deja 4 sellos',
    codigo: `(async () => {
      const enEuros = porMonedas(['EUR']);
      const soloComidaEnEuros = todos(enEuros, porCategorias(['comida']));
      estado.filtros.monedas = ['EUR'];
      estado.filtros.categorias = ['comida'];
      ${respirar};
      const cuantos = sellos.querySelectorAll('.sello').length;
      const dice = resultado.textContent;
      estado.filtros = { texto: '', tramo: 'todo', categorias: [], monedas: [] };
      ${respirar};
      return typeof enEuros === 'function' && enEuros({ moneda: 'EUR' }) && !enEuros({ moneda: 'PEN' })
        && soloComidaEnEuros({ moneda: 'EUR', categoria: 'comida' }) && !soloComidaEnEuros({ moneda: 'EUR', categoria: 'cultura' })
        && porTexto('teotihuacan')({ concepto: 'Entrada a Teotihuacán' })
        && cuantos === 4 && /^4 gastos/.test(dice) && sellos.querySelectorAll('.sello').length === 16
        && alternar(['a'], 'a').length === 0 && alternar(['a'], 'b').length === 2;
    })()`,
  },
  {
    paso: 10,
    que: 'recordar() guarda una copia congelada y deshacer() vuelve atrás',
    codigo: `(async () => {
      const antes = estado.gastos[0].monto;
      recordar();
      const copia = estado.historial[0];
      estado.gastos[0].monto = 1;
      ${respirar};
      const cuenta = deshacerCuenta.textContent;
      deshacer();
      ${respirar};
      return Object.isFrozen(copia) && Object.isFrozen(copia[0]) && cuenta === '1'
        && estado.gastos[0].monto === antes && estado.historial.length === 0 && deshacerBoton.disabled;
    })()`,
  },
  {
    paso: 11,
    que: 'el formulario agrega un gasto con la foto de su categoría, achica las fotos propias y se puede deshacer',
    codigo: `(async () => {
      const lienzo = document.createElement('canvas');
      lienzo.width = 1200;
      lienzo.height = 600;
      const grande = await new Promise((listo) => lienzo.toBlob(listo, 'image/png'));
      const achicada = await fotoAchicada(grande);
      const imagen = new Image();
      imagen.src = achicada;
      await imagen.decode();
      abrirFormulario();
      const abierto = dialogo.open && /^\\d{2}\\/\\d{2}\\/\\d{4}$/.test(campos.fecha.value);
      campos.concepto.value = 'Paella';
      campos.fecha.value = '12/03/2026';
      campos.moneda.value = 'EUR';
      campos.monto.value = '18.5';
      campos.categoria.value = 'comida';
      formulario.requestSubmit(formulario.querySelector('[value="guardar"]'));
      ${esperarHasta('estado.gastos.length === 17')};
      ${respirar};
      const nuevo = estado.gastos.find((g) => g.concepto === 'Paella');
      const sellosDespues = sellos.querySelectorAll('.sello').length;
      const conFotoDeComida = sellos.querySelectorAll('img[src$="categoria-comida.jpg"]').length;
      deshacer();
      ${respirar};
      return abierto && !dialogo.open && nuevo?.fecha === '2026-03-12' && nuevo?.monto === 18.5
        && sellosDespues === 17 && estado.gastos.length === 16 && deDiaMesAño('31/02/2026') === null
        && nuevo?.foto === null && conFotoDeComida === 1
        && achicada.startsWith('data:image/jpeg') && imagen.width === 480 && imagen.height === 240;
    })()`,
  },
  {
    paso: 12,
    que: 'la vista Metro dibuja una línea por categoría y los filtros se mudan a su panel',
    codigo: `(async () => {
      estado.vista = 'metro';
      ${respirar};
      const ok = !vistaMetro.hidden && vistaBillete.hidden && plano.querySelectorAll('.plano-linea').length === 5
        && plano.querySelectorAll('.plano-estacion').length === 16 && tabla.children.length === 16
        && lugarFiltros.contains(filtros) && !aviso.hidden && /Línea 1/.test(aviso.textContent)
        && metroTotal.textContent.startsWith(dinero(totales().total));
      estado.vista = 'billete';
      ${respirar};
      return ok && vistaBillete.contains(filtros);
    })()`,
  },
  {
    paso: 13,
    que: 'aCSV y leerCSV van y vuelven, con comas y comillas adentro',
    codigo: `(() => {
      const filas = leerCSV('a,"b,c",d\\r\\n"x ""y""",2\\n');
      const csv = aCSV([{ fecha: '2026-03-12', concepto: 'Paella, con "amigos"', categoria: 'comida', moneda: 'EUR', monto: 18.5 }]);
      const { gastos, errores } = gastosDeCSV('Concepto,Fecha,Monto,Moneda,Categoría\\n"Paella, con ""amigos""",12/03/2026,18.5,eur,Comida\\nMalo,31/02/2026,5,EUR,comida\\n');
      return JSON.stringify(filas) === JSON.stringify([['a', 'b,c', 'd'], ['x "y"', '2']])
        && csv === 'fecha,concepto,categoria,moneda,monto\\r\\n2026-03-12,"Paella, con ""amigos""",comida,EUR,18.5\\r\\n'
        && gastos.length === 1 && errores === 1 && gastos[0].concepto === 'Paella, con "amigos"'
        && gastos[0].fecha === '2026-03-12' && gastos[0].moneda === 'EUR' && gastos[0].categoria === 'comida';
    })()`,
  },
];
