// Pruebas de la Reserva de asientos (Boletos), una por paso.
// Las corre herramientas/proyectos.mjs (en el repositorio de domina-js) con Playwright:
// abre la página con el app.js tal como queda después de cada paso y evalúa cada prueba en ella.
// Una prueba es código que corre en la página y devuelve true si el paso funciona
// (o una promesa que termina en true). Corren en orden, en la misma página.
// Cada paso abre la página en un navegador limpio: localStorage empieza vacío.
//
// Para simular «otra pestaña», una prueba toma un candado por su cuenta, sin pasar
// por apartar(): para la app es un candado que no es suyo, como el de otra pestaña.

const respirar = (ms = 60) => `await new Promise((listo) => setTimeout(listo, ${ms}))`;
/** Un clic en una butaca, como el del mouse */
const clic = (id) => `butacas.get('${id}').dispatchEvent(new MouseEvent('click', { bubbles: true }))`;
/** Toma el candado de una butaca «desde otra pestaña»; devuelve la función que lo suelta */
const deOtraPestana = (id) => `await new Promise((tomado) => navigator.locks.request('butaca:${id}', { ifAvailable: true },
  () => new Promise((suelta) => tomado(suelta))))`;

export const pruebas = [
  {
    paso: 1,
    que: 'los datos de la sala, los formatos y crearSvg() con su espacio de nombres',
    codigo: `(() => {
      const circulo = crearSvg('circle', { r: 3 });
      return JSON.stringify(partes('F12')) === '{"fila":"F","num":12}' && zonaDe('E').precio === 90 && zonaDe('J').precio === 60
        && esButaca('J16') && esButaca('A1') && !esButaca('K1') && !esButaca('A0') && !esButaca('A17') && !esButaca(7)
        && /^S\\/\\s90\\.00$/.test(soles(90)) && reloj(272) === '4:32' && reloj(5) === '0:05'
        && cuantos(1, 'butaca', 'butacas') === '1 butaca' && formatoLista.format(['F7', 'F8']) === 'F7 y F8'
        && circulo.namespaceURI === 'http://www.w3.org/2000/svg' && circulo.getAttribute('r') === '3'
        && /Filas A–D/.test(precios.textContent) && VENDIDAS_INICIALES.length === 73;
    })()`,
  },
  {
    paso: 2,
    que: 'el plano tiene 160 butacas en filas curvas, con un pasillo y una sola en el orden del Tab',
    codigo: `(() => {
      const f7 = butacas.get('F7');
      const x = (num) => posicion(0, num).x;
      return plano.querySelectorAll('.butaca').length === 160 && butacas.size === 160 && plano.querySelectorAll('text').length === 20
        && f7.getAttribute('role') === 'checkbox' && /^Fila F, butaca 7, S\\/\\s90\\.00$/.test(f7.getAttribute('aria-label'))
        && plano.querySelectorAll('[tabindex="0"]').length === 1 && butacas.get('A1').getAttribute('tabindex') === '0'
        && posicion(0, 1).y > posicion(0, 8).y && (x(9) - x(8)) > (x(8) - x(7)) * 2;
    })()`,
  },
  {
    paso: 3,
    que: 'estadoDe() y pintarPlano(): vendida, tuya, en otra pestaña o libre',
    codigo: `(() => {
      const antes = estadoDe('A1') === 'vendida' && estadoDe('F7') === 'libre';
      estado.mias.set('F7', { hasta: Date.now() + 60000 });
      estado.otras.add('F9');
      pintarPlano();
      const f7 = butacas.get('F7');
      const ok = f7.dataset.estado === 'mia' && f7.getAttribute('aria-checked') === 'true'
        && butacas.get('F9').dataset.estado === 'otra' && butacas.get('F9').getAttribute('aria-disabled') === 'true'
        && butacas.get('A1').dataset.estado === 'vendida' && /Quedan 85 butacas libres, 1 elegida en otra pestaña/.test(contador.textContent);
      estado.mias.clear();
      estado.otras.clear();
      pintarPlano();
      return antes && ok && butacas.get('F7').dataset.estado === 'libre';
    })()`,
  },
  {
    paso: 4,
    que: 'un clic elige o suelta una butaca; las flechas y Enter también; hasta 6 por reserva',
    codigo: `(async () => {
      ${clic('F7')};
      ${respirar()};
      const elegida = estado.mias.has('F7') && butacas.get('F7').dataset.estado === 'mia' && estado.mias.get('F7').hasta > Date.now();
      ${clic('A1')};
      ${respirar()};
      const vendida = /vendida/.test(aviso.textContent) && !estado.mias.has('A1');
      butacas.get('F7').focus();
      butacas.get('F7').dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      const movio = document.activeElement === butacas.get('F8') && butacas.get('F8').getAttribute('tabindex') === '0' && butacas.get('F7').getAttribute('tabindex') === '-1';
      butacas.get('F8').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      ${respirar()};
      const conEnter = estado.mias.has('F8');
      for (const id of ['G1', 'G2', 'G4', 'G5']) ${clic('${id}').replace("'${id}'", 'id')};
      ${respirar()};
      ${clic('G8')};
      ${respirar()};
      const maximo = estado.mias.size === 6 && !estado.mias.has('G8') && /hasta 6/.test(aviso.textContent);
      for (const id of [...estado.mias.keys()]) await alternar(id);
      return elegida && vendida && movio && conEnter && maximo && estado.mias.size === 0;
    })()`,
  },
  {
    paso: 5,
    que: 'cada butaca elegida se imprime como un boleto, en orden de sala, con el total',
    codigo: `(async () => {
      await alternar('F8');
      await alternar('F7');
      const ids = [...pila.children].map((b) => b.dataset.id).join();
      const primero = pila.firstElementChild;
      const ok = ids === 'F7,F8' && primero.querySelector('[data-num]').textContent === '7' && primero.querySelector('[data-precio]').textContent === '90'
        && /S\\/\\s180\\.00/.test(total.textContent) && /Reservar 2 boletos/.test(reservarBoton.textContent) && !reservarBoton.disabled && vacio.hidden;
      const mismo = boletos.get('F7');
      await alternar('B4');
      const reusa = boletos.get('F7') === mismo && pila.firstElementChild.dataset.id === 'B4';
      await alternar('B4'); await alternar('F7'); await alternar('F8');
      return ok && reusa && pila.children.length === 0 && !vacio.hidden && reservarBoton.disabled
        && enOrden(['F12', 'B3', 'F7']).join() === 'B3,F7,F12';
    })()`,
  },
  {
    paso: 6,
    que: 'apartar() toma un candado con Web Locks, y si lo tiene otra pestaña, el boleto sale roto',
    codigo: `(async () => {
      const primera = await apartar('C9');
      const segunda = await apartar('C9');
      await soltar('C9');
      const otraVez = await apartar('C9');
      await soltar('C9');
      const suelta = ${deOtraPestana('G2')};
      await alternar('G2');
      const perdio = !estado.mias.has('G2') && estado.otras.has('G2') && pila.querySelector('.roto')?.dataset.id === 'G2'
        && /otra pestaña/.test(aviso.textContent);
      suelta();
      ${respirar()};
      const libre = await apartar('G2');
      await soltar('G2');
      estado.otras.clear();
      return primera && !segunda && otraVez && perdio && libre;
    })()`,
  },
  {
    paso: 7,
    que: 'refrescar() ve con locks.query() las butacas que tienen las otras pestañas',
    codigo: `(async () => {
      const suelta = ${deOtraPestana('H5')};
      await alternar('H6');
      await refrescar();
      const ve = estado.otras.has('H5') && !estado.otras.has('H6') && butacas.get('H5').dataset.estado === 'otra';
      suelta();
      ${respirar()};
      await refrescar();
      const libre = !estado.otras.has('H5') && butacas.get('H5').dataset.estado === 'libre';
      await alternar('H6');
      return ve && libre && estado.mias.size === 0;
    })()`,
  },
  {
    paso: 8,
    que: 'BroadcastChannel avisa a las otras pestañas, y al recibir un aviso esta se refresca',
    codigo: `(async () => {
      const recibidos = [];
      const oido = new BroadcastChannel('teatro-del-malecon');
      oido.onmessage = (evento) => recibidos.push(evento.data.tipo);
      await alternar('J3');
      ${respirar(150)};
      const avisa = recibidos.includes('cambio');
      const suelta = ${deOtraPestana('J5')};
      oido.postMessage({ tipo: 'cambio' });
      ${respirar(200)};
      const escucha = estado.otras.has('J5');
      suelta();
      await alternar('J3');
      oido.close();
      ${respirar()};
      await refrescar();
      return canal instanceof BroadcastChannel && avisa && escucha && !estado.otras.has('J5');
    })()`,
  },
  {
    paso: 9,
    que: 'cada boleto cuenta sus 5 minutos, y al vencer la butaca se suelta sola',
    codigo: `(async () => {
      await alternar('E3');
      estado.mias.get('E3').hasta = Date.now() + 30000;
      pintarTiempos();
      const boleto = boletos.get('E3');
      const cuenta = /^0:(30|29)$/.test(boleto.querySelector('[data-tiempo] span').textContent) && boleto.classList.contains('apurado');
      estado.mias.get('E3').hasta = Date.now() - 1;
      await vencer();
      const vencio = !estado.mias.has('E3') && /soltamos E3/.test(aviso.textContent);
      const libre = await apartar('E3');
      await soltar('E3');
      return cuenta && vencio && libre;
    })()`,
  },
  {
    paso: 10,
    que: 'reservar escribe las vendidas en localStorage dentro de un candado, y los boletos quedan sellados',
    codigo: `(async () => {
      const inicio = leerVendidas().size === 73;
      await alternar('F7');
      await alternar('F8');
      await reservar();
      const guardadas = JSON.parse(localStorage.getItem(CLAVE));
      const ok = guardadas.includes('F7') && guardadas.includes('F8') && guardadas.length === 75 && estado.mias.size === 0
        && estado.reservadas.join() === 'F7,F8' && pila.querySelectorAll('.reservado').length === 2 && butacas.get('F7').dataset.estado === 'vendida';
      const libre = await apartar('F7');
      await soltar('F7');
      await alternar('G1');
      localStorage.setItem(CLAVE, JSON.stringify([...guardadas, 'G1']));
      await reservar();
      const choque = /ya no estaba libre/.test(aviso.textContent) && estado.mias.size === 0 && estadoDe('G1') === 'vendida';
      localStorage.setItem(CLAVE, '{roto');
      const rota = leerVendidas().size === 73;
      localStorage.setItem(CLAVE, '["Z9"]');
      const rara = leerVendidas().size === 73;
      localStorage.removeItem(CLAVE);
      await refrescar();
      return inicio && ok && libre && choque && rota && rara;
    })()`,
  },
  {
    paso: 11,
    que: 'abrir otra pestaña y vaciar la sala',
    codigo: `(async () => {
      const abrir = window.open;
      let abierta = null;
      window.open = (url) => { abierta = url; };
      otraPestanaBoton.click();
      window.open = abrir;
      localStorage.setItem(CLAVE, JSON.stringify([...VENDIDAS_INICIALES, 'J1']));
      await refrescar();
      const vendida = estadoDe('J1') === 'vendida';
      const confirmar = window.confirm;
      window.confirm = () => true;
      vaciarBoton.click();
      ${respirar(200)};
      window.confirm = confirmar;
      return abierta === location.href && vendida && localStorage.getItem(CLAVE) === null && estadoDe('J1') === 'libre'
        && /volvió/.test(aviso.textContent);
    })()`,
  },
];
