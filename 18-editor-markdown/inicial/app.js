// ─────────────────────────────────────────────────────────────
// Editor de Markdown: Plano
// Proyecto 18 de domina-js: https://domina-js.pages.dev/proyectos
//
// El código va en el orden en que se construye en la guía.
// Cada parte empieza con «PASO n» y termina con «FIN PASO n».
// Una línea que termina en «// PASO n» se agrega más tarde, en ese paso,
// dentro de código que ya estaba escrito.
// ─────────────────────────────────────────────────────────────

'use strict';


// PASO 1: los documentos y los paneles
// Un documento es un id y su texto en Markdown; su nombre sale del primer
// título. Arriba, una pestaña por documento; tocarla lo abre en el editor.
// En el teléfono se ve un panel a la vez: las pestañas de abajo eligen cuál.

// Tu código va aquí

// FIN PASO 1


// PASO 2: lo que nunca debe llegar al HTML tal cual
// Todo lo que escribe la persona es texto, aunque parezca HTML. escapar()
// cambia los cinco caracteres que el navegador lee como código: así
// <script> se ve escrito, pero no corre. Y un enlace solo puede ir a http,
// https, mailto o a un archivo de la misma página: «javascript:alert()»
// también es una dirección, y correría al hacer clic.

// Tu código va aquí

// FIN PASO 2


// PASO 3: lo de adentro de una línea, con expresiones regulares
// Una sola expresión regular busca, en orden, código `así`, imágenes, enlaces,
// **negrita** y *cursiva*. matchAll() devuelve cada coincidencia con su
// posición: el texto entre coincidencias se escapa, y cada coincidencia se
// convierte en su etiqueta. El texto de un enlace o de una negrita puede
// tener más formato adentro: por eso enLinea() se llama a sí misma.

// Tu código va aquí

// FIN PASO 3


// PASO 4: los bloques y la vista previa
// El documento se lee línea por línea. Cada tipo de bloque tiene su
// «lector»: una expresión regular que reconoce cómo empieza y una función
// que lo lee entero y devuelve un nodo. El resultado es una lista de nodos,
// el árbol del documento. Cada nodo recuerda en qué líneas está.
// aHtml() convierte el árbol en HTML. El HTML pegado en el Markdown no pasa:
// se quita, y un aviso dice qué traía de peligroso.

// Tu código va aquí

// FIN PASO 4


// PASO 5: la recursión, para lo que va adentro de otra cosa
// Una cita puede tener párrafos, listas y hasta otra cita, y un ítem de
// lista puede tener otra lista adentro. En vez de un caso para cada
// combinación, el lector quita su propia marca (el «>» o la sangría) y
// le pasa esas líneas a parsear(), la misma función de siempre.

// Tu código va aquí

// FIN PASO 5


// PASO 6: el Markdown con colores
// Un textarea solo muestra texto de un color. El truco: debajo hay un <pre>
// con el mismo texto, la misma letra y el mismo tamaño, pero con colores;
// el textarea, encima, tiene el texto transparente y solo se ve su cursor.
// Al desplazar uno, se desplaza el otro. Los colores salen de las mismas
// expresiones regulares del parser.

// Tu código va aquí

// FIN PASO 6


// PASO 7: el árbol del documento, dibujado como un plano
// El árbol se pinta con la misma idea que se leyó: una función que dibuja
// una lista de nodos, y para los hijos de cada nodo se llama a sí misma.
// Arriba, cuántos nodos hay y cuántos niveles de profundidad tiene: dos
// funciones recursivas más, de una línea cada una.

// Tu código va aquí

// FIN PASO 7


// PASO 8: el árbol y el texto, conectados
// Tocar un nodo del árbol selecciona sus líneas en el editor y lo marca en
// la vista previa. Y al revés: al mover el cursor por el editor, el árbol
// marca el nodo más profundo que contiene esa línea. Las dos búsquedas
// recorren el árbol con recursión.

// Tu código va aquí

// FIN PASO 8


// PASO 9: varios documentos, guardados en localStorage
// Los documentos se guardan como JSON en localStorage, medio segundo
// después de la última tecla: así no se escribe en cada letra. «Nuevo» crea
// uno con un título para cambiar, y «Borrar» pide confirmación.

// Tu código va aquí

// FIN PASO 9


// PASO 10: exportar a un archivo HTML
// La vista previa ya es HTML seguro: se pone dentro de una página completa,
// con su título y un poco de estilo, se convierte en un Blob y se descarga
// con un <a download>, igual que en el proyecto 16.

// Tu código va aquí

// FIN PASO 10
