# Transferencia de archivos: el proyecto terminado

Ábrelo con un servidor local, como Live Server en VS Code, y abre la misma dirección en **dos pestañas** (o dos ventanas, una al lado de la otra):

1. En la primera, toca **«Abrir una puerta»**: te da un código de 6 cifras.
2. En la segunda, escribe ese código y toca **«Unirme»**. Arriba, las dos dicen «Conectado con…». Si quieres, cambia el nombre de cada equipo en «Este equipo».
3. En cualquiera de las dos, toca **«Mandar los de ejemplo»** (o elige tus archivos, o suéltalos sobre el horario). Del otro lado aparecen en el panel «Aterrizando», con su velocidad, y con **«Guardar»** los bajas.
4. Cierra una de las pestañas a mitad de un archivo grande: lo que estaba saliendo vuelve a «Programado», y sale otra vez cuando se vuelvan a conectar.

**Entre dos equipos** (tu teléfono y tu laptop, en la misma red Wi-Fi), abre en los dos la demo publicada, que es https, y usa «¿Entre dos equipos? Con una invitación»: uno crea la invitación y se la manda al otro (por chat o por correo); el otro la pega, toca «Usar lo pegado» y devuelve la respuesta, que el primero pega también. El código de 6 cifras no sirve aquí: solo une pestañas del mismo navegador.

El código está en `app.js`, ordenado como la guía: cada parte va entre `// PASO n` y `// FIN PASO n`.

Guía paso a paso: https://domina-js.pages.dev/proyectos/transferencia-p2p
Demo: https://domina-js-proyectos.pages.dev/27-transferencia-p2p/final/

## Lo que no hace

- **Entre redes distintas** (tu teléfono con datos móviles y tu laptop en casa) no se conecta: haría falta un servidor STUN, que le dice a cada equipo cuál es su dirección pública, y a veces uno TURN, que pasa los datos cuando no hay camino directo. Al toque no usa ninguno, para que nada pase por un servidor.
- La huella se calcula con el archivo entero en memoria (`crypto.subtle` no calcula de a pedazos). Para archivos de varios GB habría que calcular una huella por trozo.
- Lo que llega vive en la memoria de la pestaña hasta que lo guardas: si la cierras, se pierde.
