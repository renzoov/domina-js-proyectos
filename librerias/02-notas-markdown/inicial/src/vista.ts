// vista.ts: lo que se ve. La lista de notas, la página en la compu y en el teléfono, el informe
// de lo que se quitó, el aviso del robo y el código de la página. Recibe datos y dibuja: lo que
// decide está en notas.ts y en convertir.ts.

// PASO 6: la página en la compu y en el teléfono
// El HTML de la nota entra con innerHTML: es la única forma de que el navegador lo lea como
// etiquetas. Por eso tiene que llegar limpio, y armar() es quien lo limpia. Todo lo demás (los
// títulos de la lista, por ejemplo) entra con textContent, que nunca se lee como HTML.
// La misma página se dibuja dos veces. No hay dos diseños: el CSS usa consultas de contenedor
// (@container), que miran el ancho de la pantalla de cada aparato, no el de la ventana.

// Tu código va aquí

// FIN PASO 6


// PASO 7: el informe y las marcas en la página
// El informe de abajo a la izquierda cambia con el modo:
//   - con DOMPurify, verde: qué quitó, con el código que traía;
//   - solo con marked, rojo: lo mismo, pero eso llegó a la página sin revisar;
//   - con tu parser, azul: sus avisos, y lo que la nota trae y él no entiende.
// En la página, cada elemento con data-quitado (lo marcó el gancho del paso 4) recibe al lado una
// etiqueta verde con lo que perdió. Todo se arma con createElement y textContent: el código que
// traía la nota se muestra como texto, nunca como HTML.

// Tu código va aquí

// FIN PASO 7


// PASO 8: el aviso del robo
// Solo con marked, el onerror de la nota trampa llama a robar(document.cookie), y eso corre en
// tu página, con tus permisos. Un ataque de verdad mandaría la cookie a otro servidor con fetch;
// aquí robar() solo la muestra. pintarRobo() dice qué leyó y cuántas veces corrió: cada vez que
// la página se vuelve a dibujar, la imagen rota se crea de nuevo y su onerror corre otra vez.

// Tu código va aquí

// FIN PASO 8


// PASO 10: ver el código de la página
// «Ver el código» cambia la pantalla de la compu por el HTML que le llegó, con colores, como el
// «Ver código fuente» del navegador. Con DOMPurify se ven en verde los data-quitado; solo con
// marked, en rojo, los on… y los javascript: que llegaron enteros. marked junta todo en pocas
// líneas: antes de colorear, se pone cada etiqueta de bloque en su propia línea.

// Tu código va aquí

// FIN PASO 10
