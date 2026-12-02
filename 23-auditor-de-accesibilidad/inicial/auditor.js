// ─────────────────────────────────────────────────────────────
// Auditor de accesibilidad: Radiografía
// Proyecto 23 de domina-js: https://domina-js.pages.dev/proyectos
//
// Revisa la página donde se carga: la de ejemplo (index.html) o cualquier otra,
// desde un marcador del navegador. No usa nada del HTML de la página:
// el panel se arma desde aquí, dentro de un Shadow DOM.
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';

// De dónde se cargó este archivo: el CSS y las fuentes del panel están a su lado.
// (Si lo pegas en la consola no hay <script>, y se usa la copia publicada.)
const BASE = document.currentScript?.src || 'https://domina-js-proyectos.pages.dev/23-auditor-de-accesibilidad/final/auditor.js';

// El id del elemento que lleva el panel: el auditor no se revisa a sí mismo
const ID_PANEL = 'auditor-rayos';

const GRAVEDADES = ['grave', 'serio', 'leve'];

const estado = {
  hallazgos: [],         // los problemas encontrados, ordenados por gravedad
  pasan: 0,              // cuántas revisiones salieron bien
  elegido: null,         // el hallazgo que se está mirando
  filtro: 'todos',       // qué gravedad muestra el informe
  ignorados: new Set(),  // las claves de los hallazgos que decidiste ignorar (PASO 8)
};

// Cada vez que algo cambia se llama a pintar(), y pintar() hace todo lo que hay en este Set.
const alPintar = new Set();
function pintar() {
  for (const tarea of alPintar) tarea();
}

// Los hallazgos que cuentan: los que no ignoraste
const activos = () => estado.hallazgos.filter((h) => !estado.ignorados.has(h.clave));

/** Escapa un texto para meterlo en HTML */
const escapar = (texto) => String(texto).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// El panel: su HTML ya está hecho. Se pone dentro del Shadow DOM en el PASO 5.
const PLANTILLA = `
<section class="panel" aria-label="Radiografía, el auditor de accesibilidad">
  <header class="barra">
    <h2 class="marca"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 6v12M8 9h8M8 12h8M9 15h6"/></svg>Radiografía</h2>
    <p class="sitio" id="sitio"></p>
    <p class="cuentas" id="cuentas"></p>
    <div class="botones">
      <button type="button" id="revisar" title="Revisar de nuevo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.3-5.6M20 4v5h-5"/></svg><span>Revisar</span></button>
      <button type="button" id="plegar" class="solo-angosto" aria-expanded="true">Ver página</button>
      <button type="button" id="cerrar" aria-label="Cerrar el auditor"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </div>
  </header>
  <div class="rayos" id="rayos">
    <p class="rotulo">El esqueleto · TreeWalker</p>
    <canvas id="placa" role="img" aria-label="La página en radiografía: el contorno de cada elemento, y una mancha en cada problema"></canvas>
    <i class="ventana" id="ventana" hidden></i>
    <i class="barrido" id="barrido"></i>
  </div>
  <section class="informe" id="informe" aria-labelledby="informe-titulo">
    <header class="informe-cabeza">
      <h3 id="informe-titulo">Informe · <span id="total">0</span> hallazgos</h3>
      <button type="button" id="achicar" aria-expanded="true" aria-controls="informe-cuerpo" aria-label="Achicar el informe"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
    </header>
    <div class="informe-cuerpo" id="informe-cuerpo">
      <div class="filtros" role="group" aria-label="Mostrar">
        <button type="button" data-filtro="todos" aria-pressed="true">Todos</button>
        <button type="button" data-filtro="grave" aria-pressed="false">Graves</button>
        <button type="button" data-filtro="serio" aria-pressed="false">Serios</button>
        <button type="button" data-filtro="leve" aria-pressed="false">Leves</button>
      </div>
      <ol class="hallazgos" id="hallazgos"></ol>
      <p class="vacio" id="vacio" hidden>Nada que mostrar con este filtro.</p>
      <div class="detalle" id="detalle" hidden></div>
      <p class="pasan" id="pasan"></p>
    </div>
  </section>
  <p class="aviso" id="aviso" role="status"></p>
</section>
<div class="marco" id="marco" hidden><span id="marco-n"></span></div>`;


// PASO 1: Recorrer la página
// Un TreeWalker recorre los elementos en el orden en que están en la página.
// Su filtro decide, para cada uno, si se mira (ACCEPT), se salta él solo (SKIP)
// o se salta con todo lo que tiene adentro (REJECT).

// Tu código va aquí

// FIN PASO 1


// PASO 2: Las reglas, con herencia
// Cada regla es una clase que hereda de Regla. La base dice qué sabe hacer una regla
// (a qué elementos se aplica, cómo los revisa, cómo se arregla lo que encuentra),
// y cada hija cambia solo lo suyo. auditar() no conoce ninguna regla en particular:
// les pide a todas lo mismo.

// Tu código va aquí

// FIN PASO 2


// PASO 3: El contraste
// El color del texto y el de su fondo, convertidos a luminancia (cuánta luz dan),
// y la razón entre los dos. El texto chico necesita 4,5 : 1; el grande, 3 : 1.

// Tu código va aquí

// FIN PASO 3


// PASO 4: Los títulos en orden
// Esta regla tiene memoria: recuerda el nivel del título anterior.
// Por eso usa empezar(), que la base deja vacío: lo pone en cero antes de cada revisión.

// Tu código va aquí

// FIN PASO 4


// PASO 5: El panel, en un Shadow DOM
// El panel vive dentro de un shadow root: los estilos de la página no lo alcanzan,
// y los suyos no se escapan a la página. Así se ve igual en cualquier sitio.

// Tu código va aquí

// FIN PASO 5


// PASO 6: La radiografía
// Un canvas dibuja la página entera en chico: el contorno de cada elemento que
// devuelve recorrer(), una raya por cada línea de texto, las fotos en negativo,
// y una mancha que brilla en cada hallazgo. Un recuadro marca la parte que se ve.

// Tu código va aquí

// FIN PASO 6


// PASO 7: Elegir un hallazgo
// Elegir uno lleva la página hasta el elemento, lo enmarca, y abre su detalle:
// qué pasa, el código del elemento, y cómo arreglarlo. El código va con colores.

// Tu código va aquí

// FIN PASO 7


// PASO 8: Seguir los cambios
// Un MutationObserver avisa cuando la página cambia. Entonces se revisa de nuevo,
// y lo que ya no está, se arregló. «Probar en la página» aplica un arreglo de prueba
// (cada regla sabe hacer el suyo), e «Ignorar» lo saca de la cuenta y lo recuerda.

// Tu código va aquí

// FIN PASO 8
