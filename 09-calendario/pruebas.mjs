// Pruebas del Calendario con eventos (Cartelera), una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright:
// abre la página con el app.js tal como queda después de cada paso y evalúa cada prueba en ella.
// Una prueba es código que corre en la página y devuelve true si el paso funciona
// (o una promesa que termina en true). Corren en orden, en la misma página.
// Cada paso abre la página en un navegador limpio: IndexedDB empieza vacía y se siembra de nuevo.

const espera = (ms) => `await new Promise((listo) => setTimeout(listo, ${ms}))`;

/** Espera hasta que la condición se cumpla (o pase el tiempo) */
const esperarHasta = (condicion, ms = 3000) => `await (async () => {
  const fin = Date.now() + ${ms};
  while (!(${condicion}) && Date.now() < fin) await new Promise((listo) => setTimeout(listo, 50));
})()`;

export const pruebas = [
  {
    paso: 1,
    que: 'el estado empieza en la vista semana, y crear() arma elementos con su dataset',
    codigo: `estado.vista === 'semana' && estado.ocultas instanceof Set
      && CATEGORIAS.paseos === 'Paseos' && mini.id === 'mini' && dialogo.tagName === 'DIALOG'
      && crear('b', { textContent: 'Cusco', dataset: { cat: 'paseos' } }).outerHTML === '<b data-cat="paseos">Cusco</b>'
      && plural(1, 'evento') === '1 evento' && plural(3, 'evento') === '3 eventos' && mayuscula('lunes') === 'Lunes'`,
  },
  {
    paso: 2,
    que: 'las fechas se suman, se comparan y se cuentan bien (fin de año, meses cortos, bisiestos)',
    codigo: `sumarDias('2026-12-31', 1) === '2027-01-01' && sumarDias('2026-03-01', -1) === '2026-02-28'
      && sumarMeses('2026-01-31', 1) === '2026-02-28' && sumarMeses('2026-12-15', 1) === '2027-01-15'
      && diaDeSemana('2026-12-01') === 2 && diaDeSemana('2026-12-27') === 7
      && diasDelMes('2028-02-10') === 29 && diasDelMes('2026-02-10') === 28
      && diasEntre('2026-12-27', '2026-12-30') === 3 && semanaDelAño('2026-12-31') === 53 && semanaDelAño('2027-01-04') === 1
      && /^\\d{4}-\\d{2}-\\d{2}$/.test(hoyISO())`,
  },
  {
    paso: 3,
    que: 'Intl escribe las fechas en español y la semana empieza el día elegido',
    codigo: `(() => {
      const largo = formatear('2026-12-24', 'largo');
      const rango = rangoDeFechas('2026-12-21', '2026-12-27');
      const guardado = estado.inicioSemana;
      estado.inicioSemana = '1';
      const lunes = inicioDeSemana('2026-12-24');
      estado.inicioSemana = '7';
      const domingo = inicioDeSemana('2026-12-24');
      estado.inicioSemana = guardado;
      return /jueves/.test(largo) && /24/.test(largo) && /diciembre/.test(largo)
        && (rango.match(/diciembre/g) ?? []).length === 1 && diaCorto('2026-12-24') === 'jue 24'
        && lunes === '2026-12-21' && domingo === '2026-12-20' && [1, 7].includes(primerDiaDelIdioma());
    })()`,
  },
  {
    paso: 4,
    que: 'IndexedDB se siembra con los ejemplos, y guarda y borra un evento',
    codigo: `(async () => {
      base = await abrirBase();
      const antes = await leerEventos();
      const prueba = { id: 'prueba', titulo: 'Prueba', inicio: '2026-12-01', fin: '2026-12-01', hora: null, categoria: 'personal', foto: new Blob(['x']) };
      await guardarEvento(prueba);
      const conPrueba = await leerEventos();
      const guardado = conPrueba.find((e) => e.id === 'prueba');
      await borrarEvento('prueba');
      const despues = await leerEventos();
      return antes.length === ejemplos().length && antes.some((e) => e.titulo === 'Viaje a Cusco' && e.fin > e.inicio)
        && antes.some((e) => e.categoria === 'feriados' && e.inicio.endsWith('-12-25'))
        && conPrueba.length === antes.length + 1 && guardado.foto instanceof Blob
        && despues.length === antes.length && urlDeFoto({ foto: 'fotos/cusco.jpg' }) === 'fotos/cusco.jpg';
    })()`,
  },
  {
    paso: 5,
    que: 'ocurrencias() reparte un viaje en sus días y pone primero el evento con foto; el arranque carga los eventos',
    codigo: `(() => {
      const guardados = estado.eventos;
      estado.eventos = [
        { id: 'a', titulo: 'Cena', inicio: '2026-12-28', fin: '2026-12-28', hora: '20:00', categoria: 'personal', foto: null },
        { id: 'b', titulo: 'Viaje', inicio: '2026-12-27', fin: '2026-12-30', hora: null, categoria: 'paseos', foto: 'fotos/cusco.jpg' },
      ];
      const porDia = ocurrencias('2026-12-28', '2026-12-31');
      estado.eventos = guardados;
      return Object.keys(porDia).join() === '2026-12-28,2026-12-29,2026-12-30'
        && porDia['2026-12-28'][0].evento.id === 'b' && porDia['2026-12-28'][1].evento.id === 'a'
        && porDia['2026-12-29'][0].numero === 3 && porDia['2026-12-29'][0].total === 4
        && cuando(porDia['2026-12-28'][1]) === '20:00'
        && estado.hoy === hoyISO() && estado.eventos.length > 20;
    })()`,
  },
  {
    paso: 6,
    que: 'la grilla del mes tiene un solo día con tabindex 0, y las flechas lo mueven',
    codigo: `(async () => {
      ${esperarHasta("mini.querySelector('[role=\"gridcell\"]')")};
      const celdas = mini.querySelectorAll('[role="gridcell"]');
      const enfocable = mini.querySelectorAll('[tabindex="0"]');
      const inicio = estado.elegido;
      enfocable[0]?.focus();
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
      const bajo = estado.elegido === sumarDias(inicio, 7) && document.activeElement.dataset.dia === estado.elegido;
      document.activeElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true }));
      const izquierda = estado.elegido === sumarDias(inicio, 6);
      elegir(inicio);
      return celdas.length >= 28 && celdas.length % 7 === 0 && enfocable.length === 1
        && enfocable[0].dataset.dia === inicio && bajo && izquierda
        && mini.querySelectorAll('[role="columnheader"]').length === 7;
    })()`,
  },
  {
    paso: 7,
    que: 'el cartel muestra los siete días de la semana elegida, con sus cabezas de cartel',
    codigo: `(() => {
      const columnas = [...semana.querySelectorAll('.dia')];
      return columnas.length === 7 && columnas[0].dataset.dia === inicioDeSemana(estado.elegido)
        && columnas.some((c) => c.classList.contains('es-hoy'))
        && semana.querySelectorAll('.cabeza-evento').length > 0
        && rango.textContent.trim() !== '' && /Semana \\d+/.test(rangoDetalle.textContent)
        && viene.children.length > 0;
    })()`,
  },
  {
    paso: 8,
    que: 'el formulario muestra las fechas como día/mes/año, rechaza una fecha imposible y guarda el evento',
    codigo: `(async () => {
      abrirFormulario(null, '2026-12-24');
      const abierto = dialogo.open && campos.inicio.value === '24/12/2026' && botonEliminar.hidden;
      campos.titulo.value = 'Ver el eclipse';
      campos.fin.value = '31/02/2026';
      actualizarCampos();
      const rechaza = !formulario.checkValidity();
      campos.fin.value = '26/12/2026';
      actualizarCampos();
      formulario.requestSubmit(formulario.querySelector('[value="guardar"]'));
      ${esperarHasta("estado.eventos.some((e) => e.titulo === 'Ver el eclipse')")};
      const nuevo = estado.eventos.find((e) => e.titulo === 'Ver el eclipse');
      const guardado = (await leerEventos()).some((e) => e.titulo === 'Ver el eclipse');
      if (nuevo) await eliminar(nuevo);
      return abierto && rechaza && !dialogo.open && nuevo?.inicio === '2026-12-24' && nuevo?.fin === '2026-12-26'
        && nuevo?.hora === null && guardado && deDiaMesAño('31/02/2026') === null && aDiaMesAño('2026-01-05') === '05/01/2026';
    })()`,
  },
  {
    paso: 9,
    que: 'arrastrar la cabeza de cartel a otra columna mueve el evento esos días',
    codigo: `(async () => {
      const cabeza = semana.querySelector('.cabeza-evento');
      const id = cabeza.dataset.evento;
      const origen = cabeza.closest('[data-dia]').dataset.dia;
      const antes = buscarEvento(id).inicio;
      const destino = [...semana.querySelectorAll('.dia')].find((c) => c.dataset.dia !== origen);
      const datos = new DataTransfer();
      cabeza.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: datos }));
      destino.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: datos }));
      const iluminado = destino.classList.contains('destino');
      destino.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: datos }));
      ${espera(200)};
      const movido = buscarEvento(id).inicio === sumarDias(antes, diasEntre(origen, destino.dataset.dia));
      const guardado = (await leerEventos()).find((e) => e.id === id).inicio === buscarEvento(id).inicio;
      return iluminado && movido && guardado && !document.querySelector('.destino');
    })()`,
  },
  {
    paso: 10,
    que: 'las pulseras cuentan y filtran, hoy y la luna se pintan',
    codigo: `(() => {
      const personal = pulseras.querySelector('[data-cat="personal"]');
      const cuenta = Number(personal.querySelector('[data-cuenta]').textContent);
      personal.click();
      const apagada = personal.ariaPressed === 'false' && estado.ocultas.has('personal')
        && !semana.querySelector('[data-evento][data-cat="personal"]');
      personal.click();
      const fasesDic = fasesDelMes('2026-12-01');
      return cuenta > 0 && apagada && personal.ariaPressed === 'true'
        && hoyLista.children.length > 0 && /Hoy/.test(hoyTitulo.textContent)
        && fases.children.length >= 4 && fasesDic.some((f) => f.dia === '2026-12-24' && f.fase === 'llena');
    })()`,
  },
  {
    paso: 11,
    que: 'la rueda tiene un botón por día del mes y gira hasta dejar el elegido arriba',
    codigo: `(() => {
      estado.vista = 'rueda';
      pintar();
      const dias = anillo.querySelectorAll('.r-dia');
      const elegido = anillo.querySelector('.r-dia[aria-pressed="true"]');
      const giro = parseFloat(rueda.style.getPropertyValue('--giro'));
      const paso = 360 / diasDelMes(estado.elegido);
      const arriba = Math.abs((((giro + (numeroDeDia(estado.elegido) - 1) * paso) % 360) + 360) % 360) < 0.01;
      const ok = dias.length === diasDelMes(estado.elegido) && elegido?.dataset.dia === estado.elegido
        && arriba && !vistaRueda.hidden && vistaSemana.hidden && disco.querySelector('.disco-arriba');
      estado.vista = 'semana';
      pintar();
      return Boolean(ok);
    })()`,
  },
  {
    paso: 12,
    que: 'aICS arma un .ics con días completos, horas y textos escapados',
    codigo: `(() => {
      const ics = aICS([
        { id: 'a', titulo: 'Cusco, con amigos; 4 días', inicio: '2026-12-27', fin: '2026-12-30', hora: null, categoria: 'paseos' },
        { id: 'b', titulo: 'Dentista', inicio: '2026-12-10', fin: '2026-12-10', hora: '16:30', categoria: 'personal' },
      ]);
      const lineas = ics.split('\\r\\n');
      const larga = doblar('X'.repeat(160)).split('\\r\\n');
      return lineas[0] === 'BEGIN:VCALENDAR' && ics.endsWith('END:VCALENDAR\\r\\n')
        && lineas.includes('DTSTART;VALUE=DATE:20261227') && lineas.includes('DTEND;VALUE=DATE:20261231')
        && lineas.includes('DTSTART:20261210T163000') && lineas.includes('SUMMARY:Cusco\\\\, con amigos\\\\; 4 días')
        && lineas.filter((l) => l === 'BEGIN:VEVENT').length === 2
        && larga.length === 3 && larga.every((l) => l.length <= 75) && larga[1].startsWith(' ');
    })()`,
  },
];
