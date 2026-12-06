// Markdown a HTML, sin librerías: lo justo para los posts de un blog.
// Lo usa tinta.js, en cada hilo (worker_threads). No toca archivos: recibe texto y devuelve texto.
//
//   ## Título          → <h2>
//   párrafo            → <p>          (las líneas seguidas son un solo párrafo)
//   - uno / 1. uno     → <ul> / <ol>
//   > cita             → <blockquote>
//   ```js … ```        → <pre><code>
//   ---                → <hr>
//   ![foto](x.jpg "pie") sola en su párrafo → <figure>
//   **negrita**, *cursiva*, `código` y [enlaces](https://…) dentro del texto

// PASO 3: dentro del texto
// Primero se escapa todo: así un «<script>» escrito en el post se ve tal cual, y no se ejecuta. Después
// se buscan los patrones de Markdown. Lo que va entre comillas invertidas se aparta antes, para que
// adentro no cambie nada: `**esto**` se ve con sus asteriscos.

// Tu código va aquí

// FIN PASO 3


// PASO 4: los bloques
// Se recorre el texto línea por línea. Cada línea dice qué bloque empieza (un título, una lista, una
// cita…) o si sigue el que estaba abierto. Lo de adentro de cada bloque lo convierte enLinea(), del paso 3.

// Tu código va aquí

// FIN PASO 4
