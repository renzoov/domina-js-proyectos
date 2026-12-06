// Pruebas de Tinta, una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js), con los archivos tal como
// quedan después de cada paso. Tinta es un comando: todas las pruebas son de Node (donde: 'node'),
// y cada una lo corre en la carpeta del paso (dir), como lo correrías tú en la terminal.

import { spawn, spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const TITULOS = ['Machu Picchu al amanecer', 'Cusco en 4 días', 'Huacachina en tubular', 'El ceviche de la tía Rosa', 'Causa limeña', 'Los anticuchos de la esquina', 'Lomo saltado en casa'];
const SLUGS = ['machu-picchu-al-amanecer', 'cusco-en-4-dias', 'huacachina-en-tubular', 'ceviche-de-la-tia-rosa', 'causa-limena', 'anticuchos-de-la-esquina', 'lomo-saltado'];
// Sin colores, como cuando la salida no es una terminal (y sin FORCE_COLOR, que le gana a NO_COLOR)
const { FORCE_COLOR, ...entorno } = process.env;
const SIN_COLOR = { ...entorno, NO_COLOR: '1' };

/** node tinta.js …, en la carpeta del paso: { status, stdout, stderr } */
const tinta = (dir, args) => spawnSync(process.execPath, ['tinta.js', ...args], { cwd: dir, encoding: 'utf8', timeout: 7000, env: SIN_COLOR });

/** Importa un archivo del paso (con otra dirección cada vez, para no reusar el de otro paso) */
const importar = (dir, archivo) => import(`${pathToFileURL(join(dir, archivo)).href}?prueba=${Date.now()}`);

const puertoLibre = () => new Promise((listo) => {
  const s = createServer().listen(0, '127.0.0.1', () => {
    const { port } = s.address();
    s.close(() => listo(port));
  });
});

/** tinta servir en un puerto libre; espera hasta que la salida diga el texto (o pasen 5 segundos) */
async function servir(dir, extra, hasta) {
  const puerto = await puertoLibre();
  const hijo = spawn(process.execPath, ['tinta.js', 'servir', 'posts', '--puerto', String(puerto), ...extra], { cwd: dir, env: SIN_COLOR });
  let salida = '';
  hijo.stdout.on('data', (d) => (salida += d));
  hijo.stderr.on('data', (d) => (salida += d));
  const fin = Date.now() + 5000;
  while (!salida.includes(hasta) && hijo.exitCode === null && Date.now() < fin) await new Promise((r) => setTimeout(r, 40));
  return { base: `http://127.0.0.1:${puerto}`, salida: () => salida, cerrar: () => hijo.kill() };
}

export const pruebas = [
  {
    paso: 1,
    donde: 'node',
    que: 'tinta --ayuda y --version funcionan, y un comando o una opción que no existen salen con el código 2 y dicen por qué',
    codigo: async (base, dir) => {
      const ayuda = tinta(dir, ['--ayuda']);
      const version = tinta(dir, ['-v']);
      const raro = tinta(dir, ['volar']);
      const opcion = tinta(dir, ['build', '--rapido']);
      const hilos = tinta(dir, ['build', '--hilos', 'cero']);
      return ayuda.status === 0 && ayuda.stdout.includes('tinta build') && ayuda.stdout.includes('--salida')
        && version.stdout.trim() === '1.0.0'
        && raro.status === 2 && raro.stderr.includes('«volar»')
        && opcion.status === 2 && opcion.stderr.includes('--rapido')
        && hilos.status === 2 && hilos.stderr.includes('--hilos')
        && !/\x1b\[/.test(ayuda.stdout + raro.stderr); // sin terminal (o con NO_COLOR), sin colores
    },
  },
  {
    paso: 2,
    donde: 'node',
    que: 'tinta lista muestra los siete posts, del más nuevo al más viejo, y un encabezado roto dice el archivo y la línea',
    codigo: async (base, dir) => {
      const lista = tinta(dir, ['lista']);
      const lineas = lista.stdout.trim().split('\n');
      mkdirSync(join(dir, 'posts-rotos'), { recursive: true });
      writeFileSync(join(dir, 'posts-rotos', 'roto.md'), '---\ntitulo: Un post roto\nfecha 2026-12-01\n---\nHola\n');
      const roto = tinta(dir, ['lista', 'posts-rotos']);
      const nada = tinta(dir, ['lista', 'no-existe']);
      return lista.status === 0 && lineas.length === 8
        && TITULOS.every((t, i) => lineas[i].startsWith(['2026-11-28', '2026-11-20', '2026-11-09', '2026-10-30', '2026-10-18', '2026-10-05', '2026-09-21'][i]) && lineas[i].includes(t))
        && lineas[7].includes('7 posts')
        && roto.status === 1 && /roto\.md:3: /.test(roto.stderr)
        && nada.status === 2 && nada.stderr.includes('no-existe');
    },
  },
  {
    paso: 3,
    donde: 'node',
    que: 'enLinea: negrita, cursiva, código y enlaces, con el HTML escapado y sin enlaces javascript:',
    codigo: async (base, dir) => {
      const { enLinea, escapar } = await importar(dir, 'markdown.js');
      return enLinea('Hola **Ana** y *Rosa*') === 'Hola <strong>Ana</strong> y <em>Rosa</em>'
        && enLinea('`**a** < b`') === '<code>**a** &lt; b</code>'
        && enLinea('[Lima](https://es.wikipedia.org/wiki/Lima?a=1&b=2)') === '<a href="https://es.wikipedia.org/wiki/Lima?a=1&amp;b=2">Lima</a>'
        && enLinea('[otro post](cusco-en-4-dias.html)') === '<a href="cusco-en-4-dias.html">otro post</a>'
        && !enLinea('[clic](javascript:alert(1))').includes('href')
        && enLinea('<script>alert(1)</script>') === '&lt;script&gt;alert(1)&lt;/script&gt;'
        && enLinea('variable_con_guiones_bajos') === 'variable_con_guiones_bajos'
        && escapar('"<&>\'') === '&quot;&lt;&amp;&gt;&#39;';
    },
  },
  {
    paso: 4,
    donde: 'node',
    que: 'convertir: títulos, párrafos, listas, citas, bloques de código y fotos con su pie',
    codigo: async (base, dir) => {
      const { convertir } = await importar(dir, 'markdown.js');
      const html = convertir('## Día 1\n\nUno\ndos\n\n- a\n- **b**\n\n1. x\n2. y\n\n> una cita\n> que sigue\n\n```js\nif (a < b) {}\n```\n\n---\n\n![La plaza](fotos/cusco.jpg "Cusco")');
      return html === [
        '<h2>Día 1</h2>',
        '<p>Uno dos</p>',
        '<ul><li>a</li><li><strong>b</strong></li></ul>',
        '<ol><li>x</li><li>y</li></ol>',
        '<blockquote><p>una cita que sigue</p></blockquote>',
        '<pre><code class="lenguaje-js">if (a &lt; b) {}</code></pre>',
        '<hr>',
        '<figure><img src="fotos/cusco.jpg" alt="La plaza" loading="lazy"><figcaption>Cusco</figcaption></figure>',
      ].join('\n') && convertir('Hola\n## Título').includes('<p>Hola</p>\n<h2>Título</h2>');
    },
  },
  {
    paso: 5,
    donde: 'node',
    que: 'rellenar escapa {{dato}} y deja {{{html}}}, y la página de un post lleva su título, su fecha y sus vecinos',
    codigo: async (base, dir) => {
      const { rellenar, paginaDePost, leerPosts } = await importar(dir, 'tinta.js');
      let falta = false;
      try {
        rellenar('{{nada}}', {});
      } catch {
        falta = true;
      }
      const posts = await leerPosts(join(dir, 'posts'));
      const cusco = posts.find((p) => p.slug === 'cusco-en-4-dias');
      const html = await paginaDePost(cusco, { html: '<p>Hola</p>', palabras: 410 }, posts);
      return rellenar('<b>{{a}}</b>{{{b}}}', { a: '<i>', b: '<i>' }) === '<b>&lt;i&gt;</b><i>' && falta
        && html.includes('<title>Cusco en 4 días · Mochila</title>')
        && html.includes('<time datetime="2026-11-20">20 de noviembre de 2026</time>')
        && html.includes('2 min de lectura') && html.includes('LÁMINA 06 DE 07')
        && html.includes('<p>Hola</p>') && html.includes('href="huacachina-en-tubular.html"') && html.includes('href="machu-picchu-al-amanecer.html"')
        && !/\{\{/.test(html);
    },
  },
  {
    paso: 6,
    donde: 'node',
    que: 'tinta build reparte los posts entre los hilos y dice cuál convirtió cada uno, y en cuántos milisegundos',
    codigo: async (base, dir) => {
      const tres = tinta(dir, ['build', 'posts', '--salida', 'sitio-6', '--hilos', '3']);
      const uno = tinta(dir, ['build', 'posts', '--salida', 'sitio-6b', '--hilos', '1']);
      const hechos = (salida) => [...salida.matchAll(/✓ hilo (\d+)\s+([\w-]+\.md)\s+\d+ ms/g)];
      const deTres = hechos(tres.stdout);
      return tres.status === 0 && deTres.length === 7 && new Set(deTres.map((m) => m[2])).size === 7
        && new Set(deTres.map((m) => m[1])).size >= 2 && deTres.every((m) => ['1', '2', '3'].includes(m[1]))
        && hechos(uno.stdout).length === 7 && hechos(uno.stdout).every((m) => m[1] === '1')
        && /listo · 7 posts convertidos en \d+ ms/.test(tres.stdout);
    },
  },
  {
    paso: 7,
    donde: 'node',
    que: 'el sitio queda escrito: la portada en orden, una página por post, las fotos y los estilos, sin lo que sobraba',
    codigo: async (base, dir) => {
      const primera = tinta(dir, ['build', 'posts', '--salida', 'sitio-7']);
      writeFileSync(join(dir, 'sitio-7', 'viejo.html'), 'un post que ya no está');
      tinta(dir, ['build', 'posts', '--salida', 'sitio-7', '--limpio']);
      const sitio = join(dir, 'sitio-7');
      const portada = readFileSync(join(sitio, 'index.html'), 'utf8');
      const cusco = readFileSync(join(sitio, 'cusco-en-4-dias.html'), 'utf8');
      const aqui = tinta(dir, ['build', 'posts', '--salida', '.']);
      return primera.status === 0 && /pesa [\d,]+ (kB|MB)/.test(primera.stdout)
        && SLUGS.every((s) => existsSync(join(sitio, `${s}.html`)))
        && TITULOS.map((t) => portada.indexOf(t)).every((n, i, todos) => n > 0 && (i === 0 || n > todos[i - 1]))
        && cusco.includes('<h2>Día 2: el Valle Sagrado</h2>') && cusco.includes('<img src="fotos/cusco.jpg"')
        && readdirSync(join(sitio, 'fotos')).length === 7 && existsSync(join(sitio, 'estilos.css')) && existsSync(join(sitio, 'fuentes'))
        && !existsSync(join(sitio, 'viejo.html'))
        && aqui.status === 2 && aqui.stderr.includes('--salida');
    },
  },
  {
    paso: 8,
    donde: 'node',
    que: 'feed.xml: un RSS con los siete posts, con enlaces completos (--url), fechas de correo y todo escapado',
    codigo: async (base, dir) => {
      const r = tinta(dir, ['build', 'posts', '--salida', 'sitio-8', '--url', 'https://mochila.pe']);
      const xml = readFileSync(join(dir, 'sitio-8', 'feed.xml'), 'utf8');
      return r.status === 0 && xml.startsWith('<?xml version="1.0" encoding="utf-8"?>') && xml.includes('<rss version="2.0">')
        && (xml.match(/<item>/g) ?? []).length === 7
        && xml.includes('<link>https://mochila.pe/machu-picchu-al-amanecer.html</link>')
        && xml.includes('<pubDate>Sat, 28 Nov 2026 12:00:00 GMT</pubDate>')
        && xml.includes('<title>El ceviche de la tía Rosa</title>')
        && !/&(?!amp;|lt;|gt;|quot;|#39;)/.test(xml);
    },
  },
  {
    paso: 9,
    donde: 'node',
    que: 'plano.html: los posts, las páginas con sus milisegundos y la terminal con colores; en el navegador, una flecha por post',
    codigo: async (base, dir, contexto) => {
      const r = tinta(dir, ['build', 'posts', '--salida', 'sitio-9']);
      const archivo = join(dir, 'sitio-9', 'plano.html');
      if (r.status !== 0 || !existsSync(archivo)) return false;
      const html = readFileSync(archivo, 'utf8');
      const pagina = await contexto.newPage();
      const errores = [];
      pagina.on('pageerror', (e) => errores.push(e.message));
      await pagina.goto(pathToFileURL(archivo).href);
      await pagina.waitForFunction(() => document.querySelectorAll('#flechas path').length > 0, null, { timeout: 3000 }).catch(() => {});
      const flechas = await pagina.locator('#flechas path').count();
      await pagina.close();
      return (html.match(/data-desde="/g) ?? []).length === 7 && (html.match(/data-ms="\d+"/g) ?? []).length === 7
        && html.includes('<span class="ar">worker_threads</span>') && html.includes('<span class="cm">tinta</span>')
        && html.includes('<span class="cur">') && !/\{\{/.test(html)
        && flechas === 7 && errores.length === 0;
    },
  },
  {
    paso: 10,
    donde: 'node',
    que: 'la caché: lo que no cambió no se convierte otra vez, y --limpio convierte todo',
    codigo: async (base, dir) => {
      const args = ['build', 'posts', '--salida', 'sitio-10'];
      const primera = tinta(dir, args);
      const segunda = tinta(dir, args);
      appendFileSync(join(dir, 'posts', 'causa-limena.md'), '\nUna línea más, para la prueba.\n');
      const tercera = tinta(dir, args);
      const limpia = tinta(dir, [...args, '--limpio']);
      const plano = readFileSync(join(dir, 'sitio-10', 'plano.html'), 'utf8');
      const convertidos = (r) => Number(r.stdout.match(/listo · (\d+) posts? convertidos? en/)?.[1] ?? -1);
      return convertidos(primera) === 7 && convertidos(segunda) === 0 && (segunda.stdout.match(/sin cambios/g) ?? []).length === 7
        && convertidos(tercera) === 1 && /✓ hilo \d+\s+causa-limena\.md/.test(tercera.stdout)
        && convertidos(limpia) === 7 && !plano.includes('data-estado="igual"')
        && existsSync(join(dir, 'sitio-10', '.tinta.json'));
    },
  },
  {
    paso: 11,
    donde: 'node',
    que: 'tinta servir muestra el sitio, con /cusco-en-4-dias sin el .html, y no entrega nada de afuera ni la caché',
    codigo: async (base, dir) => {
      const s = await servir(dir, ['--salida', 'sitio-11'], 'Mochila en');
      try {
        const portada = await fetch(`${s.base}/`);
        const post = await fetch(`${s.base}/cusco-en-4-dias`);
        const feed = await fetch(`${s.base}/feed.xml`);
        const prohibidos = await Promise.all(['/.tinta.json', '/%2e%2e/tinta.js', '/no-existe'].map((r) => fetch(s.base + r)));
        return portada.status === 200 && (await portada.text()).includes('<h1>Mochila</h1>')
          && post.status === 200 && (await post.text()).includes('<h1>Cusco en 4 días</h1>')
          && feed.headers.get('content-type').startsWith('application/rss+xml')
          && prohibidos.every((r) => r.status === 404);
      } finally {
        s.cerrar();
      }
    },
  },
  {
    paso: 12,
    donde: 'node',
    que: 'con --vigilar, al guardar un post se arma de nuevo y las páginas abiertas reciben «recarga»',
    codigo: async (base, dir) => {
      const s = await servir(dir, ['--salida', 'sitio-12', '--vigilar'], 'vigilando');
      const corte = new AbortController();
      try {
        const eventos = await fetch(`${s.base}/__tinta`, { signal: corte.signal });
        if (eventos.status !== 200) return false;
        const lector = eventos.body.pipeThrough(new TextDecoderStream()).getReader();
        await lector.read(); // el «retry:» del principio
        const archivo = join(dir, 'posts', 'lomo-saltado.md');
        writeFileSync(archivo, readFileSync(archivo, 'utf8').replace('titulo: Lomo saltado en casa', 'titulo: Lomo saltado de los domingos'));
        let texto = '';
        let leyendo = null; // la lectura pendiente sigue en la vuelta siguiente: si no, lo que traiga se pierde
        const fin = Date.now() + 5000;
        while (!texto.includes('data: recarga') && Date.now() < fin) {
          leyendo ??= lector.read();
          const listo = await Promise.race([leyendo, new Promise((r) => setTimeout(() => r(null), 300))]);
          if (!listo) continue;
          leyendo = null;
          if (listo.done) break;
          texto += listo.value;
        }
        const pagina = await (await fetch(`${s.base}/lomo-saltado`)).text();
        return texto.includes('data: recarga') && pagina.includes('<h1>Lomo saltado de los domingos</h1>') && pagina.includes('new EventSource("/__tinta")');
      } finally {
        corte.abort();
        s.cerrar();
      }
    },
  },
];
