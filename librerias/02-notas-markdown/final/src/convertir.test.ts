// @vitest-environment jsdom
// Pruebas de la conversión. DOMPurify necesita un navegador: jsdom hace de navegador en Node.
import { describe, expect, it } from 'vitest';
import { armar, conMarked, describir, limpiar, noEntiende } from './convertir';
import { EJEMPLOS } from './notas';

const TRAMPA = EJEMPLOS[2].texto;

describe('marked (paso 2)', () => {
  it('convierte títulos, listas, negrita y fotos', () => {
    const html = conMarked('# Hola\n\n- **uno**\n- *dos*\n\n![Una foto](fotos/x.jpg)');
    expect(html).toContain('<h1>Hola</h1>');
    expect(html).toContain('<li><strong>uno</strong></li>');
    expect(html).toContain('<em>dos</em>');
    expect(html).toContain('<img src="fotos/x.jpg" alt="Una foto">');
  });
  it('con gfm entiende tablas, casillas, tachado y direcciones sueltas', () => {
    const html = conMarked('| a | b |\n| - | - |\n| 1 | 2 |\n\n- [x] hecho\n\n~~no~~ https://ejemplo.pe');
    expect(html).toContain('<table>');
    expect(html).toContain('<input checked="" disabled="" type="checkbox">');
    expect(html).toContain('<del>no</del>');
    expect(html).toContain('<a href="https://ejemplo.pe">');
  });
  it('el HTML de la nota trampa pasa entero: marked no revisa', () => {
    const html = conMarked(TRAMPA);
    expect(html).toContain('onerror="robar(document.cookie)"');
    expect(html).toContain('<script>');
    expect(html).toContain('href="javascript:robar(document.cookie)"');
  });
});

describe('DOMPurify (paso 3)', () => {
  it('a la trampa le quita el script, el onerror, el onclick y el enlace a javascript:', () => {
    const { html, quitado } = limpiar(conMarked(TRAMPA));
    expect(html).not.toMatch(/onerror=|onclick=|<script|javascript:/i);
    expect(quitado.map(describir).sort()).toEqual(['el onclick de un <a>', 'el onerror de un <img>', 'la etiqueta <script>', 'un enlace a javascript:']);
    expect(quitado.find((q) => q.nombre === 'onerror')?.valor).toBe('robar(document.cookie)');
  });
  it('lo demás llega igual: la foto, la negrita, el texto de los enlaces', () => {
    const { html } = limpiar(conMarked(TRAMPA));
    expect(html).toContain('<img src="fotos/machu.jpg" alt="Machu Picchu al amanecer">');
    expect(html).toContain('<strong>S/ 89</strong>');
    expect(html).toContain('Reclama tu descuento</a>');
    expect(html).toContain('href="https://ofertas-cusco.example"');
  });
  it('una nota sin peligro no pierde nada, ni la tabla ni las casillas', () => {
    for (const nota of EJEMPLOS.slice(0, 2)) expect(limpiar(conMarked(nota.texto)).quitado).toEqual([]);
    expect(limpiar(conMarked(EJEMPLOS[1].texto)).html).toContain('type="checkbox"');
  });
  it('tampoco lo engaña escribirlo raro', () => {
    const { quitado } = limpiar('<a href=" JaVaScRiPt:alert(1)">x</a><svg><g onload="alert(1)"></g></svg><iframe src="https://x.pe"></iframe>');
    expect(quitado.map((q) => q.nombre).sort()).toEqual(['href', 'iframe', 'onload']);
  });
});

describe('los ganchos (paso 4)', () => {
  it('marca con data-quitado el elemento al que le sacó algo', () => {
    const div = document.createElement('div');
    div.innerHTML = limpiar(conMarked(TRAMPA)).html;
    expect(div.querySelector('img[src="x"]')?.getAttribute('data-quitado')).toBe('onerror');
    expect(div.querySelector('a:not([href])')?.getAttribute('data-quitado')).toBe('href');
    expect(div.querySelector('a[href^="https"]')?.getAttribute('data-quitado')).toBe('onclick');
    expect(div.querySelectorAll('[data-quitado]')).toHaveLength(3);
  });
  it('los enlaces a otro sitio se abren en otra pestaña, sin window.opener', () => {
    const div = document.createElement('div');
    div.innerHTML = limpiar(conMarked('[Arequipa](https://es.wikipedia.org/wiki/Arequipa) y [la foto](fotos/a.jpg)')).html;
    const [afuera, adentro] = div.querySelectorAll('a');
    expect(afuera.target).toBe('_blank');
    expect(afuera.rel).toBe('noopener noreferrer');
    expect(adentro.hasAttribute('target')).toBe(false);
  });
});

describe('tres formas de armar la página (paso 5)', () => {
  it('«seguro» limpia, «marked» no', () => {
    expect(armar(TRAMPA, 'seguro').html).not.toContain('onerror=');
    expect(armar(TRAMPA, 'seguro').quitado).toHaveLength(4);
    expect(armar(TRAMPA, 'marked').html).toContain('onerror=');
    expect(armar(TRAMPA, 'marked').quitado).toEqual([]);
  });
  it('tu parser del 18 quita el HTML pegado y el enlace a javascript:, y lo avisa', () => {
    const { html, avisos } = armar(TRAMPA, 'propio');
    expect(html).not.toMatch(/onerror=|onclick=|<script|javascript:/i);
    expect(html).toContain('<strong>S/ 89</strong>');
    expect(avisos).toEqual([
      'Se quitó el atributo onerror: podía correr código (XSS).',
      'Se quitó una etiqueta <script>: podía correr código (XSS).',
      'Se quitó un enlace a javascript: podía correr código al hacer clic.',
      'Se quitó el atributo onclick: podía correr código (XSS).',
    ]);
  });
  it('pero no entiende tablas, casillas, tachado ni direcciones sueltas', () => {
    expect(armar(EJEMPLOS[0].texto, 'propio').html).not.toContain('<table>');
    expect(armar(EJEMPLOS[0].texto, 'seguro').html).toContain('<table>');
    expect(noEntiende(EJEMPLOS[0].texto)).toEqual(['tablas', 'direcciones sueltas']);
    expect(noEntiende(EJEMPLOS[1].texto)).toEqual(['casillas', 'tachado']);
    expect(noEntiende(TRAMPA)).toEqual([]);
  });
});
