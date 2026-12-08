# API de pedidos para la tienda: el proyecto terminado

**Todo o nada**: la API de pedidos de la Ferretería Don Lucho, la tienda del proyecto 5. **Drizzle** describe las tablas en `esquema.js`, arma las migraciones con drizzle-kit y escribe las consultas. El carrito se vuelve pedido dentro de una **transacción**: si falta una pieza, no se descuenta ninguna. **argon2** guarda las contraseñas, **jose** firma los tokens JWT y **Zod** revisa lo que llega. Las rutas las atiende `node:http` y, desde el paso 10, Express. Necesitas Node 22.13 o más nuevo (`node --version` te lo dice). Dentro de esta carpeta:

```sh
npm install                # una sola vez: baja Drizzle, argon2, jose, Zod, Express y better-sqlite3
npx drizzle-kit migrate    # crea tienda.db y le aplica las 3 migraciones de drizzle/
node semilla.js            # los 40 productos y 3 cuentas de prueba
npm run dev                # el servidor en http://localhost:3000
```

Para probarlo:

1. Abre http://localhost:3000. A la izquierda está el catálogo, de 8 en 8, con el stock de cada producto.
2. Entra como `ana@correo.pe`. Todas las cuentas de prueba tienen la contraseña `tornillo-flojo`. O crea una cuenta tuya.
3. Agrega cosas al carrito y paga. En el tubo del centro aparece, una por una, cada sentencia que corrió SQLite: `BEGIN IMMEDIATE`, un `update` por producto que descuenta el stock, el pedido, sus líneas y `COMMIT`. A la derecha se ilumina la parte de la ruta que la mandó.
4. Pon un martillo en el carrito y después más taladros de los que hay (quedan 2): el martillo que ya se había descontado vuelve a su número, todo se tacha y la API contesta 409 con `ROLLBACK`.
5. Usa los botones de «Probar»: una cantidad negativa y un precio inventado los ataja Zod antes de tocar la base, y un token tocado lo rechaza jose.
6. «Dos a la vez por el último» manda dos pedidos al mismo tiempo por todo lo que queda de un producto: uno se lo lleva y el otro recibe 409.
7. En «A la API le llega» está cada petición, con sus milisegundos (argon2 tarda a propósito) y quién la atendió: `node:http` o Express.

Para empezar de cero, borra `tienda.db` y corre de nuevo `npx drizzle-kit migrate` y `node semilla.js`.

El código está ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`, en `esquema.js`, `semilla.js` y `servidor.js`. Ya están hechos `db.js` (la conexión), `registro.js` (lo que la página muestra de cada petición), `productos.js` (los datos), `drizzle.config.js` y la página (`publico/`).

Guía paso a paso: https://domina-js.pages.dev/librerias/api-de-pedidos

## Lo que no hace

- Cualquier cuenta compra: no hay administrador que cambie precios ni stock.
- Los tokens no se pueden anular antes de que venzan (15 minutos). Salir solo hace que la página olvide el suyo.
- No hay límite de intentos al entrar, ni cambio de contraseña.
- La página guarda el token en localStorage: un script ajeno que corriera en la página podría leerlo. La cookie HttpOnly del proyecto 8 no tiene ese problema.
- No hay pagos de verdad: pagar es guardar el pedido.
