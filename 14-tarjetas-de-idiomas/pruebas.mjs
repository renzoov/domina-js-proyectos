// Pruebas de las Tarjetas de idiomas con voz (Karaoke), una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright:
// abre la página con el app.js tal como queda después de cada paso y evalúa cada prueba en ella.
// Una prueba es código que corre en la página y devuelve true si el paso funciona
// (o una promesa que termina en true). Corren en orden, en la misma página.
// Cada paso abre la página en un navegador limpio: IndexedDB y localStorage empiezan vacíos.
//
// La voz no se puede probar de verdad en un navegador sin pantalla: las pruebas
// cambian speechSynthesis.speak por uno falso, que avisa enseguida que terminó,
// y escucharVoz() por una función que devuelve lo que «oyó».

const respirar = (ms = 60) => `await new Promise((listo) => setTimeout(listo, ${ms}))`;
/** speak falso: avisa que terminó a los 20 ms. Y sin pausa entre tarjetas */
const sinVoz = `speechSynthesis.speak = (dicho) => setTimeout(() => dicho.onend?.(), 20); estado.pausa = 0;`;

export const pruebas = [
  {
    paso: 1,
    que: 'el mazo de ejemplo, los artículos, el estado y crear()',
    codigo: `(() => {
      const [playa] = MAZO_DE_EJEMPLO.tarjetas;
      return MAZO_DE_EJEMPLO.tarjetas.length === 10 && playa.palabra === 'the beach' && playa.foto === 'fotos/playa.jpg'
        && MAZO_DE_EJEMPLO.idioma === 'en-US' && DIAS_POR_CAJA[1] === 1 && DIAS_POR_CAJA[5] === 14
        && sinArticulo('the beach') === 'beach' && sinArticulo("l'école") === 'école' && sinArticulo('la clé') === 'clé'
        && sinArticulo('theater') === 'theater' && cuantas(1) === '1 tarjeta' && cuantas(3) === '3 tarjetas'
        && estado.mazos instanceof Map && estado.puntos === 0 && crear('b', { textContent: 'x' }).outerHTML === '<b>x</b>';
    })()`,
  },
  {
    paso: 2,
    que: 'las fechas: sumar días (también entre años), contar días y decirlos en español',
    codigo: `(() => sumarDias('2026-12-30', 3) === '2027-01-02' && sumarDias('2028-02-28', 1) === '2028-02-29'
      && diasEntre('2026-12-01', '2026-12-15') === 14 && /^\\d{4}-\\d\\d-\\d\\d$/.test(hoyISO())
      && enDias(1) === 'mañana' && enDias(7) === 'dentro de 7 días'
      && /miércoles.*2 de diciembre/.test(nombreDelDia('2026-12-02')))()`,
  },
  {
    paso: 3,
    que: 'el Mazo es iterable, pendientes() es un generador y toJSON() guarda las tarjetas',
    codigo: `(() => {
      const mazo = new Mazo({ id: 'x', nombre: 'X', idioma: 'en-US', tarjetas: [
        { palabra: 'c', caja: 3, proxima: '2026-01-05' }, { palabra: 'a b' }, { palabra: 'd', caja: 2, proxima: '2099-01-01' },
      ] });
      const todas = [...mazo];
      const pendientes = mazo.pendientes('2026-02-01');
      return String(mazo) === '[object Mazo]' && mazo.tamano === 3 && todas.length === 3 && Array.from(mazo).length === 3
        && todas[1].caja === 1 && todas[1].proxima === null && !('tarjetas' in mazo)
        && typeof pendientes.next === 'function' && [...pendientes].map((t) => t.palabra).join() === 'a b,c'
        && JSON.stringify(mazo.porCaja()) === '[1,1,1,0,0]'
        && JSON.parse(JSON.stringify(mazo)).tarjetas.length === 3 && mazo.toJSON().tarjetas[0].caja === 3;
    })()`,
  },
  {
    paso: 4,
    que: 'IndexedDB: la base se siembra con el mazo de ejemplo y guarda los cambios',
    codigo: `(async () => {
      base = await abrirBase();
      const mazos = await leerMazos();
      const ejemplo = mazos.find((m) => m.id === 'ingles-de-viaje');
      const mazo = new Mazo(ejemplo);
      [...mazo][0].caja = 4;
      await guardarMazo(mazo);
      const leido = (await leerMazos()).find((m) => m.id === 'ingles-de-viaje');
      [...mazo][0].caja = 1;
      await guardarMazo(mazo);
      return mazos.length === 1 && ejemplo.tarjetas.length === 10 && ejemplo.tarjetas[0].caja === 1
        && leido.tarjetas[0].caja === 4 && leido.nombre === 'Inglés de viaje';
    })()`,
  },
  {
    paso: 5,
    que: 'la sesión: el generador da las tarjetas, recibe la respuesta con next() y devuelve el resumen',
    codigo: `(() => {
      const arranco = estado.mazo instanceof Mazo && estado.mazo.id === 'ingles-de-viaje' && estado.actual?.palabra === 'the beach'
        && localStorage.getItem('karaoke-mazo') === 'ingles-de-viaje';
      const mazo = new Mazo({ id: 'p', nombre: 'P', idioma: 'en-US', tarjetas: [{ palabra: 'uno' }, { palabra: 'dos' }, { palabra: 'tres', caja: 2, proxima: '2000-01-01' }] });
      const [uno, dos, tres] = mazo;
      const sesion = repaso(mazo.pendientes(hoyISO()));
      let paso = sesion.next();
      const primero = paso.value.tarjeta === uno && paso.value.numero === 1 && paso.value.total === 3;
      paso = sesion.next(false); // uno vuelve al final
      const segundo = paso.value.tarjeta === dos && paso.value.numero === 1 && uno.caja === 1;
      paso = sesion.next(true);  // dos sube a la caja 2
      paso = sesion.next(true);  // tres sube a la 3
      const ultimo = paso.value.tarjeta === uno && paso.value.numero === 3;
      paso = sesion.next(true);  // uno: la fallaste, se queda en la caja 1 hasta mañana
      return arranco && primero && segundo && ultimo && paso.done && paso.value.total === 3 && paso.value.acertadas === 2
        && dos.caja === 2 && dos.proxima === sumarDias(hoyISO(), 2) && tres.caja === 3 && tres.proxima === sumarDias(hoyISO(), 4)
        && uno.caja === 1 && uno.proxima === sumarDias(hoyISO(), 1);
    })()`,
  },
  {
    paso: 6,
    que: 'la tarjeta en pantalla: la foto de fondo, la palabra borrosa, el progreso, las cajas y el selector',
    codigo: `(() => fondo.style.getPropertyValue('--foto').includes('fotos/playa.jpg') && !fondo.classList.contains('sin-foto')
      && traduccion.textContent === 'la playa' && fantasma.textContent === 'the beach' && relleno.textContent === 'the beach'
      && letra.dataset.estado === 'oculta' && fantasma.getAttribute('aria-hidden') === 'true'
      && /^Tarjeta 1 de 10 · caja 1/.test(progreso.textContent)
      && cajas.children[0].querySelector('b').textContent === '10' && cajas.children[0].classList.contains('actual')
      && selectorMazo.options.length === 1 && selectorMazo.value === 'ingles-de-viaje' && /10 tarjetas/.test(selectorMazo.options[0].text)
      && (revelar(), letra.dataset.estado === 'revelada' && !fantasma.hasAttribute('aria-hidden')))()`,
  },
  {
    paso: 7,
    que: '«La sabía» sube la tarjeta de caja y da puntos; «No la sabía» la manda a la caja 1; y se guarda',
    codigo: `(async () => {
      ${sinVoz}
      const primera = estado.actual;
      sabiaBoton.click();
      const ocupado = sabiaBoton.disabled && letra.dataset.estado === 'revelada';
      ${respirar(150)};
      const subio = primera.caja === 2 && estado.puntos === 50 && puntosTexto.textContent === '50' && estado.actual !== primera
        && cajas.children[1].querySelector('b').textContent === '1';
      const segunda = estado.actual;
      noSabiaBoton.click();
      ${respirar(150)};
      const bajo = segunda.caja === 1 && estado.actual !== segunda && /^Tarjeta 2 de 10/.test(progreso.textContent);
      const guardado = (await leerMazos())[0].tarjetas[0].caja === 2;
      return ocupado && subio && bajo && guardado && !sabiaBoton.disabled;
    })()`,
  },
  {
    paso: 8,
    que: 'hablar() lee la palabra con la voz del idioma y la va pintando; «Escuchar» la revela',
    codigo: `(async () => {
      let dicho = null;
      speechSynthesis.speak = (u) => {
        dicho = u;
        setTimeout(() => { u.onstart?.(); u.onboundary?.({ charIndex: 0, charLength: 3 }); }, 10);
        setTimeout(() => u.onend?.(), 90);
      };
      const promesa = hablar('the beach');
      ${respirar(40)};
      const medio = Number(letra.style.getPropertyValue('--avance'));
      const termino = await promesa;
      const leyo = dicho instanceof SpeechSynthesisUtterance && dicho.text === 'the beach' && dicho.lang === 'en-US';
      letra.dataset.estado = 'oculta';
      escucharBoton.click();
      const revelo = letra.dataset.estado === 'revelada';
      ${respirar(150)};
      return leyo && dicho.text === estado.actual.palabra && medio >= 0.3 && medio < 1 && termino === true && Number(letra.style.getPropertyValue('--avance')) === 1
        && revelo && !escucharBoton.disabled;
    })()`,
  },
  {
    paso: 9,
    que: 'coincide() compara con Intl.Collator; «Cantarla» da los puntos de la confianza; sin micrófono, el plan B',
    codigo: `(async () => {
      const compara = coincide('The Beach', 'the beach', 'en-US') && coincide('beach', 'the beach', 'en-US')
        && coincide('i went to the beach', 'the beach', 'en-US') && !coincide('the bitch', 'the beach', 'en-US')
        && coincide("L'ÉCOLE", "l'école", 'fr-FR') && coincide('ete', "l'été", 'fr-FR') && !coincide('', 'the beach', 'en-US')
        && puntosDe(0.98) === 98 && puntosDe(0) === 80 && puntosDe(0.3) === 60;
      ${sinVoz}
      const tarjeta = estado.actual;
      const puntos = estado.puntos;
      window.escucharVoz = async () => [{ texto: 'hmm', confianza: 0.5 }];
      cantarBoton.click();
      ${respirar(100)};
      const fallo = estado.actual === tarjeta && /Escuché «hmm»/.test(oidoTexto.textContent);
      window.escucharVoz = async () => [{ texto: 'nope', confianza: 0.4 }, { texto: tarjeta.palabra.toUpperCase(), confianza: 0.91 }];
      cantarBoton.click();
      ${respirar(200)};
      const bien = estado.actual !== tarjeta && estado.puntos === puntos + 91 && tarjeta.caja === 2;
      window.escucharVoz = async () => { throw 'not-allowed'; };
      cantarBoton.click();
      ${respirar(100)};
      const planB = document.body.classList.contains('sin-micro') && cantarBoton.hidden && /permiso/.test(manualTexto.textContent);
      return compara && fallo && bien && planB;
    })()`,
  },
  {
    paso: 10,
    que: 'el final: el resumen y cuándo vuelve la próxima; «Adelantar un día» y «Repasar todo igual»',
    codigo: `(async () => {
      ${sinVoz}
      for (let i = 0; i < 20 && estado.actual; i++) {
        sabiaBoton.click();
        ${respirar(60)};
      }
      const fin = !finSeccion.hidden && tarjetaSeccion.hidden && /^Acertaste \\d+ de 10 a la primera/.test(resumen.textContent)
        && /^Vuelve 1 tarjeta mañana: el /.test(proximaTexto.textContent);
      const proximo = proximoRepaso(estado.mazo);
      const cuando = proximo.fecha === sumarDias(hoyISO(), 1) && proximo.cuantasVuelven === 1;
      adelantarBoton.click();
      ${respirar(50)};
      const adelanto = estado.adelanto === 1 && localStorage.getItem('karaoke-adelanto') === '1' && estado.actual?.caja === 1
        && !tarjetaSeccion.hidden && finSeccion.hidden && /^Tarjeta 1 de 1 · caja 1 · \\+1 día/.test(progreso.textContent);
      repasarTodoBoton.click();
      return fin && cuando && adelanto && /^Tarjeta 1 de 10/.test(progreso.textContent);
    })()`,
  },
  {
    paso: 11,
    que: 'la lista sale en orden de diccionario (Intl.Collator), y «Empezar de cero» vuelve todo a la caja 1',
    codigo: `(async () => {
      verListaBoton.click();
      const palabras = [...listaCuerpo.rows].map((fila) => fila.cells[0].textContent);
      const lista = dialogoLista.open && palabras.length === 10 && palabras[0] === 'the beach' && palabras[1] === 'the cake'
        && palabras.at(-1) === 'the taxi' && /^(hoy|mañana|pasado mañana|dentro de \\d+ días)$/.test(listaCuerpo.rows[0].cells[3].textContent);
      const ingles = estado.mazo;
      estado.mazo = new Mazo({ id: 'f', nombre: 'F', idioma: 'fr-FR', tarjetas: ['zèbre', 'lección 10', 'Écouter', 'école', 'lección 2', 'ecole'].map((palabra) => ({ palabra, traduccion: '' })) });
      pintarLista();
      const orden = [...listaCuerpo.rows].map((fila) => fila.cells[0].textContent).join('|');
      estado.mazo = ingles;
      window.confirm = () => true;
      reiniciarBoton.click();
      ${respirar(150)};
      return lista && orden === 'ecole|école|Écouter|lección 2|lección 10|zèbre' && !dialogoLista.open
        && [...estado.mazo].every((t) => t.caja === 1 && t.proxima === null) && estado.adelanto === 0
        && localStorage.getItem('karaoke-adelanto') === null && /^Tarjeta 1 de 10 · caja 1$/.test(progreso.textContent);
    })()`,
  },
  {
    paso: 12,
    que: 'leer un CSV (comillas, punto y coma, títulos, líneas incompletas) e importarlo como un mazo nuevo',
    codigo: `(async () => {
      const csv = campos('la clé,"la llave, la clave",/la kle/').join('|') === 'la clé|la llave, la clave|/la kle/'
        && campos('a;"b;c";"dice ""hola"""', ';').join('|') === 'a|b;c|dice "hola"';
      const leido = leerCSV('\\uFEFFpalabra,traduccion\\r\\nle café,el café\\r\\n\\r\\nsolo\\r\\nla clé,"la llave, la clave",/la kle/\\r\\nle café,el cafecito');
      const lectura = leido.tarjetas.length === 2 && leido.saltadas === 1 && leido.tarjetas[0].traduccion === 'el cafecito'
        && leido.tarjetas[1].traduccion === 'la llave, la clave' && leido.tarjetas[1].ipa === '/la kle/'
        && leerCSV('casa;house\\nperro;dog').tarjetas[1].traduccion === 'dog';
      abrirImportarBoton.click();
      const datos = new DataTransfer();
      datos.items.add(new File(['palabra,traduccion\\nder Hund,el perro\\ndas Haus,la casa'], 'aleman.csv', { type: 'text/csv' }));
      archivoEntrada.files = datos.files;
      archivoEntrada.dispatchEvent(new Event('change'));
      const nombre = nombreMazo.value === 'Aleman';
      idiomaSelector.value = 'de-DE';
      formImportar.requestSubmit(formImportar.querySelector('[value="importar"]'));
      ${respirar(300)};
      return csv && lectura && nombre && !dialogoImportar.open && estado.mazo.nombre === 'Aleman' && estado.mazo.idioma === 'de-DE'
        && estado.mazos.size === 2 && selectorMazo.options.length === 2 && selectorMazo.value === estado.mazo.id
        && (await leerMazos()).length === 2 && fondo.classList.contains('sin-foto') && estado.actual?.palabra === 'der Hund'
        && /Importaste 2 tarjetas/.test(aviso.textContent);
    })()`,
  },
];
