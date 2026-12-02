// El ejemplo con que abre el editor: un diario de viaje de 24 segundos (video/diario-sur.webm)
// con sus subtítulos. El 4 y el 5 se pisan a propósito, para que veas cómo avisa el editor.
// Los picos son el volumen del sonido, 50 por segundo, de 0 a 35 (cada uno, una letra en base 36):
// así la onda se dibuja aunque abras la página con doble clic, sin leer el archivo del video.

const EJEMPLO = {
  nombre: 'diario-sur.webm',
  duracion: 24,
  subtitulos: [
    [1.2, 3.8, 'Empezamos el viaje en la Plaza de Armas del Cusco.'],
    [4.1, 6.9, 'A 3.400 metros, hasta subir una escalera cansa.'],
    [7.3, 9.6, '<i>Dicen que el mate de coca lo arregla todo.</i>'],
    [10.0, 12.4, 'Dos días después, Machu Picchu al amanecer.'],
    [12.2, 14.9, '¡Llegamos antes que la neblina, <b>por fin</b>!'],
    [15.5, 18.0, 'En Arequipa, todo está hecho de sillar blanco.'],
    [18.6, 21.2, 'Y terminamos en Huacachina, entre las dunas.'],
  ],
  picos: '000000101111222112212322233234535443363545646424544442447554447akiikih76fllllmkb54348amkla8ctuuuvtvc3eijhjg8434567pttxtc6amkllmof55444379llnnnnb8dlpnjb6454577mlqnn95nssrsssb64446545554436445455535455633465358bijilkb96kllmope8alnmkd74578imokmln84ejkiijb7453479rtsusts97hghijic5446535qonoqqqrd8krvuvuwug96hfhgb7mvxwzb45444446pqool86vzyyxe43445544545535443545564344434434donmnl77noopg77khjjhii944456mnklold58gfeffgc77ihgjfhhe87vwyvxxj84634435lopqpssqb7clkloc444677imnlma4ajiib855454535445454645545443645554cijhhhiia4chhhge746455hfghid78ggghd79pppoqp8644467gnkklh88jjjk969khjijd4gonnoj73357cjlkmnmoe8euwwvkb543554544a9jhighha68nqporppe79hhg953453344dmkoom98fkilkkh856463elmkf87tutwywd6lsurqqo955478jjklkjib8psvwvyia6opmpl99gnnnqpra455453446565634444445555545655434534356446545354554dgighgb56imkkmlb49kjjkhjk976434469hjjib6popnrrsb754458ostvrsb8hihijijh97333367ckjlmk84mnooooog94464388nrutttuvj94747744435435453633542344535545544636546445ellik74kkkjihkja46567nlppr63flmmlnlc95467suvstsb7gmmmo98inlnonga8kklnlmmb6444385bmlonj76quvwuxyvc9drsrtf64356hoqqpe6cnonpmf735743634334455453436744545444544566445334345436657654645457535663555445354437565543556444534425434553333323523332223222222121221111111000000000',
};
