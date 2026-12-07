// convertir.ts: de Markdown a una página. marked convierte el texto en HTML, DOMPurify le quita lo
// peligroso, y armar() junta todo según cómo se pidió: con las dos, solo con marked, o con tu
// parser del proyecto 18. Las pruebas corren en Node, con jsdom haciendo de navegador.

// PASO 2: de Markdown a HTML, con marked
// marked.parse() recibe el Markdown y devuelve el HTML como texto. Con gfm (el Markdown de GitHub,
// que viene prendido) entiende también tablas, casillas «- [x]», ~~tachado~~ y direcciones sueltas.
// Lo que marked no hace es revisar: el HTML escrito a mano dentro del Markdown pasa tal cual, con
// su onerror y su «javascript:». Es a propósito: marked solo convierte. Limpiar es otro trabajo.
// async: false le dice que no hay extensiones que esperar, y TypeScript sabe que devuelve un string.

// Tu código va aquí

// FIN PASO 2


// PASO 3: limpiar el HTML con DOMPurify
// DOMPurify.sanitize() lee el HTML con el mismo lector del navegador, recorre cada etiqueta y cada
// atributo, y saca los que pueden correr código: <script>, los on… (onerror, onclick), y los href
// que empiezan con «javascript:». Todo lo demás llega igual: títulos, tablas, fotos, enlaces.
// Después de cada limpieza, DOMPurify.removed dice qué sacó: una etiqueta entera ({ element }) o
// un atributo ({ attribute, from }). quitadoDe() lo pasa a algo que se puede mostrar.

// Tu código va aquí

// FIN PASO 3


// PASO 4: los ganchos de DOMPurify
// Un gancho (hook) es una función que DOMPurify llama en un momento de la limpieza.
// «afterSanitizeAttributes» corre al terminar con los atributos de cada elemento, y sirve para dos cosas:
//   - marcar dónde quitó algo: los atributos que sacó de este elemento ya están en DOMPurify.removed,
//     con from igual al elemento. data-quitado guarda sus nombres, y la página dibuja ahí un aviso;
//   - que los enlaces a otros sitios se abran en otra pestaña, con rel="noopener noreferrer", para
//     que esa página no pueda tocar la tuya con window.opener.
// Lo que agrega un gancho después de limpiar ya no se revisa: por eso solo agrega valores fijos o
// nombres de atributos, nunca algo que venga de la nota.

// Tu código va aquí

// FIN PASO 4


// PASO 5: tres formas de armar la página
// armar() es lo único que usa la pantalla. Según el modo:
//   - «seguro»: marked y después DOMPurify. Lo que hace cualquier app de verdad;
//   - «marked»: solo marked. El HTML de la nota llega entero a la página, con su ataque;
//   - «propio»: tu parser del proyecto 18, que no deja pasar HTML pero entiende menos Markdown.
// noEntiende() busca en el texto lo que marked convierte y tu parser no, para mostrar la diferencia.

// Tu código va aquí

// FIN PASO 5
