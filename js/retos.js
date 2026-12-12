// RETOS de «Plano inclinado». Lo común está en js/retos-comun.js (crearRetos).
// Aquí solo van los retos; las condiciones que los cumplen están en js/escena.js. Sin álbum.
const RETOS_ESCENA = crearRetos({
    clave: 'simulaciencia-plano-inclinado-retos',
    retos: [
        { id: 'limites', txt: 'Comprueba los dos casos límite: a qué ángulo Px vale 0 y a cuál vale todo el peso.', pista: 'Lleva la rampa a 0° y luego a 90°.', n: 2 },
        { id: 'mitad', txt: 'Encuentra el ángulo al que la normal vale la mitad del peso.', pista: 'Mira la fila N del panel. ¿Qué coseno vale 0,5?' },
        { id: 'porque', txt: 'Mira por qué el ángulo del triángulo del peso también es α.', pista: 'Pulsa «Ver por qué es α» en la tarjeta de los triángulos.' },
        { id: 'limite', txt: 'Mide el ángulo límite de la madera inclinando la rampa despacio.', pista: 'En «¿Cuándo desliza?», con madera, pulsa «Inclinar despacio».' },
        { id: 'misterio', txt: 'Mide el μe de la superficie misteriosa.', pista: 'En «¿Cuándo desliza?», elige la superficie misteriosa. μe = tan α en el ángulo límite.' },
        { id: 'goma', txt: 'Lanza el bloque de goma rampa arriba a 30°: ¿vuelve a bajar? Predícelo y compruébalo.', pista: 'Compara tan 30° con μe = 0,80.' },
        { id: 'constante', txt: 'Sube el bloque de madera a velocidad constante con el dinamómetro.', pista: 'En «Subir y bajar», la fuerza tiene que igualar a Px + μd · N.' },
        { id: 'final', txt: 'Lanza el bloque para que se pare justo al final de la rampa, a menos de 3 cm.', pista: 'Con poca velocidad no llega; con mucha, choca con el tope.' },
    ],
    progreso: (r, d) => r.id === 'limites' ? ((d.hechos.lim0 ? 0.5 : 0) + (d.hechos.lim90 ? 0.5 : 0)) : (d.hechos[r.id] ? 1 : 0),
});
