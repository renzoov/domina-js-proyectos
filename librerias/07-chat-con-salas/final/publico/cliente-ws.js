// cliente-ws.js: la conexión de una pestaña con el servidor, con el WebSocket del navegador (sin librerías).
// La página (app.js, ya hecha) lo usa así:
//   const conexion = conectar({ nombre: 'Ana', alRecibir, alCambiar });
//   conexion.entrar('general');            conexion.enviar('general', 'hola');
//   conexion.cortar();  (como si se cayera el wifi)   conexion.cerrar();  (a propósito: no vuelve)
// alRecibir(dato) recibe lo que manda el servidor ({ tipo: 'mensaje', … }, { tipo: 'salas', … }, …).
// alCambiar(estado, detalle) avisa: 'conectando', 'conectado', 'desconectado' o 'reconectando'.
// cliente-io.js (el paso 10) hace lo mismo con Socket.IO: app.js no sabe cuál de los dos usa.

const URL_WS = `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;

// PASO 6: Conectarse, mandar y recibir
// new WebSocket(url) abre la conexión; sus eventos son open, message, close y error.
// Por el cable solo viaja texto: JSON.stringify() al mandar, JSON.parse() al recibir.
// send() con la conexión cerrada (o todavía abriéndose) no se puede: enviar() devuelve false y la
// página avisa que no se mandó. entrar() sí recuerda la sala: se pide en cuanto la conexión se abre.
// cortar() cierra el socket sin decir que es a propósito: por ahora queda desconectado.
export function conectar({ nombre, alRecibir, alCambiar }) {
  let ws = null;
  let sala = null;
  let intento = 0; // PASO 7
  let aProposito = false; // PASO 7
  let reloj = null; // PASO 7

  function mandar(dato) {
    if (ws?.readyState !== WebSocket.OPEN) return false;
    ws.send(JSON.stringify(dato));
    return true;
  }

  function abrir() {
    alCambiar('conectando');
    ws = new WebSocket(URL_WS);
    ws.addEventListener('open', () => {
      intento = 0; // PASO 7
      alCambiar('conectado');
      if (sala) mandar({ tipo: 'entrar', nombre, sala });
    });
    ws.addEventListener('message', (evento) => {
      try {
        alRecibir(JSON.parse(evento.data));
      } catch {
        // Lo que no es JSON no es del servidor: se ignora
      }
    });
    ws.addEventListener('close', (evento) => {
      alCambiar('desconectado', { codigo: evento.code });
      if (aProposito) return; // PASO 7
      const ms = espera(intento++); // PASO 7
      alCambiar('reconectando', { intento, ms }); // PASO 7
      reloj = setTimeout(abrir, ms); // PASO 7
    });
  }

  abrir();
  return {
    entrar(nueva) {
      sala = nueva;
      mandar({ tipo: 'entrar', nombre, sala });
    },
    enviar: (salaDelMensaje, texto) => mandar({ tipo: 'mensaje', sala: salaDelMensaje, texto }),
    cortar: () => ws.close(),
    cerrar() {
      aProposito = true; // PASO 7
      clearTimeout(reloj); // PASO 7
      ws.close(1000, 'chau');
    },
  };
}
// FIN PASO 6

// PASO 7: Volver solo
// Cuando la conexión se cae (el wifi, el servidor que se reinicia con --watch), la página vuelve a
// intentar. Pero no enseguida, ni todas a la vez: si el servidor se cayó, mil pestañas golpeando
// cada 100 ms no lo dejan levantarse. Cada intento espera el doble que el anterior (1 s, 2 s, 4 s…,
// hasta 30 s) y un poco de azar (hasta un 30 % más), para que no vuelvan todas en el mismo instante.
// Al abrir de nuevo, el contador vuelve a 0 y la página entra otra vez a su sala (eso ya lo hace «open»).
// Lo que se cierra a propósito (cerrar()) no vuelve. Además de este bloque, agrega en conectar()
// las líneas marcadas: el contador, la marca de «a propósito», el reloj y el reintento al cerrar.
export function espera(intento) {
  const base = Math.min(1000 * 2 ** intento, 30_000);
  return Math.round(base + Math.random() * base * 0.3);
}
// FIN PASO 7
