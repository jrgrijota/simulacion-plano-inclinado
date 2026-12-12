// ═══════════════════════════════════════════════════════════════════
//  FÍSICA DE «PLANO INCLINADO»
//  Eje x a lo largo de la rampa, positivo rampa arriba. g = 9,8 m/s².
//  El movimiento se calcula entero al empezar (pasos de 1/600 s) y la
//  escena lo reproduce con el tiempo común (pausa, paso a paso, ritmo).
// ═══════════════════════════════════════════════════════════════════
const G = 9.8, DEG = Math.PI / 180;
const LARGO = 1.0;              // largo de la rampa (m)
const MEDIO = 0.09;             // medio largo del bloque (m)
const S_MIN = MEDIO + 0.012, S_MAX = LARGO - MEDIO - 0.012;   // topes de los dos extremos
// Superficies: μe y μd orientativos. La misteriosa se elige al abrir la página.
const MISTERIOS = [[0.55, 0.45], [0.65, 0.5], [0.5, 0.4], [0.7, 0.55], [0.6, 0.45]];
const MIST = MISTERIOS[Math.floor(Math.random() * MISTERIOS.length)];
const SUP = {
    lisa:     { nom: i18n.t("sin rozamiento"), ue: 0, ud: 0 },
    madera:   { nom: i18n.t("madera sobre madera"), ue: 0.40, ud: 0.30 },
    goma:     { nom: i18n.t("goma sobre madera"), ue: 0.80, ud: 0.60 },
    misterio: { nom: i18n.t("superficie misteriosa"), ue: MIST[0], ud: MIST[1] },
};
// Fuerzas en reposo para un ángulo (grados), una masa y una superficie
function fuerzasDe(angD, m, sup) {
    const a = angD * DEG, P = m * G, sa = Math.sin(a), ca = Math.cos(a);
    const Px = P * sa, Py = P * ca, N = Py, s = SUP[sup];
    return { a, P, sa, ca, Px, Py, N, frMax: s.ue * N, frDin: s.ud * N, ue: s.ue, ud: s.ud };
}
const anguloLimite = (sup) => Math.atan(SUP[sup].ue) / DEG;
// ¿Desliza en reposo? Con un margen para que 21,8° exacto no se cuente como arranque
const desliza = (f, Fd = 0) => Math.abs(Fd - f.Px) > f.frMax + 1e-6;

// Movimiento completo: s0 (m), v0 (m/s), Fd (fuerza del dinamómetro, rampa arriba).
// Devuelve una lista de muestras { t, s, v, a, fr } y cómo acaba.
function simular(angD, m, sup, s0, v0, Fd = 0) {
    const f = fuerzasDe(angD, m, sup), dt = 1 / 600, out = [];
    let t = 0, s = s0, v = v0, fin = null, tParada = null, sParada = null, sMax = s0, quieto = 0;
    const frEn = (v) => v > 1e-9 ? -f.frDin : v < -1e-9 ? f.frDin : null;
    for (let i = 0; i < 600 * 12; i++) {
        let fr = frEn(v), a;
        if (fr === null) {             // parado: ¿lo sujeta el rozamiento estático?
            const neta = Fd - f.Px;
            if (Math.abs(neta) <= f.frMax + 1e-9) { fr = -neta; a = 0; }
            else { fr = neta > 0 ? -f.frDin : f.frDin; a = (neta + fr) / m; }
        } else a = (Fd - f.Px + fr) / m;
        if (i % 10 === 0) out.push({ t, s, v, a, fr });
        if (a === 0 && Math.abs(v) < 1e-9) { quieto++; if (quieto > 30) { fin = 'quieto'; break; } } else quieto = 0;
        const v2 = v + a * dt;
        if (v > 1e-9 && v2 <= 0) {      // se para al subir
            const tt = v / -a; s += v * tt + a * tt * tt / 2; t += tt; v = 0;
            tParada = t; sParada = s;
            continue;
        }
        if (v < -1e-9 && v2 >= 0) { const tt = -v / a; s += v * tt + a * tt * tt / 2; t += tt; v = 0; continue; }
        s += v * dt + a * dt * dt / 2; v = v2; t += dt;
        sMax = Math.max(sMax, s);
        if (s >= S_MAX) { s = S_MAX; out.push({ t, s, v: 0, a: 0, fr }); fin = 'arriba'; v = 0; break; }
        if (s <= S_MIN) { s = S_MIN; out.push({ t, s, v: 0, a: 0, fr }); fin = 'abajo'; v = 0; break; }
    }
    if (!fin) fin = 'tiempo';
    const ult = out[out.length - 1];
    if (ult.t < t) out.push({ t, s, v, a: 0, fr: ult.fr });
    return { f, m, out, fin, T: t, tParada, sParada, sMax, Fd, v0, s0 };
}
// Muestra interpolada en el instante t
function muestra(mov, t) {
    const o = mov.out;
    if (t <= 0) return o[0];
    if (t >= mov.T) return o[o.length - 1];
    let lo = 0, hi = o.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (o[mid].t <= t) lo = mid; else hi = mid; }
    const A = o[lo], B = o[hi], k = (t - A.t) / Math.max(1e-9, B.t - A.t);
    return { t, s: A.s + (B.s - A.s) * k, v: A.v + (B.v - A.v) * k, a: A.a, fr: A.fr };
}
