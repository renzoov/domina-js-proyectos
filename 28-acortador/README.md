# 28. Acortador de enlaces

![Cortito, una consola oscura de servidor: a la izquierda los enlaces cortos con su foto y sus clics; arriba a la derecha los pedidos en vivo, cada uno con su hora, su método, su ruta, su código (302 en verde, 404 en rojo) y adónde redirigió; abajo, la consulta SQL coloreada que cuenta los clics por día y su gráfico de barras](captura.png)

**Cortito** convierte un enlace larguísimo (con sus `?utm_source=…`) en uno corto, `localhost:3000/cusco`, y cuenta cuántas veces lo abrieron, cuántas personas y desde dónde. Es un **servidor de Node**, sin librerías: rutas, redirecciones, una base de datos SQLite, cookies, una sesión para el panel y los pedidos en vivo. El panel se ve como la consola del servidor, y tiene una segunda vista, el **ovillo**, que enrolla el enlace largo.

- **Nivel:** Avanzado
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/acortador](https://domina-js.pages.dev/proyectos/acortador)

## Qué vas a usar

- **`node:http`**: un servidor con rutas (`GET /:clave`, `POST /api/enlaces`), redirecciones `302` y archivos estáticos solo de la carpeta `publico/`.
- **`node:sqlite`**: tablas con claves foráneas, consultas preparadas con `?`, una transacción y un `GROUP BY` por día.
- **Cookies** `HttpOnly` y `SameSite`, una sesión para el panel y la clave comparada con `crypto.timingSafeEqual`.
- **Validar** lo que llega: el cuerpo en JSON con un tamaño máximo, los enlaces (`new URL`, solo `http` y `https`) y las claves.
- Encabezados de seguridad: **CSP**, `nosniff`, `Referrer-Policy`.
- **Server-Sent Events** (`EventSource`) para ver los pedidos en vivo, un gráfico de barras en **SVG** con `ResizeObserver`, y `<dialog>`.
- `node --env-file`, `node --watch` y las pruebas con **`node:test`**.

## Cómo abrirlo

Necesitas [Node](https://nodejs.org) 22.13 o más nuevo. En una terminal, dentro de `final/` (o de `inicial/`, si sigues la guía):

```sh
npm run dev
```

Abre http://localhost:3000. La clave del panel está en el archivo `.env`. No hay que instalar nada: Cortito no usa librerías.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos: Wikimedia Commons, con licencias Creative Commons (autor y enlace de cada una en `final/publico/fotos/CREDITOS.md`).
- Fuentes: [Inter](https://github.com/rsms/inter) y [JetBrains Mono](https://github.com/JetBrains/JetBrainsMono), con licencia SIL Open Font License 1.1 (ver `final/publico/fuentes/`).
