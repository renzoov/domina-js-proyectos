// esquemas.js: cómo tiene que ser lo que llega por el WebSocket. Lo que manda una página puede ser
// cualquier cosa (un JSON roto, una sala que no existe, 5000 caracteres, un número): el servidor no
// confía en nada hasta que Zod lo revisa.
import { z } from 'zod';

// PASO 2: Los esquemas, con Zod
// Un esquema describe la forma de un dato: z.object() con un esquema por campo. Las salas son una
// lista cerrada (z.enum): una sala mal escrita no crea una sala nueva, es un error.
// Cada regla lleva su mensaje en castellano ({ error: … }): es lo que verá quien mandó el mensaje.
// .trim() limpia los espacios de las puntas ANTES de medir: «   » queda vacío y no pasa.
// revisar() usa safeParse(), que no lanza un error: devuelve { success, data } o { success, error }.
// Los errores (error.issues) traen el camino del campo (path) y el mensaje; revisar() los deja como
// una lista simple, { campo, mensaje }, para mandársela a la página.

// Tu código va aquí

// FIN PASO 2
