# Acortador de enlaces: el proyecto terminado

Cortito es un **servidor**: no se abre con doble clic ni con Live Server. Necesitas Node 22.13 o más nuevo (`node --version` te lo dice). En una terminal, dentro de esta carpeta:

```sh
npm run dev
```

No hay nada que instalar: no usa librerías. Abre http://localhost:3000 y entra con la clave que está en el archivo `.env` (`CLAVE_PANEL`). Después:

1. Abre http://localhost:3000/cusco en otra pestaña: te lleva a Wikipedia, y en el panel aparece el pedido en vivo, con su `302`, y el contador de `/cusco` sube.
2. Toca **«+ nuevo»**, pega un enlace largo y elige su clave (o déjala vacía y sale una al azar).
3. Elige un enlace de la lista para ver sus clics por día, la consulta SQL que los cuenta y de dónde vinieron.
4. Toca **«Ver como ovillo»**: la misma información, enrollada.

Las pruebas se corren con `npm test`. Los enlaces se guardan en `enlaces.db` (SQLite): bórralo para volver a los de ejemplo.

El servidor está en `servidor.js` y el panel en `publico/app.js`, ordenados como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/acortador

## Lo que no hace

- **No está publicado en internet.** Corre en tu computadora: los enlaces cortos solo sirven en ella. Para que sirvan para todos haría falta un hosting que corra Node (y un dominio corto), y cambiar la clave del `.env`.
- Las sesiones viven en la memoria del servidor: si lo reinicias, hay que volver a entrar.
- Cuenta personas con una cookie: alguien que borra sus cookies, o abre el enlace en otro navegador, cuenta como otra persona.
