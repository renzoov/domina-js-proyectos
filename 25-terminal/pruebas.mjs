// Pruebas de la Terminal en el navegador (Caracol), una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright:
// sirve la página por http (el disco OPFS no funciona con file://) con el app.js tal como
// queda después de cada paso, y evalúa cada prueba en ella. Corren en orden, en la misma página.

/** Escribe un comando como si lo tipearas y devuelve lo que contestó la terminal (sin la línea del comando) */
const CORRER = `async (comando) => {
  await listo;
  const antes = salida.childElementCount;
  await enviar(comando);
  return [...salida.children].slice(antes + 1).map((d) => d.textContent).join('\\n');
}`;

/** Espera hasta que la condición se cumpla (o pase el tiempo) */
const esperarHasta = (condicion, ms = 4000) => `await (async () => {
  const fin = Date.now() + ${ms};
  while (!(${condicion}) && Date.now() < fin) await new Promise((listo) => setTimeout(listo, 30));
})()`;

export const pruebas = [
  {
    paso: 1,
    que: 'abre el disco del navegador, copia los archivos de ejemplo y resuelve rutas como ~/viajes o ..',
    codigo: `(async () => {
      await listo;
      const itinerario = await leer(['viajes', 'itinerario.txt']);
      const receta = await leer(['recetas', 'ceviche.txt']);
      const foto = await (await archivo(['viajes', 'fotos', 'cusco.jpg'])).getFile();
      estado.cwd = ['viajes'];
      const rutas = [resolver('fotos/cusco.jpg'), resolver('..'), resolver('~/recetas'), resolver('./../viajes/./notas.md')];
      estado.cwd = [];
      await escribir(['prueba.txt'], 'uno\\n');
      await escribir(['prueba.txt'], 'dos\\n', true);
      const ambas = await leer(['prueba.txt']);
      let falta = '';
      try { await leer(['no-existe.txt']); } catch (error) { falta = error.message; }
      return itinerario.startsWith('Día 1 · Lima') && receta.includes('12 limones') && foto.size > 10000
        && JSON.stringify(rutas) === JSON.stringify([['viajes', 'fotos', 'cusco.jpg'], [], ['recetas'], ['viajes', 'notas.md']])
        && ambas === 'uno\\ndos\\n' && falta === '~/no-existe.txt: no existe'
        && (await listar(['viajes'])).map((h) => h.nombre).join() === 'fotos,itinerario.txt,notas.md,presupuesto.csv';
    })()`,
  },
  {
    paso: 2,
    que: 'parte la línea en fichas (comillas, | > >> &&) y la entiende como órdenes y tuberías',
    codigo: `(() => {
      const f = [...fichas('grep -i "ají amarillo" a.txt|wc -l >> b.txt')].map((x) => x.valor);
      const ordenes = analizarLinea('cat a.txt | grep -i "ají" > b.txt && cd viajes');
      let sinCerrar = '';
      try { analizarLinea('echo "hola'); } catch (error) { sinCerrar = error.message; }
      let sinComando = '';
      try { analizarLinea('ls |'); } catch (error) { sinComando = error.message; }
      const color = colorear('ls -l | grep "ají" 3');
      return JSON.stringify(f) === JSON.stringify(['grep', '-i', 'ají amarillo', 'a.txt', '|', 'wc', '-l', '>>', 'b.txt'])
        && ordenes.length === 2 && ordenes[0].pasos.length === 2 && ordenes[0].pasos[1].nombre === 'grep'
        && ordenes[0].pasos[1].args.map((a) => a.valor).join() === '-i,ají' && ordenes[0].salida.ruta === 'b.txt'
        && ordenes[0].salida.agregar === false && ordenes[1].pasos[0].nombre === 'cd'
        && sinCerrar === 'faltan las comillas de cierre' && sinComando === 'falta un comando al final'
        && color.includes('<span class="cm">ls</span>') && color.includes('<span class="pi">|</span>')
        && color.includes('<span class="st">&quot;ají&quot;</span>') && color.includes('<span class="nu">3</span>');
    })()`,
  },
  {
    paso: 3,
    que: 'los comandos son generadores: cat lee archivos, echo escribe con > y >>, y un comando que no existe avisa',
    codigo: `(async () => {
      const correr = ${CORRER};
      const leeme = await correr('cat LEEME.txt');
      await correr('echo primera > p3.txt');
      await correr('echo "segunda línea" >> p3.txt');
      const p3 = await correr('cat p3.txt');
      const tubo = await correr('cat p3.txt | cat');
      const mal = await correr('volar alto');
      return leeme.startsWith('Hola, Ana.') && p3 === 'primera\\nsegunda línea' && tubo === p3
        && mal === 'caracol: volar: no existe ese comando' && COMANDOS.cat.constructor.name === 'AsyncGeneratorFunction'
        && entrada.value === '' && document.querySelector('#salida div').textContent.includes('Caracol guarda');
    })()`,
  },
  {
    paso: 4,
    que: 'los filtros grep, wc, head, tail, sort y uniq pasan las líneas de una en una, y head corta seq a tiempo',
    codigo: `(async () => {
      const correr = ${CORRER};
      const cuenta = await correr('cat recetas/ceviche.txt recetas/causa.txt | grep -ci "limones"');
      const numerada = await correr('grep -n Cusco viajes/itinerario.txt');
      const palabras = await correr('wc -l viajes/itinerario.txt');
      const inicio = performance.now();
      const tres = await correr('seq 1 1000000000 | head -n 3');
      const rapido = performance.now() - inicio < 2000;
      const ultima = await correr('tail -n 1 viajes/presupuesto.csv');
      const orden = await correr('seq 8 11 | sort -rn | head -n 2');
      const repetidas = await correr('echo uno > u.txt && echo uno >> u.txt && echo dos >> u.txt && uniq -c u.txt');
      return cuenta === '3' && numerada === '1:Día 1 · Lima → Cusco (vuelo 07:40)\\n5:Día 5 · Vuelta a Cusco por la tarde\\n6:Día 6 · Cusco → Ica, noche en Huacachina'
        && palabras === '7 viajes/itinerario.txt' && tres === '1\\n2\\n3' && rapido && ultima === 'comida,240'
        && orden === '11\\n10' && repetidas === '      2 uno\\n      1 dos';
    })()`,
  },
  {
    paso: 5,
    que: 'cd, ls, mkdir, touch, rm y tree recorren las carpetas, y *.txt se cambia por los archivos que coinciden',
    codigo: `(async () => {
      const correr = ${CORRER};
      await correr('cd viajes/fotos');
      const donde = await correr('pwd');
      const fotos = await correr('ls');
      await correr('cd ..');
      const arriba = await correr('pwd');
      await correr('cd');
      const aji = await correr('cat ~/recetas/*.txt | grep -ci "ají"');
      await correr('mkdir -p apuntes/2027 && touch apuntes/2027/a.txt');
      const arbol = await correr('tree apuntes');
      const noBorra = await correr('rm apuntes');
      await correr('rm -r apuntes');
      const noHay = await correr('ls apuntes');
      return donde === '~/viajes/fotos' && fotos === 'cusco.jpg\\nhuacachina.jpg\\nmachu-picchu.jpg' && arriba === '~/viajes'
        && aji === '13' && arbol.startsWith('~/apuntes\\n└── 2027/\\n    └── a.txt') && arbol.endsWith('1 carpeta, 1 archivo')
        && noBorra.includes('es una carpeta (usa rm -r)') && noHay === 'caracol: ~/apuntes: no existe'
        && document.querySelector('#donde').textContent === '~';
    })()`,
  },
  {
    paso: 6,
    que: 'chmod cambia los 9 bits del modo (en octal o con letras), ls -l los muestra como rwx y se respetan',
    codigo: `(async () => {
      const correr = ${CORRER};
      const notas = await correr('ls -l viajes/notas.md');
      await correr('chmod 600 viajes/notas.md');
      const privado = await correr('ls -l viajes/notas.md');
      await correr('chmod u-w viajes/notas.md');
      const sinEscribir = await correr('echo hola >> viajes/notas.md');
      await correr('chmod u-r viajes/notas.md');
      const sinLeer = await correr('cat viajes/notas.md');
      await correr('chmod 640 viajes/notas.md');
      const guardado = JSON.parse(await (await (await archivo(['.permisos'])).getFile()).text());
      return notas.startsWith('-rw-r-----') && privado.startsWith('-rw-------') && rwx(0o755) === 'rwxr-xr-x'
        && nuevoModo(0o644, 'u+x') === 0o744 && nuevoModo(0o777, 'go-w') === 0o755 && nuevoModo(0o600, 'a=r') === 0o444
        && sinEscribir === 'caracol: ~/viajes/notas.md: permiso denegado' && sinLeer === 'caracol: ~/viajes/notas.md: permiso denegado'
        && guardado['viajes/notas.md'] === 0o640;
    })()`,
  },
  {
    paso: 7,
    que: 'el historial se guarda en ~/.historial, !! repite el último, history los numera y ↑ los recorre',
    codigo: `(async () => {
      const correr = ${CORRER};
      await correr('echo historial');
      const repetido = await correr('!!');
      const ultimos = await correr('history 2');
      const archivo = await leer(['.historial']);
      entrada.value = 'a medias';
      moverHistorial(-1, { preventDefault() {} });
      const arriba = entrada.value;
      moverHistorial(1, { preventDefault() {} });
      const abajo = entrada.value;
      entrada.value = '';
      return repetido.endsWith('historial') && /^\\s+\\d+  echo historial\\n\\s+\\d+  history 2$/.test(ultimos)
        && archivo.endsWith('echo historial\\nhistory 2\\n') && !archivo.includes('!!')
        && arriba === 'history 2' && abajo === 'a medias';
    })()`,
  },
  {
    paso: 8,
    que: 'Tab completa comandos y rutas, y con varias opciones completa lo que tienen en común',
    codigo: `(async () => {
      const comando = await completar('ls | gr');
      const carpeta = await completar('cat ~/rec');
      const varias = await completar('cat ~/recetas/c');
      const archivo = await completar('cat viajes/fotos/hu');
      return comando.linea === 'ls | grep ' && carpeta.linea === 'cat ~/recetas/'
        && varias.linea === 'cat ~/recetas/c' && varias.opciones.join() === 'causa.txt,ceviche.txt'
        && archivo.linea === 'cat viajes/fotos/huacachina.jpg ' && prefijoComun(['causa', 'ceviche']) === 'c';
    })()`,
  },
  {
    paso: 9,
    que: 'man abre la página del comando al costado, en el cartón de su familia, y las pestañas abren cada familia',
    codigo: `(async () => {
      const correr = ${CORRER};
      await correr('man grep');
      const titulo = hoja.querySelector('h2').textContent;
      const activa = document.querySelector('#canto [aria-current="true"]')?.dataset.familia;
      const carton = document.querySelector('#tablero').style.getPropertyValue('--carton');
      const sinManual = await correr('man volar');
      document.querySelector('[data-familia="permisos"]').click();
      const indice = [...hoja.querySelectorAll('.indice button')].map((b) => b.textContent).join();
      hoja.querySelector('[data-pagina="chmod"]').click();
      const chmod = hoja.querySelector('h2').textContent;
      return titulo === 'grep' && activa === 'texto' && carton === '#1a8078' && sinManual === 'caracol: man: no hay manual de volar'
        && indice === 'chmod,permisos' && chmod === 'chmod';
    })()`,
  },
  {
    paso: 10,
    que: 'ver muestra una foto del disco con createObjectURL, du suma lo de cada carpeta y df pregunta el espacio',
    codigo: `(async () => {
      const correr = ${CORRER};
      await correr('cd');
      await correr('ver viajes/fotos/cusco.jpg');
      const img = salida.querySelector('.foto img:last-of-type');
      ${esperarHasta("img && img.complete && img.naturalWidth > 0")}
      const pie = img?.closest('figure').querySelector('figcaption').textContent;
      const noFoto = await correr('ver viajes/notas.md');
      const pesos = (await correr('du viajes')).split('\\n');
      const espacio = await correr('df');
      return img?.src.startsWith('blob:') && img.naturalWidth === 900 && pie.startsWith('cusco.jpg · 900 × ')
        && noFoto === 'caracol: ver: ~/viajes/notas.md no es una foto'
        && pesos.length === 2 && pesos[0].endsWith('~/viajes/fotos') && pesos[1].endsWith('~/viajes')
        && espacio.startsWith('disco') && espacio.includes('opfs')
        && document.querySelector('#espacio').textContent.endsWith('en este navegador');
    })()`,
  },
];
