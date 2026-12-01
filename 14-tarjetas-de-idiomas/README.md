# 14. Tarjetas de idiomas con voz

![Karaoke: la palabra «the beach» pintada en rosa y cian sobre la foto de una playa, con su pronunciación, los botones Escuchar y Cantarla y, arriba a la derecha, las cinco cajas de repaso](captura.png)

Vocabulario con **repetición espaciada**, como en un karaoke. La foto de cada tarjeta va de fondo y la palabra empieza borrosa: primero intentas decirla de memoria. Si la aplicación te **escucha** decirla bien, la tarjeta sube de caja y vuelve más tarde. Si no la sabías, la aplicación te la **pronuncia**, y la palabra se pinta letra por letra mientras suena.

Por dentro, el mazo es un objeto **iterable** y cada sesión es un **generador**, que da una tarjeta, espera tu respuesta y manda al final de la cola las que fallas. Las cinco cajas de Leitner calculan cuándo vuelve cada tarjeta con **Temporal**, y todo se guarda en **IndexedDB**.

- **Nivel:** Intermedio
- **Guía paso a paso:** [domina-js.pages.dev/proyectos/tarjetas-de-idiomas](https://domina-js.pages.dev/proyectos/tarjetas-de-idiomas)
- **Demo:** [pruébalo en el navegador](https://domina-js-proyectos.pages.dev/14-tarjetas-de-idiomas/final/)

## Qué vas a usar

Clases con campos privados, `Symbol.iterator` y `Symbol.toStringTag`, generadores (`yield`, `yield*`, `next(valor)` y `return`), los métodos de los iteradores (`map`, `filter`, `reduce`), `Temporal.PlainDate` con Date como plan B, `Intl.RelativeTimeFormat`, `Intl.Collator`, `speechSynthesis` y `SpeechRecognition` (con plan B), IndexedDB, archivos con `File.text()` y expresiones regulares para leer CSV.

## Cómo abrirlo

Abre `index.html` con doble clic. Las fotos, las fuentes y las voces de tu sistema funcionan sin internet. Reconocer lo que dices («Cantarla») funciona en Chrome, Edge y Safari, y en Chrome necesita internet. Brave lo trae apagado. Sin eso, la aplicación te deja contestar con «La sabía» y «No la sabía».

Para probar a importar un mazo, usa `final/datos/frances.csv`.

## Carpetas

- `inicial/`: el punto de partida para seguir la guía.
- `final/`: el proyecto terminado.

## Créditos

- Fotos: Wikimedia Commons, con licencias Creative Commons (autor y enlace de cada una en `final/fotos/CREDITOS.md`).
- Fuentes: [Bungee](https://github.com/djrrb/Bungee) y [Rubik](https://github.com/googlefonts/rubik), con licencia SIL Open Font License 1.1 (ver `final/fuentes/OFL.txt`).
