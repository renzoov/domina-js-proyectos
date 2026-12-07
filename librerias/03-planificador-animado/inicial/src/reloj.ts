// reloj.ts: la geometría del reloj de 24 horas. Pasa minutos a ángulos y a puntos, dibuja arcos y
// reparte las etiquetas para que no se pisen. Solo hace cuentas: Vitest lo prueba en Node.

// PASO 4: de la hora al reloj
// El reloj es un círculo de 24 horas, con las 00:00 arriba y las 12:00 abajo, que avanza como las
// agujas. Un minuto del día es un ángulo: 1440 minutos son una vuelta entera (2π). Se le resta un
// cuarto de vuelta porque, en el SVG, el ángulo 0 apunta a la derecha y no arriba.
// arco() arma el atributo «d» de un <path>: «M» va al punto de inicio y «A» dibuja el arco hasta el
// final. El cuarto número de «A» dice si es el arco largo (más de media vuelta) o el corto.
// separar() recibe las alturas de las etiquetas de un lado del reloj, ya ordenadas de arriba abajo,
// y empuja hacia abajo las que quedan muy juntas.

// Tu código va aquí

// FIN PASO 4
