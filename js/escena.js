// ═══════════════════════════════════════════════════════════════════
//  ESCENA DE «PLANO INCLINADO» (plantilla v1.1)
//  Común: js/escena-comun.js, js/arranque-comun.js, js/dibujo-comun.js, js/retos-comun.js.
//  Física: js/fisica.js. Dibujos del boceto aprobado: js/dibujo.js. Retos: js/retos.js.
//
//  Retícula del boceto (1330 × 680):
//  Fila 1 (y 0–432): la rampa (protagonista) · dos triángulos semejantes
//  (o «A lo largo de la rampa» en el modo 3) · panel de estado.
//  Fila 2 (y 448–680): mandos (HTML sobre el lienzo) · gráfica en papel.
//  Móvil: una columna de 370: rampa → mandos → panel → triángulos → gráfica.
//
//  Gesto principal en los tres modos: arrastrar el extremo alto de la rampa.
//  Las fuerzas van a escala fija aunque la vista se aleje al empinarse.
// ═══════════════════════════════════════════════════════════════════
let CV_W = 1330, CV_H = 680;       // usados por arranque-comun.js
let ESC_MOVIL = null;
let LAY = null;

const MODOS = ['descomponer', 'desliza', 'subir'];
const S_REPOSO = { descomponer: 0.5, desliza: 0.55, subir: 0.3 };
const S = {
    modo: 'descomponer', sup: 'goma', ang: 30, m: 2, v0: 2.5, Fd: 0,
    desc: true, ejes: 'inc',
    mov: null,            // { sim, t, hecho } movimiento en curso o acabado
    inclinando: false,    // «Inclinar despacio» (modo 2)
    quietoT0: 0,          // «Soltar» sin que deslice: el panel lo dice
    sello: null,          // { t, sub, t0 }
    medido: {},           // superficies cuyo ángulo límite ya se ha medido
    tag: '', tagT0: 0,
    grande: false,
    arr: false, ang0: null, pista: true,
    porque: null,         // { t0 } giro de «Ver por qué es α»
    tUlt: 0,
};
const TEMA_PROPIO = {
    pizarra: { panel: '#15395a' }, dia: { panel: '#f7fbff' }, marca: { panel: '#ffffff' }, contraste: { panel: '#000000' },
};
const nomSup = () => SUP[S.sup].nom;

// ═════════ RETÍCULA ═════════
function calcularEscena() {
    const movil = esMovil(), cambia = movil !== ESC_MOVIL;
    ESC_MOVIL = movil;
    const antesH = CV_H;
    LAY = movil ? retMovil() : retEscritorio();
    if (S.grande && !movil) LAY.gra = LAY.graG;
    CV_W = LAY.W; CV_H = LAY.H;
    colocarMandos();
    return cambia || antesH !== CV_H;
}
function retEscritorio() {
    const gra = { x: 612, y: 448, w: 718, h: 232 };
    return {
        movil: false, W: 1330, H: 680,
        ram: { x: 0, y: 0, s: 1 }, tri: { x: 612, y: 0, w: 330, h: 432, dx: 0 }, pan: { x: 958, y: 0, w: 372, h: 432 },
        man: { x: 0, y: 448, w: 600, h: 232 }, gra, graN: gra, graG: { x: 0, y: 0, w: 1330, h: 680 },
    };
}
function retMovil() {
    const s = 370 / AW, hR = Math.round(AH * s);
    const yM = hR + 14, hM = 336, yP = yM + hM + 14, yT = yP + 400 + 14, yG = yT + 432 + 14;
    const gra = { x: 0, y: yG, w: 370, h: 280 };
    return {
        movil: true, W: 370, H: yG + 280,
        ram: { x: 0, y: 0, s }, tri: { x: 0, y: yT, w: 370, h: 432, dx: 20 }, pan: { x: 0, y: yP, w: 370, h: 400 },
        man: { x: 0, y: yM, w: 370, h: hM }, gra, graN: gra, graG: gra,
    };
}

// ═════════ ESTADO DERIVADO ═════════
const fAct = () => fuerzasDe(S.ang, S.m, S.sup);
const movHecho = () => S.mov && S.mov.hecho;
const enMarcha = () => S.mov && !S.mov.hecho;
// ¿Pasa del ángulo límite en reposo? (modos 1 y 2: tiembla y solo baja al soltarlo)
const tiembla = () => S.modo !== 'subir' && !S.mov && !S.inclinando && desliza(fAct());
// Posición, velocidad y rozamiento del bloque ahora mismo
function ahora() {
    const f = fAct();
    if (S.mov) {
        const q = muestra(S.mov.sim, S.mov.t);
        return { f, s: q.s, v: q.v, a: q.a, fr: q.fr, t: S.mov.t };
    }
    const s = S_REPOSO[S.modo];
    let fr = 0;
    if (S.modo === 'subir' || !tiembla()) fr = Math.min(f.Px, f.frMax);   // estático: lo que haga falta
    else fr = f.frMax;                                                     // en el límite, el máximo
    if (S.modo === 'subir') { const neta = S.Fd - f.Px; fr = Math.abs(neta) <= f.frMax ? -neta : (neta > 0 ? -f.frMax : f.frMax); }
    return { f, s, v: 0, a: 0, fr, t: 0 };
}
const escalaF = () => S.m <= 3 ? 5 : S.m <= 6 ? 2.5 : 1.25;      // unidades del lienzo por newton

// ═════════ BUCLE ═════════
function setup() {
    if (document.fonts) { document.fonts.load('600 16px Fredoka'); document.fonts.load('700 16px Fredoka'); }
    calcularEscena();
    pixelDensity(Math.min(2, window.devicePixelRatio || 1));
    const cv = createCanvas(CV_W, CV_H);
    cv.parent('canvas-container');
    cv.elt.setAttribute('role', 'img');
    cv.elt.setAttribute('aria-label', i18n.t("Escena: a la izquierda, una rampa de laboratorio con un bloque y sus fuerzas a escala (peso, normal, rozamiento y las dos componentes del peso); se inclina arrastrando su extremo alto. En el centro, dos triángulos semejantes: el de la rampa y el del peso. A la derecha, el panel con las cuentas. Abajo, los mandos y una gráfica en papel."));
    frameRate(60);
    iniciarSelectorTema();
    iniciarEventos();
    aplicarUrl();
    actualizarUI();
    fitCanvas();
    colocarMandos();
    document.addEventListener('visibilitychange', () => { if (document.hidden) noLoop(); else despertar(); });
    if (window.ResizeObserver) new ResizeObserver(() => { colocarSello(); colocarMandos(); despertar(); }).observe($('escena'));
    window.addEventListener('resize', colocarSello);
    setTimeout(colocarSello, 50);
    despertar();
}
function despertar() { S.tUlt = millis(); loop(); }
let tPrevio = null;
function draw() {
    actualizarTema(TEMA_PROPIO);
    vigilarRendimiento();
    const ahoraMs = millis(), dtReal = tPrevio == null ? 0 : Math.min(0.05, (ahoraMs - tPrevio) / 1000);
    tPrevio = ahoraMs;
    avanzar(dtReal);
    clear();
    const q = ahora();
    if (S.grande && !LAY.movil) { dibujarGrafica(q); colocarAsa(); return finFotograma(); }
    dibujarRampa(q);
    if (S.modo === 'subir') dibujarALoLargo(q); else dibujarTriangulos(q);
    const est = estado(q);
    if (est.tag !== S.tag) { S.tag = est.tag; S.tagT0 = millis(); anunciar({ tag: est.tag + S.modo + Math.round(S.ang), txt: est.tag + '. ' + est.msg }); }
    dibujarPanel(est);
    dibujarFondoMandos();
    dibujarGrafica(q);
    escribirFrase();
    colocarAsa();
    finFotograma();
}
function finFotograma() {
    const anim = enMarcha() && !TIEMPO.pausa || S.inclinando && !TIEMPO.pausa || tiembla() && !MOV_REDUCIDO || S.arr ||
        (S.porque && millis() - S.porque.t0 < 2600) || (S.sello && millis() - S.sello.t0 < 600) || millis() - S.tagT0 < 600;
    if (!anim && millis() - S.tUlt > 1200) noLoop();
}

// ═════════ TIEMPO ═════════
function avanzar(dtReal) {
    const dt = dtDelFotograma(dtReal, 1 / 30);
    if (!dt) return;
    if (S.inclinando) {
        const lim = anguloLimite(S.sup);
        S.ang = Math.min(90, S.ang + 2 * dt);
        if (S.ang > lim) {               // arranca justo al pasar el ángulo límite
            S.ang = lim + 0.001; S.inclinando = false;
            const tanTxt = nf(Math.tan(S.ang * DEG), 2);
            S.sello = { t: i18n.t("¡DESLIZA!"), sub: `tan α = ${tanTxt} = μe`, t0: millis() };
            S.medido[S.sup] = true;
            if (S.sup === 'madera') RETOS_ESCENA.hecho('limite');
            if (S.sup === 'misterio') RETOS_ESCENA.hecho('misterio');
            empezarMovimiento();
        }
        actualizarUI(true);
    }
    if (enMarcha()) {
        S.mov.t += dt;
        const sim = S.mov.sim;
        if (S.modo === 'subir' && S.sup === 'madera' && sim.v0 > 0) {
            const q = muestra(sim, S.mov.t);
            if (q.v > 0.05 && Math.abs(q.a) < 0.03 && S.mov.t > 0.5) RETOS_ESCENA.hecho('constante');
        }
        if (S.mov.t >= sim.T) {
            S.mov.t = sim.T; S.mov.hecho = true;
            if (S.modo === 'subir') {
                if (S.sup === 'goma' && Math.abs(S.ang - 30) < 0.3 && sim.fin === 'quieto' && sim.tParada) RETOS_ESCENA.hecho('goma');
                if (sim.fin === 'quieto' && sim.sParada != null && sim.sParada >= S_MAX - 0.03 && sim.sParada < S_MAX) RETOS_ESCENA.hecho('final');
            }
            actualizarUI(true);
        }
    }
}
function empezarMovimiento() {
    const s0 = S_REPOSO[S.modo];
    const sim = S.modo === 'subir' ? simular(S.ang, S.m, S.sup, s0, S.v0, S.Fd) : simular(S.ang, S.m, S.sup, s0, 0, 0);
    S.mov = { sim, t: 0, hecho: false };
    despertar();
}
function reiniciar() { S.mov = null; S.inclinando = false; S.sello = null; S.quietoT0 = 0; }
function accion() {
    const f = fAct();
    if (S.modo === 'descomponer') {
        if (S.mov) { reiniciar(); }
        else if (desliza(f)) empezarMovimiento();
        else { S.quietoT0 = millis(); anunciar({ tag: 'quieto' + Date.now(), txt: i18n.t("No desliza: el rozamiento puede con Px.") }); }
    } else if (S.modo === 'desliza') {
        if (S.mov || S.inclinando) { const era = !!S.mov; reiniciar(); if (era) S.ang = 10; }
        else if (tiembla()) empezarMovimiento();
        else {
            if (S.ang >= anguloLimite(S.sup) - 0.05) S.ang = 5;
            S.inclinando = true; S.sello = null;
            if (TIEMPO.pausa && TIEMPO.ui) TIEMPO.ui.pausar(false);
        }
    } else {
        reiniciar(); empezarMovimiento();
        if (TIEMPO.pausa && TIEMPO.ui) TIEMPO.ui.pausar(false);
    }
    actualizarUI();
}

// ═════════ LA RAMPA (columna 1) ═════════
function leyenda(x, y, items) { items.forEach(([col, t, d]) => { x += chipLeyenda(x, y, col, t, d) + 22 * KT; }); }
function dibujarRampa(q) {
    const r = LAY.ram, m = LAY.movil;
    KT = m ? 1.33 : 1;
    grupo({ x: r.x, y: r.y, s: r.s }, () => {
        tarjetaE(0, 0, AW, AH);
        ventana(8, 42 * (m ? 1.25 : 1), AW - 16, AH - 50 - 42 * (m ? 0.25 : 0));
        const k = K(), a = S.ang * DEG, LPX = lpxDe(a), f = q.f, kF = escalaF();
        // título, subtítulo y escala de las fuerzas
        T(20, 32 * (m ? 1.1 : 1), i18n.t("La rampa"), { fs: fz(18), w: 700, c: k.txt });
        let sub = '';
        if (S.modo === 'subir') sub = (S.Fd > 0 ? i18n.t("dinamómetro {0} N", { 0: nf(S.Fd) }) : i18n.t('lanzado a {0} m/s', { 0: nf(S.v0) })) + (m ? '' : ' · ' + nf(S.m) + ' kg');
        else sub = i18n.t("L = 1,00 m · {0} kg", { 0: nf(S.m) });
        const xs = 20 + anchoT(i18n.t("La rampa"), { fs: fz(18), w: 700 }) + 14;
        T(xs, 32 * (m ? 1.1 : 1), sub, { fs: fz(15), c: k.mut, sys: true });
        if (!m) {
            // escala de las fuerzas junto al título; si con la letra agrandada choca con las lecturas α / tan α, baja bajo la leyenda
            let xe = xs + anchoT(sub, { fs: 15, sys: true }) + 16, ye = 32; const lb = 10 * kF;
            const anchoEsc = anchoT(i18n.t('escala'), { fs: 15, sys: true }) + 8 + lb + 6 + anchoT('10 N', { fs: 15, w: 600, sys: true });
            if (S.modo !== 'subir' && xe + anchoEsc > AW - 162) { xe = 20; ye = 116; }
            T(xe, ye, i18n.t('escala'), { fs: 15, c: k.mut, sys: true });
            const xb = xe + anchoT(i18n.t('escala'), { fs: 15, sys: true }) + 8;
            forma(`M${xb} ${ye - 5}H${xb + lb}M${xb} ${ye - 10}V${ye}M${xb + lb} ${ye - 10}V${ye}`, { s: k.txt, sw: 2 });
            T(xb + lb + 6, ye, '10 N', { fs: 15, w: 600, c: k.txt, sys: true });
        }
        // leyenda: las componentes con su nombre largo (los demás vectores llevan rótulo)
        const yL = m ? 76 : 62;
        if (S.modo === 'subir') {
            const it = [[CO.P, 'P'], [CO.N, 'N'], [CO.FR, 'Fr'], [CO.V, 'v']];
            if (S.Fd > 0) it.push([CO.F, i18n.t("F (dinamómetro)")]);
            leyenda(20, yL, it);
        } else if (S.desc && !(S.ejes === 'hor' && S.modo === 'descomponer')) { leyenda(20, yL, [[CO.PX, i18n.t("Px (a lo largo de la rampa)"), 1]]); leyenda(20, yL + 24 * KT, [[CO.PY, i18n.t("Py (contra la rampa)"), 1]]); }
        else if (S.ejes === 'hor' && S.modo === 'descomponer') { leyenda(20, yL, [[CO.N, i18n.t("componentes de N"), 1]]); leyenda(20, yL + 24 * KT, [[CO.FR, i18n.t("componentes de Fr"), 1]]); }

        recortar(R(2, 2, AW - 4, AH - 4, 22), () => {
            const rp = rampa(a, LPX);
            cotasRampa(rp, a, LPX);
            // fuerzas
            const jit = tiembla() && !MOV_REDUCIDO ? Math.sin(millis() / 22) * 1.6 : 0;
            const b = bloque(a, q.s, S.sup, LPX, { jit, aviso: tiembla() });
            if (S.modo === 'descomponer' && S.ejes !== 'no') ejes(b, a);
            if (S.arr && S.ang0 != null && Math.abs(S.ang0 - S.ang) > 1.5) fantasma(S.ang0, q.s);
            const abajoQuieto = S.mov && S.mov.hecho && S.mov.sim.fin === 'abajo';
            if (!abajoQuieto) dibujarFuerzas(b, a, q, kF);
            if (S.modo === 'subir') {
                if (S.Fd > 0 && !abajoQuieto) dinamometro(b, a, S.Fd, 60);
                if (Math.abs(q.v) > 0.02) {
                    const [ux, uy] = U(a), [nx, ny] = NN(a), sv = Math.sign(q.v), L = 24 + Math.abs(q.v) * 22;
                    const x1 = b.gx + nx * (b.BHt / 2 + 22), y1 = b.gy + ny * (b.BHt / 2 + 22);
                    vector(x1 - ux * L * sv / 2, y1 - uy * L * sv / 2, ux * L * sv, uy * L * sv, CO.V, '', { w: 3.6 });
                    etiqueta(Math.max(70 * KT, x1 + nx * 26), y1 + ny * 26, 'v = ' + nf(Math.abs(q.v), 2) + ' m/s', CO.V, 'middle', fz(15));
                }
                // dónde se paró
                const sim = S.mov && S.mov.sim;
                if (sim && sim.tParada != null && S.mov.t >= sim.tParada) fantasmaBloque(a, sim.sParada, LPX, i18n.t("se paró aquí · {0} s", { 0: nf(sim.tParada, 2) }));
            }
            asa(rp, a);
        });
        // lecturas arriba a la derecha
        const xl = AW - 150;
        if (S.modo === 'subir') {
            lectura(20, m ? 100 : 80, 't', nf(q.t, 2) + ' s', CO.txt, 150, 44, true);
            lectura(20 + (m ? 150 * KT * 0.92 + 10 : 158), m ? 100 : 80, 'v', nf(q.v, 2) + ' m/s', CO.V, 170, 44, true);
        } else {
            lectura(xl, 16, 'α', nf(S.ang) + '°', CO.ANG, 130);
            lectura(xl, 68, 'tan α', S.ang >= 89.95 ? '∞' : nf(Math.tan(a), 2), CO.ANG, 130);
        }
        if (S.sello && S.modo === 'desliza') selloPapel(22, m ? 104 : 92, S.sello.t, S.sello.sub, S.sello.t0, m);
    });
    KT = 1;
}
function cotasRampa(rp, a, LPX) {
    if (S.ang < 1) return;
    const hTxt = 'h = ' + nf(Math.sin(a), 2) + ' m';
    if (S.ang < 89.5) cotaV(rp.tx + 22, rp.ty, HY, hTxt, CO.PX);
    if (S.ang < 88) {
        forma(`M${HX} ${HY}H${rp.tx}`, { s: CO.PY, sw: 2.4, dash: [7, 5] });
        const bTxt = S.modo === 'desliza' ? 'b = ' + nf(Math.cos(a), 2) + ' m' : 'b';
        etiqueta(HX + Math.max(46, (rp.tx - HX) * 0.68), HY - 16, bTxt, CO.PY, 'middle', fz(15));
    }
    arcoAng(HX, HY, 62, 0, a, CO.ANG, 3.2);
    if (S.ang > 6) T(HX + Math.cos(a / 2) * 80, HY - Math.sin(a / 2) * 80 + 6, 'α', { fs: fz(19), w: 700, a: 'middle', c: CO.ANG });
}
function ejes(b, a) {
    const gx = b.gx, gy = b.gy;
    let ux, uy, nx, ny;
    if (S.ejes === 'hor') { ux = 1; uy = 0; nx = 0; ny = -1; } else { [ux, uy] = U(a); [nx, ny] = NN(a); }
    forma(`M${gx - ux * 118} ${gy - uy * 118}L${gx + ux * 104} ${gy + uy * 104}M${gx - nx * 70} ${gy - ny * 70}L${gx + nx * 124} ${gy + ny * 124}`, { s: 'rgba(220,235,246,.5)', sw: 1.5, dash: [3, 5] });
    T(gx + ux * 116, gy + uy * 116 + 5, 'x', { fs: fz(16), w: 700, a: 'middle', c: '#dcebf6', sys: true, op: 0.85 });
    T(gx + nx * 136, gy + ny * 136 + 5, 'y', { fs: fz(16), w: 700, a: 'middle', c: '#dcebf6', sys: true, op: 0.85 });
}
// Fuerzas sobre el bloque, desde el centro (P, N y componentes) y en la cara de contacto (Fr)
function dibujarFuerzas(b, a, q, k, o = {}) {
    const f = q.f, sa = Math.sin(a), ca = Math.cos(a), [ux, uy] = U(a), [nx, ny] = NN(a);
    const lab = (t) => o.sinRotulos ? '' : t;
    const comp = S.desc && S.modo !== 'subir' && !(S.modo === 'descomponer' && S.ejes === 'hor');
    if (comp) {
        if (f.Px > 0.05) vector(b.gx, b.gy, -ca * f.Px * k, sa * f.Px * k, CO.PX, lab('Px'), { disc: 1, lx: -6, ly: 14, an: 'end' });
        if (f.Py > 0.05) vector(b.gx, b.gy, sa * f.Py * k, ca * f.Py * k, CO.PY, lab('Py'), { disc: 1, lx: 10, ly: 6, an: 'start' });
        forma(`M${b.gx - ca * f.Px * k} ${b.gy + sa * f.Px * k}L${b.gx} ${b.gy + f.P * k}L${b.gx + sa * f.Py * k} ${b.gy + ca * f.Py * k}`, { s: 'rgba(220,235,246,.45)', sw: 1.3, dash: [3, 4] });
        if (S.ang > 3 && S.ang < 87 && !o.sinRotulos) {
            arcoAng(b.gx, b.gy, 34, -Math.PI / 2, -Math.PI / 2 + a, CO.ANG, 2.6);
            T(b.gx + Math.cos(-Math.PI / 2 + a / 2) * 48, b.gy - Math.sin(-Math.PI / 2 + a / 2) * 48 + 6, 'α', { fs: fz(17), w: 700, a: 'middle', c: CO.ANG });
        }
    }
    vector(b.gx, b.gy, 0, f.P * k, CO.P, lab('P'), { ly: 20 });
    if (f.N > 0.05) vector(b.gx, b.gy, nx * f.N * k, ny * f.N * k, CO.N, lab('N'), { lx: -14, ly: -4, an: 'end' });
    const fr = q.fr;                     // con signo: positivo rampa arriba
    if (Math.abs(fr) > 0.05) {
        const d = Math.sign(fr), x0 = b.cx + ux * d * b.BW * 0.15, y0 = b.cy + uy * d * b.BW * 0.15;
        vector(x0, y0, ux * Math.abs(fr) * k * d, uy * Math.abs(fr) * k * d, CO.FR, lab('Fr'), { lx: d > 0 ? 14 : -14, ly: 14, an: d > 0 ? 'start' : 'end' });
        // componentes con ejes horizontales
        if (S.modo === 'descomponer' && S.ejes === 'hor' && !o.sinRotulos) {
            const L = Math.abs(fr) * k * d;
            vector(x0, y0, ux * L, 0, CO.FR, 'Frx', { disc: 1, lx: 8, ly: 16, an: 'start' });
            if (Math.abs(uy * L) > 3) vector(x0, y0, 0, uy * L, CO.FR, 'Fry', { disc: 1, lx: 0, ly: -16, an: 'middle' });
        }
    }
    if (S.modo === 'descomponer' && S.ejes === 'hor' && f.N > 0.05 && !o.sinRotulos) {
        if (Math.abs(nx * f.N * k) > 3) vector(b.gx, b.gy, nx * f.N * k, 0, CO.N, 'Nx', { disc: 1, lx: -8, ly: 0, an: 'end' });
        vector(b.gx, b.gy, 0, ny * f.N * k, CO.N, 'Ny', { disc: 1, lx: 0, ly: -16, an: 'middle' });
    }
    if (S.modo === 'subir' && S.Fd > 0) {
        const L = S.Fd * k;
        vector(b.hookX + ux * 4, b.hookY + uy * 4 - 0, ux * L, uy * L, CO.F, '', {});
        etiqueta(b.hookX + ux * (L + 10) + nx * 24, b.hookY + uy * (L + 10) + ny * 24, 'F = ' + nf(S.Fd) + ' N', CO.F, 'middle', fz(15));
    }
    circ_(b.gx, b.gy, 4.5, { f: '#fff', s: INK, sw: 2 });
}
// Fuerzas del ángulo de partida en gris mientras se arrastra
function fantasma(angD, s) {
    const a = angD * DEG, LPX = lpxDe(a), f = fuerzasDe(angD, S.m, S.sup);
    grupo({ op: 0.3 }, () => {
        const b = bloque(a, s, S.sup, LPX);
        dibujarFuerzas(b, a, { f, fr: Math.min(f.Px, f.frMax) }, escalaF(), { sinRotulos: true });
    });
}
function fantasmaBloque(a, s, LPX, txt) {
    const k = LPX / 440, BW = BW0 * k, BHt = BH0 * k, [ux, uy] = U(a), [nx, ny] = NN(a);
    const cx = HX + ux * s * LPX, cy = HY + uy * s * LPX;
    grupo({ x: cx, y: cy, rot: -a }, () => rect_(-BW / 2, -BHt, BW, BHt, 4, { f: 'rgba(217,168,104,.12)', s: 'rgba(238,247,255,.6)', sw: 1.6, dash: [5, 4] }));
    etiqueta(cx + nx * (BHt + 26), cy + ny * (BHt + 26), txt, '#dcebf6', 'middle', fz(15));
}
// Asa del extremo alto: el gesto principal
function asa(rp, a) {
    const x = rp.tx, y = rp.ty, LPX = lpxDe(a), ARR = S.arr;
    const c = CONTRASTE() ? '#00ffff' : CO.cyan;
    circ_(x, y, ARR ? 22 : 18, { f: c, fo: ARR ? 0.3 : 0.18, s: c, sw: 2.5 });
    circ_(x, y, 8, { f: c, s: INK, sw: 2.5 });
    if (!ARR && S.pista && !S.mov && !S.inclinando) {
        const R1 = LPX + 26, a1 = a - 0.16, a2 = a + 0.16;
        const ctx = cx2(); ctx.save(); ctx.beginPath(); ctx.arc(HX, HY, R1, -Math.max(0, a1), -Math.min(Math.PI / 2, a2), true);
        ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.stroke(); ctx.restore();
        const punta = (t, s) => { const px = HX + R1 * Math.cos(t), py = HY - R1 * Math.sin(t); const tx = -Math.sin(t) * s, ty = -Math.cos(t) * s; flecha(px - tx * 10, py - ty * 10, px, py, c, 2.4, 9); };
        if (a1 > 0) punta(Math.max(0, a1), -1);
        if (a2 < Math.PI / 2) punta(Math.min(Math.PI / 2, a2), 1);
        etiqueta(x + 16, y < 200 ? y + 42 : y - 40, i18n.t('arrastra'), c, 'start', fz(15));
    }
}

// Parte un texto en líneas que quepan en w (medido con la letra que se ve de verdad, ya agrandada)
function lineasAncho(s, o, w) {
    const out = []; let l = '';
    for (const p of String(s).split(' ')) { const t = l ? l + ' ' + p : p; if (l && anchoT(t, o) > w) { out.push(l); l = p; } else l = t; }
    if (l) out.push(l);
    return out;
}

// ═════════ DOS TRIÁNGULOS SEMEJANTES (columna 2, modos 1 y 2) ═════════
function dibujarTriangulos(q) {
    const r = LAY.tri, k = K(), a = S.ang * DEG, sa = Math.sin(a), ca = Math.cos(a), f = q.f;
    tarjetaE(r.x, r.y, r.w, r.h);
    grupo({ x: r.x + r.dx, y: r.y }, () => {
        const LW = 330;
        // con la letra a 15 px reales el subtítulo puede no caber: entonces va en dos líneas y la ventana baja un poco
        const oSub = { fs: 15, c: k.mut, sys: true }, lSub = lineasAncho(S.modo === 'desliza' ? i18n.t("la tangente sale de los dos") : i18n.t("la rampa y el peso: mismos ángulos"), oSub, r.w - r.dx - 30), dosL = lSub.length > 1;
        T(18, dosL ? 28 : 32, i18n.t("Dos triángulos semejantes"), { fs: 18, w: 700, c: k.txt });
        lSub.slice(0, 2).forEach((l, i) => T(18, (dosL ? 49 : 54) + i * 20, l, oSub));
        if (!OSC()) grupo({ x: -r.dx }, () => ventana(8, dosL ? 78 : 64, r.w - 16, dosL ? 200 : 214));
        // triángulo de la rampa (L = 150)
        const Lr = 150, ax = 26, ay = 210, bx = ax + Lr * ca, hy = ay - Lr * sa;
        const giro = porqueU();
        forma(`M${ax} ${ay}L${bx} ${ay}L${bx} ${hy}Z`, { f: 'rgba(217,168,104,.14)' });
        forma(`M${ax} ${ay}L${bx} ${hy}`, { s: '#eef7ff', sw: 3.2 });
        forma(`M${ax} ${ay}H${bx}`, { s: CO.PY, sw: 3.4 });
        forma(`M${bx} ${ay}V${hy}`, { s: CO.PX, sw: 3.4 });
        if (S.ang > 4 && S.ang < 86) anguloRecto(bx, ay, Math.PI, 12);
        arcoAng(ax, ay, 34, 0, a, CO.ANG, 3);
        T(ax + 44, ay - 6, 'α', { fs: 17, w: 700, c: CO.ANG });
        T((ax + bx) / 2, ay + 22, 'b', { fs: 17, w: 700, a: 'middle', c: CO.PY });
        if (S.ang > 8) T(bx + 10, (ay + hy) / 2 + 6, 'h', { fs: 17, w: 700, c: CO.PX });
        T((ax + bx) / 2 - 12, (ay + hy) / 2 - 8, 'L', { fs: 17, w: 700, a: 'end', c: '#eef7ff' });
        T(ax, ay + 42, i18n.t("la rampa"), { fs: 15, c: '#b5d3ec', sys: true });
        // triángulo del peso (P = 140), con el mismo α
        const Pp = 140, ox = LW - 104, oy = 90, mx = ox + sa * ca * Pp, my = oy + ca * ca * Pp, ex = ox, ey = oy + Pp;
        forma(`M${ox} ${oy}L${mx} ${my}L${ex} ${ey}Z`, { f: 'rgba(255,143,127,.10)' });
        flecha(ox, oy, ex, ey, CO.P, 3.6, 12, true);
        forma(`M${ox} ${oy}L${mx} ${my}`, { s: CO.PY, sw: 3.4, dash: [8, 5] });
        forma(`M${mx} ${my}L${ex} ${ey}`, { s: CO.PX, sw: 3.4, dash: [8, 5] });
        // semicírculo de Tales: el vértice recto lo recorre al cambiar el ángulo
        const ctx = cx2(); ctx.save(); ctx.beginPath(); ctx.arc(ox, oy + Pp / 2, Pp / 2, -Math.PI / 2, Math.PI / 2);
        ctx.strokeStyle = 'rgba(220,235,246,.45)'; ctx.lineWidth = 1.4; ctx.setLineDash([3, 5]); ctx.stroke(); ctx.restore();
        circ_(mx, my, 4, { f: '#dcebf6', s: INK, sw: 1.5 });
        T(ox - 4, 80, i18n.t("Px² + Py² = P²"), { fs: 15, w: 600, a: 'middle', c: '#dcebf6', sys: true });
        if (S.ang > 4 && S.ang < 86) anguloRecto(mx, my, Math.atan2(-(oy - my), ox - mx), 11);
        if (S.ang > 3) arcoAng(ox, oy, 30, -Math.PI / 2, -Math.PI / 2 + a, CO.ANG, 3);
        T(ox + 12, oy + 48, 'α', { fs: 17, w: 700, c: CO.ANG });
        T(ox - 8, (oy + ey) / 2 + 6, 'P', { fs: 17, w: 700, a: 'end', c: CO.P });
        if (S.ang < 84) T((ox + mx) / 2 + 10, (oy + my) / 2, 'Py', { fs: 17, w: 700, c: CO.PY });
        if (S.ang > 6) T((mx + ex) / 2 + 10, (my + ey) / 2 + 14, 'Px', { fs: 17, w: 700, c: CO.PX });
        T(ox - 30, ey + 22, i18n.t("el peso"), { fs: 15, c: '#b5d3ec', sys: true });
        if (giro !== null) dibujarGiro(giro, ax, ay, a, ox, oy);
        T(LW / 2, 270, i18n.t("P ⊥ suelo y Py ⊥ rampa: mismo α"), { fs: 15, w: giro !== null && giro > 0.98 ? 700 : 400, a: 'middle', c: giro !== null && giro > 0.98 ? (OSC() ? CO.ANG : '#fff3b0') : (OSC() ? k.mut : '#dcebf6'), sys: true });
        forma(`M18 282H${LW - 18}`, { s: k.sep, sw: 1.4 });
        // igualdades con números
        const PN = nf(f.P) + ' N', y0 = 305, dy = 23;
        const fila = (y, trozos) => { let x = 20; trozos.forEach(([t, c, w]) => { T(x, y, t, { fs: 17, w: w || 500, c: c || k.txt }); x += anchoT(t, { fs: 17, w: w || 500 }); }); };
        if (S.modo === 'desliza') {
            fila(y0, [['tan α = ', k.txt], ['h', k.PX, 700], [' / ', k.txt], ['b', k.PY, 700], [' = ', k.txt], ['Px', k.PX, 700], [' / ', k.txt], ['Py', k.PY, 700]]);
            fila(y0 + dy, [[i18n.t("al arrancar: "), k.txt], ['Px', k.PX, 700], [' = μe · ', k.txt], ['N', k.N, 700]]);
            fila(y0 + 2 * dy, [[i18n.t("m · g · sen α = μe · m · g · cos α"), k.txt]]);
            fila(y0 + 3 * dy, [['tan α = μe', k.ANG, 700], [i18n.t("   (la masa se va)"), k.mut]]);
        } else {
            fila(y0, [[i18n.t('sen α = '), k.txt], ['h', k.PX, 700], [' / L = ', k.txt], ['Px', k.PX, 700], [' / ', k.txt], ['P', k.P, 700]]);
            fila(y0 + dy, [['Px', k.PX, 700], [` = ${PN} · ${nf(sa, 2)} = `, k.txt], [nf(f.Px) + ' N', k.PX, 700]]);
            fila(y0 + 2 * dy, [['cos α = ', k.txt], ['b', k.PY, 700], [' / L = ', k.txt], ['Py', k.PY, 700], [' / ', k.txt], ['P', k.P, 700]]);
            fila(y0 + 3 * dy, [['Py', k.PY, 700], [` = ${PN} · ${nf(ca, 2)} = `, k.txt], [nf(f.Py) + ' N', k.PY, 700]]);
        }
    });
}
// «Ver por qué es α»: el ángulo de la rampa viaja hasta el vértice del peso y gira 90°
const DUR_GIRO = 2.2;
function porqueU() {
    if (!S.porque) return null;
    const e = (millis() - S.porque.t0) / 1000;
    if (MOV_REDUCIDO) return e < 6 ? 1 : null;
    if (e > DUR_GIRO + 3.5) { S.porque = null; return null; }
    const t = Math.min(1, e / DUR_GIRO);
    return t * t * (3 - 2 * t);
}
function dibujarGiro(u, ax, ay, a, ox, oy) {
    const x = ax + (ox - ax) * u, y = ay + (oy - ay) * u, rot = -u * Math.PI / 2, L = 78;
    const r1 = [Math.cos(rot), -Math.sin(rot)], r2 = [Math.cos(a + rot), -Math.sin(a + rot)];
    forma(`M${x + r1[0] * L} ${y + r1[1] * L}L${x} ${y}L${x + r2[0] * L} ${y + r2[1] * L}`, { s: INK, sw: 6, lj: 'round', lc: 'round', op: 0.5 });
    forma(`M${x + r1[0] * L} ${y + r1[1] * L}L${x} ${y}L${x + r2[0] * L} ${y + r2[1] * L}`, { s: '#fff3b0', sw: 3, lj: 'round', lc: 'round' });
    arcoAng(x, y, 24, rot, a + rot, CO.ANG, 3);
    const rot_ = (t, px, py) => { const xx = Math.min(316, Math.max(14, px)); T(xx, py, t, { fs: 15, w: 700, a: px > 300 ? 'end' : px < 30 ? 'start' : 'middle', c: '#fff3b0', sys: true, borde: INK, bw: 4 }); };
    rot_('suelo', x + r1[0] * (L + 14), y + r1[1] * (L + 14) + 5);
    rot_('rampa', x + r2[0] * (L + 14), y + r2[1] * (L + 14) + 5);
}

// ═════════ A LO LARGO DE LA RAMPA (columna 2, modo 3) ═════════
function dibujarALoLargo(q) {
    const r = LAY.tri, k = K(), f = q.f, m = S.m;
    tarjetaE(r.x, r.y, r.w, r.h);
    const sim = S.mov && S.mov.sim;
    const fase = !S.mov ? null : q.v > 1e-3 ? 'sube' : q.v < -1e-3 ? 'baja' : null;
    const Fd = S.Fd, fd = f.frDin;
    const aSube = (Fd - f.Px - fd) / m, aBaja = (Fd - f.Px + fd) / m;
    const vuelve = Math.abs(Fd - f.Px) > f.frMax && Fd - f.Px < 0;
    grupo({ x: r.x + r.dx, y: r.y }, () => {
        const LW = 330;
        T(18, 32, i18n.t("A lo largo de la rampa"), { fs: 18, w: 700, c: k.txt });
        T(18, 54, i18n.t("eje x, positivo rampa arriba"), { fs: 15, c: k.mut, sys: true });
        const kk = Math.min(7.2, 110 / Math.max(1, f.Px, fd, Fd));
        const filaF = (y, tit, frDir, res, aTxt, act, apag) => {
            grupo({ op: apag ? 0.5 : 1 }, () => {
                T(18, y, tit, { fs: 17, w: 700, c: act ? k.txt : k.mut });
                const x0 = LW / 2 + 10;
                forma(`M18 ${y + 44}H${LW - 18}`, { s: OSC() ? 'rgba(220,235,246,.35)' : THEME.cardEdge, sw: 1.4 });
                rect_(x0 - 14, y + 33, 28, 22, 4, { f: '#d9a868', s: INK, sw: 2 });
                if (f.Px > 0.05) { flecha(x0 - 14, y + 38, x0 - 14 - f.Px * kk, y + 38, k.PX, 4, 13, true); T(x0 - 14 - f.Px * kk, y + 26, 'Px ' + nf(f.Px), { fs: 15, w: 700, c: k.PX, sys: true }); }
                if (fd > 0.05) {
                    const xa = frDir < 0 ? x0 - 14 : x0 + 14, xb = frDir < 0 ? xa - fd * kk : xa + fd * kk;
                    flecha(xa, y + 52, xb, y + 52, k.FR, 4, 13, true);
                    T(xb, y + 76, 'Fr ' + nf(fd), { fs: 15, w: 700, a: frDir < 0 ? 'start' : 'end', c: k.FR, sys: true });
                }
                if (Fd > 0) { flecha(x0 + 14, y + 38, x0 + 14 + Fd * kk, y + 38, k.F, 4, 13, true); T(x0 + 14 + Fd * kk, y + 26, 'F ' + nf(Fd), { fs: 15, w: 700, a: 'end', c: k.F, sys: true }); }
                T(18, y + 102, res, { fs: 16, w: 600, c: k.txt, sys: true });
                T(18, y + 128, aTxt, { fs: 18, w: 700, c: act ? k.ANG : k.txt });
            });
        };
        const sF = (s) => (Fd > 0 ? nf(Fd) + ' ' : '') + s;
        const sumaSube = (Fd > 0 ? nf(Fd) + ' − ' : '−') + nf(f.Px) + (fd > 0.05 ? ' − ' + nf(fd) : '');
        const sumaBaja = (Fd > 0 ? nf(Fd) + ' − ' : '−') + nf(f.Px) + (fd > 0.05 ? ' + ' + nf(fd) : '');
        const tP = sim && sim.tParada != null ? nf(sim.tParada, 2) : null;
        filaF(86, i18n.t("Subiendo{0}", { 0: (tP && sim.v0 > 0 ? ' ' + i18n.t('(0 a {t} s)', { t: tP }) : '') }), -1, `ΣF = ${sumaSube} = ${nf(aSube * m)} N`, `a = ${nf(aSube, 2)} m/s²`, fase === 'sube', fase === 'baja');
        const bajaPosible = vuelve || (S.mov && sim && sim.out.some(o => o.v < -1e-3));
        filaF(240, i18n.t("Bajando{0}", { 0: (tP && bajaPosible ? ' ' + i18n.t('(desde {t} s)', { t: tP }) : '') }), 1, bajaPosible ? `ΣF = ${sumaBaja} = ${nf(aBaja * m)} N` : (Fd > 0 ? i18n.t("no vuelve: F y el rozamiento") : i18n.t("no vuelve: lo sujeta el rozamiento")), bajaPosible ? `a = ${nf(aBaja, 2)} m/s²` : (Fd > 0 ? i18n.t("Px {0} ≤ F + Fr máx {1} N", { 0: nf(f.Px), 1: nf(Fd + f.frMax) }) : i18n.t("Px {0} N ≤ Fr máx {1} N", { 0: nf(f.Px), 1: nf(f.frMax) })), fase === 'baja', fase === 'sube' || !bajaPosible);
        T(18, 418, S.sup === 'lisa' ? i18n.t("sin rozamiento: Fr = 0") : i18n.t("Fr = μd · P · cos α = {0} · {1} N", { 0: nf(f.ud, 2), 1: nf(f.Py) }), { fs: 15, c: k.mut, sys: true });
    });
}

// ═════════ PANEL DE ESTADO ═════════
const VERDE = '#34e3a8', NARANJA = '#ff9f40', AZUL = '#8fd0ff', AMARILLO = '#ffd84a', LILA = '#c7a6ff';
function estado(q) {
    const f = q.f, k = K(), pct = (v) => Math.round(v * 100) + ' %', sup = S.sup, lisa = sup === 'lisa';
    const est = (tag, col, msg, filas, pie) => ({ tag, col, msg, filas, pie });
    const muE = sup === 'misterio' && !S.medido.misterio ? '?' : nf(f.ue, 2);
    const pieSup = lisa ? i18n.t("sin rozamiento: Fr = 0") : sup === 'misterio' ? (S.medido.misterio ? i18n.t('misteriosa: μe = {0} · μd = {1}', { 0: nf(f.ue, 2), 1: nf(f.ud, 2) }) : i18n.t("misteriosa: μe por medir")) : i18n.t('{0}: μe = {1} · μd = {2} (orientativos)', { 0: i18n.t(sup), 1: nf(f.ue, 2), 2: nf(f.ud, 2) });
    if (S.modo === 'descomponer') {
        const filaFr = () => {
            if (lisa) return ['Fr', i18n.t("sin rozamiento"), '0 N', k.FR];
            if (S.mov) return ['Fr', 'μd · N', nf(f.frDin) + ' N', k.FR];
            if (tiembla()) return ['Fr', i18n.t("máx. μe · N"), nf(f.frMax) + ' N', k.FR];
            return ['Fr', i18n.t("= Px (máx. {0})", { 0: nf(f.frMax) }), nf(Math.min(f.Px, f.frMax)) + ' N', k.FR];
        };
        if (S.ejes === 'hor') {
            const fr = Math.abs(q.fr);
            return est(i18n.t("EJES HORIZONTALES · MÁS TRABAJO"), AZUL,
                i18n.t("Con ejes horizontales, P ya está en el eje y, pero hay que partir en dos la normal y el rozamiento: dos fuerzas en lugar de una. Por eso se giran los ejes con la rampa."),
                [['P', i18n.t("m · g (ya en y)"), nf(f.P) + ' N', k.P], ['Nx', i18n.t('← N · sen α'), nf(f.N * f.sa) + ' N', k.N], ['Ny', '↑ N · cos α', nf(f.N * f.ca) + ' N', k.N], ['Frx', i18n.t("→ Fr · cos α"), nf(fr * f.ca) + ' N', k.FR], ['Fry', i18n.t("↑ Fr · sen α"), nf(fr * f.sa) + ' N', k.FR]], pieSup);
        }
        const filas = [['P', 'm · g', nf(f.P) + ' N', k.P], ['Px', i18n.t('P · sen α'), nf(f.Px) + ' N', k.PX], ['Py', 'P · cos α', nf(f.Py) + ' N', k.PY], ['N', '= Py', nf(f.N) + ' N', k.N], filaFr()];
        if (S.mov && !S.mov.hecho) return est(i18n.t("BAJA DESLIZANDO"), NARANJA, lisa ? i18n.t("Sin rozamiento, nada frena a Px: a = g · sen α = {0} m/s² rampa abajo.", { 0: nf(G * f.sa, 2) }) : i18n.t("Px ({0} N) puede con el rozamiento dinámico ({1} N). Baja con a = g · (sen α − μd · cos α) = {2} m/s².", { 0: nf(f.Px), 1: nf(f.frDin), 2: nf(Math.abs(q.a), 2) }), filas, pieSup);
        if (S.mov) return est(i18n.t("ABAJO, CONTRA EL TOPE"), AZUL, i18n.t("Ha bajado {0} m en {1} s. Pulsa «Volver a ponerlo» para subirlo otra vez.", { 0: nf(S_REPOSO.descomponer - S_MIN, 2), 1: nf(S.mov.sim.T, 2) }), filas, pieSup);
        if (S.ang < 0.25) return est(i18n.t("RAMPA HORIZONTAL · N = P"), VERDE, i18n.t("Caso límite: a 0°, sen α = 0 y cos α = 1. Px = 0, nada tira rampa abajo, y la normal iguala a todo el peso."), filas, pieSup);
        if (S.ang > 89.75) return est(i18n.t("RAMPA VERTICAL · N = 0"), NARANJA, i18n.t("Caso límite: a 90°, sen α = 1 y cos α = 0. Px = P y N = 0: sin normal no hay rozamiento, y al soltarlo cae libre."), filas, pieSup);
        if (lisa) return est(i18n.t("SIN ROZAMIENTO · NO SE SOSTIENE"), NARANJA, i18n.t("Nada equilibra a Px ({0} de P): en cuanto lo sueltes, bajará. N = Py, el {1} de P.", { 0: pct(f.sa), 1: pct(f.ca) }), filas, pieSup);
        if (tiembla()) return est(i18n.t("PASA DEL ÁNGULO LÍMITE"), NARANJA, i18n.t("Px ({0} N) ya supera al rozamiento máximo, μe · N = {1} N. El bloque tiembla: pulsa «Soltar el bloque».", { 0: nf(f.Px), 1: nf(f.frMax) }), filas, pieSup);
        const quieto = millis() - S.quietoT0 < 4000 && S.quietoT0 > 0;
        return est(quieto ? i18n.t("SOLTADO · NO SE MUEVE") : i18n.t("EN REPOSO · {0} LO SUJETA", { 0: sup === 'goma' ? i18n.t("LA GOMA") : i18n.t("EL ROZAMIENTO") }), VERDE,
            i18n.t("{0}Px es el {1} de P y tira rampa abajo; Py es el {2} y aprieta. N = Py; el rozamiento iguala a Px.", { 0: quieto ? i18n.t("Al soltarlo no se mueve: ") : i18n.t("El peso no cambia al inclinar, cambia cómo se reparte. "), 1: pct(f.sa), 2: pct(f.ca) }), filas, pieSup);
    }
    if (S.modo === 'desliza') {
        const lim = anguloLimite(sup);
        const limTxt = sup === 'misterio' && !S.medido.misterio ? '?' : nf(lim) + '°';
        const frAct = S.mov ? f.frDin : tiembla() ? f.frMax : Math.min(f.Px, f.frMax);
        const filas = [['Px', i18n.t('P · sen α'), nf(f.Px) + ' N', k.PX], ['Fr', S.mov ? 'μd · P · cos α' : i18n.t("máx. {0}", { 0: sup === 'misterio' && !S.medido.misterio ? '?' : nf(f.frMax) }), nf(frAct) + ' N', k.FR], ['tan α', 'h / b', S.ang >= 89.95 ? '∞' : nf(f.sa / f.ca, 2), k.ANG], ['μe', nomSup(), muE, null]];
        if (lisa) return est(i18n.t("SIN ROZAMIENTO · ÁNGULO LÍMITE 0°"), NARANJA, i18n.t("Sin rozamiento, cualquier inclinación lo hace deslizar: nada equilibra a Px. Elige madera, goma o la superficie misteriosa."), filas, pieSup);
        if (S.mov && !S.mov.hecho) return est(i18n.t("ÁNGULO LÍMITE · {0}°", { 0: nf(S.ang) }), AMARILLO, i18n.t("Al pasar de {0}°, Px supera a μe · N y el bloque arranca. Como m · g · sen α = μe · m · g · cos α, tan α = μe: la masa se va de la cuenta.", { 0: nf(S.ang) }), filas, pieSup);
        if (S.mov) return est(i18n.t("ÁNGULO LÍMITE · {0}°", { 0: nf(S.ang) }), AMARILLO, i18n.t("Medido: tan {0}° = {1} = μe. Con una regla también sale: μe = h / b. Pulsa «Otra vez» para repetirlo con otra masa.", { 0: nf(S.ang), 1: nf(Math.tan(S.ang * DEG), 2) }), filas, pieSup);
        if (S.inclinando) return est(i18n.t("INCLINANDO DESPACIO"), AZUL, i18n.t("La rampa sube 2° por segundo. El rozamiento estático crece igual que Px para sujetar el bloque, hasta llegar a su máximo."), filas, pieSup);
        if (tiembla()) return est(i18n.t("PASA DEL ÁNGULO LÍMITE"), NARANJA, i18n.t("Px ({0} N) ya supera al rozamiento máximo ({1} N). El bloque tiembla: suéltalo, o mide el ángulo exacto con «Inclinar despacio».", { 0: nf(f.Px), 1: nf(f.frMax) }), filas, pieSup);
        return est(i18n.t("EN REPOSO · Fr = Px"), VERDE, i18n.t("Mientras esté quieto, el rozamiento vale lo mismo que Px ({0} N), no su máximo. ¿A qué ángulo empezará a deslizar? Ángulo límite: {1}.", { 0: nf(f.Px), 1: limTxt }), filas, pieSup);
    }
    // Subir y bajar
    const fd = f.frDin, Fd = S.Fd, m = S.m;
    const aSube = (Fd - f.Px - fd) / m, aBaja = (Fd - f.Px + fd) / m;
    const filas = [['Px', i18n.t('P · sen α'), nf(f.Px, 2) + ' N', k.PX], ['Fr', lisa ? i18n.t("sin rozamiento") : 'μd · P · cos α', nf(fd, 2) + ' N', k.FR]];
    if (Fd > 0) filas.push(['F', i18n.t("dinamómetro"), nf(Fd, 1) + ' N', k.F]);
    filas.push([i18n.t('subiendo'), Fd > 0 ? i18n.t("(F − Px − Fr) / m") : i18n.t("−(Px + Fr) / m"), nf(aSube, 2) + ' m/s²', q.v > 1e-3 ? k.ANG : null]);
    filas.push([i18n.t('bajando'), Fd > 0 ? i18n.t("(F − Px + Fr) / m") : i18n.t("−(Px − Fr) / m"), nf(aBaja, 2) + ' m/s²', q.v < -1e-3 ? k.ANG : null]);
    const pie = i18n.t("eje x positivo rampa arriba{0}", { 0: (lisa ? '' : ` · μd = ${sup === 'misterio' && !S.medido.misterio ? '?' : nf(f.ud, 2)}`) });
    if (!S.mov) return est(i18n.t("LISTO PARA LANZAR"), AZUL, Fd > 0 ? i18n.t("El dinamómetro tira con {0} N rampa arriba. Para subirlo a velocidad constante, F tiene que igualar a Px + Fr = {1} N.", { 0: nf(Fd), 1: nf(f.Px + fd) }) : i18n.t("Se lanzará rampa arriba a {0} m/s. ¿Frenará igual al subir que al bajar?", { 0: nf(S.v0) }), filas, pie);
    const sim = S.mov.sim;
    if (!S.mov.hecho) {
        if (q.v > 1e-3) return est(Math.abs(q.a) < 0.03 ? i18n.t("SUBE A VELOCIDAD CONSTANTE") : i18n.t("SUBE · ROZAMIENTO ABAJO"), LILA, Math.abs(q.a) < 0.03 ? i18n.t("La fuerza del dinamómetro ({0} N) iguala a Px + Fr: la suma es cero y la velocidad no cambia (primera ley).", { 0: nf(Fd) }) : i18n.t("Al subir, Px y el rozamiento apuntan rampa abajo y frenan juntos: a = {0} m/s².", { 0: nf(q.a, 2) }), filas, pie);
        if (q.v < -1e-3) return est(i18n.t("BAJA · ROZAMIENTO ARRIBA"), AZUL, i18n.t("Ahora el rozamiento apunta rampa arriba, en contra del movimiento. Px ({0} N) puede con el rozamiento máximo ({1} N): a = {2} m/s².", { 0: nf(f.Px), 1: nf(f.frMax), 2: nf(q.a, 2) }), filas, pie);
        return est(i18n.t("PARADO UN INSTANTE"), AMARILLO, i18n.t("Se ha parado. Para saber si vuelve, se compara Px ({0} N) con el rozamiento estático máximo ({1} N).", { 0: nf(f.Px), 1: nf(f.frMax) }), filas, pie);
    }
    if (sim.fin === 'arriba') return est(i18n.t("LLEGA AL TOPE DE ARRIBA"), NARANJA, i18n.t("Iba tan rápido que ha llegado al final de la rampa. Prueba con menos velocidad para que se pare justo antes."), filas, pie);
    if (sim.fin === 'abajo') return est(i18n.t("VUELVE ABAJO"), AZUL, sim.tParada != null ? i18n.t("Subió {0} m en {1} s y volvió. Al bajar frena menos ({2} m/s² frente a {3} m/s²): el rozamiento cambió de sentido.", { 0: nf(sim.sParada - sim.s0, 2), 1: nf(sim.tParada, 2), 2: nf(aBaja, 2), 3: nf(aSube, 2) }) : i18n.t("Ha bajado hasta el tope de abajo."), filas, pie);
    return est(i18n.t("SE QUEDA ARRIBA"), VERDE, i18n.t("Se paró a {0} m de la salida. Px ({1} N) no puede con el rozamiento estático máximo ({2} N): no vuelve a bajar.", { 0: nf((sim.sParada != null ? sim.sParada : sim.s0) - sim.s0, 2), 1: nf(f.Px), 2: nf(f.frMax) }), filas, pie);
}
function dibujarPanel(est) {
    const r = LAY.pan, k = K(), m = LAY.movil;
    tarjetaE(r.x, r.y, r.w, r.h, THEME.panel);
    const x = r.x + 22, fsTag = m ? 15 : 16;
    const tw = anchoT(est.tag, { fs: fsTag, w: 700 }) + 34;
    const tagCol = OSC() || CONTRASTE() ? est.col : est.col;
    grupo({ x: x + tw / 2, y: r.y + 37, s: salto(S.tagT0) }, () => {
        rect_(-tw / 2 + 3, -17 + 3, tw, 34, 17, { f: INK });
        rect_(-tw / 2, -17, tw, 34, 17, { f: tagCol, s: INK, sw: 2.5 });
        T(0, 6, est.tag, { fs: fsTag, w: 700, a: 'middle', c: INK });
    });
    const fs = m ? 15 : 17.5, lead = m ? 21 : 25;
    textFont(THEME.fun ? 'Fredoka' : FUENTE_TEXTO); textSize(fs); textStyle(NORMAL);
    const lineas = partirLineas(est.msg, r.w - 44);
    // el pie puede no caber en una línea con la letra a 15 px reales: se parte hacia arriba,
    // y si entonces pisaría la tabla, se aprietan las filas y el interlineado
    const oPie = { fs: 15, c: k.mut, sys: true }, lPie = lineasAncho(est.pie, oPie, r.w - 44);
    const pieTop = r.y + r.h - 20 - (lPie.length - 1) * 21 - 22, nF = est.filas.length;
    let ld = lead, paso = 31;
    const fin = () => r.y + 86 + lineas.length * ld + 26 + (nF - 1) * paso + 8;
    while (fin() > pieTop && paso > 26) paso -= 1;
    while (fin() > pieTop && ld > fs + 3) ld -= 0.5;
    let y = r.y + 86;
    lineas.forEach((l, i) => T(x, y + i * ld, l, { fs, w: 500, c: k.txt }));
    y += lineas.length * ld - 8;
    forma(`M${x} ${y}H${r.x + r.w - 22}`, { s: k.sep, sw: 1.4 });
    y += 8;
    est.filas.forEach((f, i) => {
        const yy = y + 26 + i * paso;
        if (f[3]) rect_(x - 8, yy - 21, r.w - 28, paso - 2, 8, { f: f[3], fo: 0.14 });
        const anchoNom = Math.max(64, anchoT(f[0], { fs: 16, w: 700 }) + 12);
        T(x, yy, f[0], { fs: 16, w: 700, c: f[3] || k.txt });
        T(x + anchoNom, yy, f[1], { fs: 16, c: k.mut, sys: true });
        T(r.x + r.w - 24, yy, f[2], { fs: 17, w: 700, a: 'end', c: f[3] || k.txt });
    });
    lPie.forEach((l, i) => T(x, r.y + r.h - 20 - (lPie.length - 1 - i) * 21, l, oPie));
}
function dibujarFondoMandos() { const r = LAY.man; tarjetaE(r.x, r.y, r.w, r.h); }

// ═════════ GRÁFICA EN PAPEL ═════════
function ejesPapel(o) {
    const { x, y, w, h } = o.r, m = LAY.movil;
    papel(x, y, w, h);
    const ink = THEME.paperInk;
    T(x + 16, y + 25, o.tit, { fs: m ? 15 : 16, w: 700, c: ink });
    const L = x + (m ? 44 : 54), Rr = x + w - 22, Tp = y + 52, B = y + h - 30;
    const X = (v) => L + (v - o.x0) / (o.x1 - o.x0) * (Rr - L), Y = (v) => B - (v - o.y0) / (o.y1 - o.y0) * (B - Tp);
    (o.zonas || []).forEach(([a, b, col, lab]) => {
        if (X(b) - X(a) < 1) return;
        rect_(X(a), Tp, X(b) - X(a), B - Tp, 0, { f: col, op: 0.2 });
        if (lab && X(b) - X(a) > 70) T((X(a) + X(b)) / 2, Tp + 18, lab, { fs: 15, w: 700, a: 'middle', c: ink, sys: true });
    });
    for (let v = o.x0; v <= o.x1 + 1e-9; v += o.dx) {
        forma(`M${X(v)} ${Tp}V${B}`, { s: THEME.paperGrid, sw: 1 });
        T(X(v), B + 19, o.fx(v), { fs: m ? 13 : 15, a: 'middle', c: ink, sys: true });
    }
    for (let v = o.y0; v <= o.y1 + 1e-9; v += o.dy) {
        const z = Math.abs(v) < 1e-9;
        forma(`M${L} ${Y(v)}H${Rr}`, { s: z ? '#6f8aa1' : THEME.paperGrid, sw: z ? 1.8 : 1 });
        T(L - 7, Y(v) + 5, nf(v, o.dyDec || 0), { fs: m ? 13 : 15, a: 'end', c: ink, sys: true });
    }
    T(L + 2, Tp - 9, o.uy, { fs: m ? 13 : 15, w: 600, c: ink, sys: true });
    return { X, Y, L, Rr, Tp, B };
}
function curva(g, fn, x0, x1, col, o = {}) {
    let d = '';
    for (let i = 0; i <= 200; i++) { const t = x0 + (x1 - x0) * i / 200; d += (i ? 'L' : 'M') + g.X(t).toFixed(1) + ' ' + g.Y(fn(t)).toFixed(1); }
    if (!o.disc) forma(d, { s: INK, sw: 7, op: 0.16, lj: 'round' });
    forma(d, { s: col, sw: o.w || 3.4, lj: 'round', lc: 'round', dash: o.disc ? [8, 5] : null });
}
let GEO_G = null;
function dibujarGrafica(q) {
    const r = LAY.gra, m = LAY.movil, ink = THEME.paperInk, f = q.f;
    const cRojo = CONTRASTE() ? '#ff8f7f' : '#c8562f', cAzul = CONTRASTE() ? '#8fd0ff' : '#1f6fae', cNar = CONTRASTE() ? '#ffb35c' : '#b8610f', cSal = CONTRASTE() ? '#ff8f7f' : '#d85a4a';
    GEO_G = null;
    if (S.modo === 'subir') {
        const sim = S.mov && S.mov.sim, Tm = sim ? Math.max(1.4, Math.ceil(sim.T * 5) / 5) : 1.4;
        const vmax = Math.max(3, Math.ceil(Math.max(S.v0, ...(sim ? sim.out.map(o => Math.abs(o.v)) : [0])) + 0.01));
        const dx = Tm <= 1.6 ? 0.2 : Tm <= 3.2 ? 0.4 : 1;
        const zonas = sim && sim.tParada != null ? [[0, sim.tParada, '#ffb38a', i18n.t('sube')], [sim.tParada, Tm, '#8fd0ff', sim.fin === 'abajo' ? i18n.t('baja') : '']] : [];
        const g = ejesPapel({ r, tit: i18n.t("Velocidad frente al tiempo"), x0: 0, x1: Tm, dx, y0: -vmax, y1: vmax, dy: vmax > 4 ? 2 : 1, uy: 'v (m/s)', fx: (v) => v > Tm - dx / 2 ? 't (s)' : nf(v, dx < 1 ? 1 : 0).replace(/,0$/, ''), zonas });
        if (sim) {
            const t1 = S.mov.t, cV = CONTRASTE() ? '#34e3a8' : '#13895f';
            if (t1 > 0) curva(g, (t) => muestra(sim, t).v, 0, t1, cV, { w: 3.6 });
            forma(`M${g.X(t1)} ${g.Tp - 4}V${g.B}`, { s: CO.cyan, sw: 2.6 });
            circ_(g.X(t1), g.Y(q.v), 6, { f: CO.V, s: INK, sw: 2 });
            if (sim.tParada != null && t1 > sim.tParada + 0.15 && sim.fin === 'abajo' && !m) {
                const aS = muestra(sim, sim.tParada / 2).a, aB = muestra(sim, sim.tParada + 0.05).a;
                T(g.X(0.03), g.Y(-vmax * 0.45), i18n.t("pendiente {0}", { 0: nf(aS, 2) }), { fs: 15, w: 700, c: ink, sys: true });
                T(g.X(Math.min(Tm * 0.62, sim.tParada + 0.1)), g.Y(-vmax * 0.8), i18n.t("pendiente {0}", { 0: nf(aB, 2) }), { fs: 15, w: 700, c: ink, sys: true });
            }
        } else T(g.X(Tm / 2), g.Y(vmax * 0.5), i18n.t("Pulsa «Lanzar» y mira cómo cambia v"), { fs: 16, w: 600, a: 'middle', c: ink, sys: true });
        if (!m) botonAmpliar(r.x + r.w - 40, r.y + 8, S.grande);
        return;
    }
    const P0 = f.P, y1 = Math.ceil(P0 * 1.15 / 5) * 5, dy = y1 <= 30 ? 5 : y1 <= 60 ? 10 : 20;
    const fx = (v) => v + '°';
    if (S.modo === 'descomponer') {
        const g = ejesPapel({ r, tit: i18n.t("Componentes del peso frente al ángulo"), x0: 0, x1: 90, dx: 15, y0: 0, y1, dy, uy: 'F (N)', fx });
        GEO_G = g;
        curva(g, () => P0, 0, 90, cSal, { disc: 1, w: 2.4 });
        T(g.X(52), g.Y(P0) - 9, 'P = ' + nf(P0) + ' N', { fs: 15, w: 700, a: 'middle', c: cSal, sys: true });
        curva(g, (t) => P0 * Math.sin(t * DEG), 0, 90, cRojo);
        curva(g, (t) => P0 * Math.cos(t * DEG), 0, 90, cAzul);
        T(g.X(20) + 6, g.Y(P0 * Math.sin(20 * DEG)) + 24, i18n.t("Px = P · sen α"), { fs: 15, w: 700, c: cRojo, sys: true });
        T(g.X(m ? 58 : 70) + 8, g.Y(P0 * Math.cos((m ? 58 : 70) * DEG)) - 8, i18n.t("Py = P · cos α"), { fs: 15, w: 700, c: cAzul, sys: true });
        circ_(g.X(45), g.Y(P0 * Math.SQRT1_2), 7, { f: CO.ANG, s: INK, sw: 2.2 });
        forma(`M${g.X(45)} ${g.Y(P0 * Math.SQRT1_2) + 8}V${g.B}`, { s: '#8a6a00', sw: 1.6, dash: [4, 4] });
        if (!m) T(g.X(46.5), g.Y(0) - 8, i18n.t("a 45° son iguales"), { fs: 15, w: 700, c: ink, sys: true });
        const xc = g.X(S.ang);
        forma(`M${xc} ${g.Tp - 4}V${g.B}`, { s: CO.cyan, sw: 2.6 });
        circ_(xc, g.Y(f.Px), 6, { f: CO.PX, s: INK, sw: 2 });
        circ_(xc, g.Y(f.Py), 6, { f: CO.PY, s: INK, sw: 2 });
    } else {
        const lim = anguloLimite(S.sup), oculto = S.sup === 'misterio' && !S.medido.misterio, lisa = S.sup === 'lisa';
        const zonas = oculto ? [] : [[0, lim, '#34e3a8', lisa ? '' : i18n.t("no desliza")], [lim, 90, '#ff9f40', i18n.t('desliza')]];
        const g = ejesPapel({ r, tit: i18n.t("¿Gana Px o el rozamiento máximo?"), x0: 0, x1: 90, dx: 15, y0: 0, y1, dy, uy: 'F (N)', fx, zonas });
        GEO_G = g;
        curva(g, (t) => P0 * Math.sin(t * DEG), 0, 90, cRojo);
        T(g.X(m ? 50 : 58), g.Y(P0 * Math.sin((m ? 50 : 58) * DEG)) - 10, i18n.t("Px = P · sen α"), { fs: 15, w: 700, a: 'end', c: cRojo, sys: true });
        if (oculto) T(g.X(46), g.Y(y1 * 0.12), i18n.t("Fr máx = ? · mide el ángulo límite"), { fs: 15, w: 700, c: cNar, sys: true });
        else if (!lisa) {
            curva(g, (t) => f.ue * P0 * Math.cos(t * DEG), 0, 90, cNar);
            T(g.X(m ? 8 : 40), g.Y(f.ue * P0 * Math.cos((m ? 8 : 40) * DEG)) + 24, i18n.t("Fr máx = μe · P · cos α"), { fs: 15, w: 700, c: cNar, sys: true });
            const yc = P0 * Math.sin(lim * DEG);
            circ_(g.X(lim), g.Y(yc), 7, { f: CO.ANG, s: INK, sw: 2.2 });
            T(g.X(lim) + 12, g.Y(yc) + 20, nf(lim) + '°', { fs: 15, w: 700, c: ink, sys: true });
            if (!m) { T(g.X(89), g.Y(y1 * 0.42), i18n.t("con otra masa, las dos curvas"), { fs: 15, a: 'end', c: ink, sys: true }); T(g.X(89), g.Y(y1 * 0.42) + 19, i18n.t("cambian igual: mismo cruce"), { fs: 15, a: 'end', c: ink, sys: true }); }
        }
        const xc = g.X(S.ang);
        forma(`M${xc} ${g.Tp - 4}V${g.B}`, { s: CO.cyan, sw: 2.6 });
        circ_(xc, g.Y(f.Px), 6, { f: CO.PX, s: INK, sw: 2 });
    }
    if (!m) botonAmpliar(r.x + r.w - 40, r.y + 8, S.grande);
}

// ═════════ INTERFAZ ═════════
function marcar(sel, activo, attr = 'aria-checked') { document.querySelectorAll(sel).forEach(b => b.setAttribute(attr, String(activo(b)))); }
function actualizarUI(suave) {
    const b = document.body.classList;
    MODOS.forEach(k => b.toggle('modo-' + k, k === S.modo));
    marcar('[data-modo]', x => x.dataset.modo === S.modo, 'aria-selected');
    marcar('[data-sup]', x => x.dataset.sup === S.sup);
    marcar('[data-ejes]', x => x.dataset.ejes === S.ejes);
    $('sw-desc').setAttribute('aria-checked', String(S.desc));
    $('sw-desc').disabled = S.modo === 'descomponer' && S.ejes === 'hor';
    // ángulo
    const sl = $('sl-ang'), ia = $('in-ang'), angR = Math.round(S.ang * 10) / 10;
    sl.value = String(Math.round(S.ang * 2) / 2);
    sl.style.setProperty('--pct', (S.ang / 90 * 100) + '%');
    if (document.activeElement !== ia) ia.value = String(angR).replace('.', i18n.lang === 'en' ? '.' : ',');
    const asaEl = $('asa');
    asaEl.setAttribute('aria-valuenow', String(angR)); asaEl.setAttribute('aria-valuetext', i18n.t("{0} grados", { 0: nf(S.ang) }));
    $('sl-masa').value = String(S.m); $('val-masa').textContent = nf(S.m) + ' kg';
    $('sl-v0').value = String(S.v0); $('val-v0').textContent = nf(S.v0) + ' m/s';
    $('sl-f').value = String(S.Fd); $('val-f').textContent = (S.Fd ? nf(S.Fd) : '0') + ' N';
    // acción
    const ba = $('btn-accion'), f = fAct();
    let txt = '', dis = false;
    if (S.modo === 'descomponer') txt = S.mov ? i18n.t("↺ Volver a ponerlo") : i18n.t("▶ Soltar el bloque");
    else if (S.modo === 'desliza') {
        if (S.mov) txt = i18n.t("↺ Otra vez");
        else if (S.inclinando) txt = '■ Parar';
        else if (tiembla()) txt = i18n.t("▶ Soltar el bloque");
        else txt = i18n.t("▶ Inclinar despacio");
        dis = S.sup === 'lisa' && !S.mov && !tiembla();
    } else txt = S.mov ? i18n.t("↺ Lanzar otra vez") : (S.v0 > 0 ? i18n.t('▶ Lanzar') : i18n.t('▶ Tirar'));
    ba.querySelector('.txt-accion').textContent = txt;
    ba.disabled = dis;
    ba.classList.toggle('activo', !!S.inclinando || tiembla());
    $('btn-porque').hidden = S.modo === 'subir' || (LAY && LAY.movil && false);
    $('btn-ampliar').hidden = LAY && LAY.movil;
    $('btn-ampliar').setAttribute('aria-pressed', String(S.grande));
    $('btn-ampliar').setAttribute('aria-label', S.grande ? i18n.t("Reducir la gráfica") : i18n.t("Ampliar la gráfica"));
    $('mandos').hidden = S.grande && !(LAY && LAY.movil);
    $('btn-porque').style.visibility = S.grande ? 'hidden' : '';
    // retos de ángulo
    if (S.ang < 0.01) RETOS_ESCENA.hecho('lim0');
    if (S.ang > 89.99) RETOS_ESCENA.hecho('lim90');
    if (Math.abs(S.ang - 60) < 0.26 && S.modo === 'descomponer') RETOS_ESCENA.hecho('mitad');
    despertar();
}
let fraseHecha = '';
function escribirFrase() {
    let a, b;
    if (S.modo === 'descomponer') { a = i18n.t("Inclina la rampa y mira cómo se <strong>reparte el peso</strong>: Px = P · sen α, Py = P · cos α"); b = i18n.t("casos límite: a 0°, N = P; a 90°, Px = P (caída libre)"); }
    else if (S.modo === 'desliza') { a = i18n.t("<strong>¿A qué ángulo empieza a deslizar?</strong> Inclina despacio y apunta α"); b = i18n.t("en el ángulo límite, tan α = μe: así se mide el rozamiento en el laboratorio"); }
    else { a = i18n.t("<strong>Lánzalo rampa arriba</strong>: ¿frena igual al subir que al bajar?"); b = i18n.t("el rozamiento va siempre en contra del movimiento; arriba cambia de sentido"); }
    const h = `${a}<br><em>${b}</em>`;
    if (h !== fraseHecha) { $('frase').innerHTML = h; fraseHecha = h; }
}
function cambiarModo(mo) {
    if (mo === S.modo) return;
    reiniciar();
    S.modo = mo;
    if (mo === 'desliza') { if (S.sup === 'goma' || S.sup === 'lisa') S.sup = 'madera'; S.ang = 10; }
    if (mo === 'subir') { if (S.sup === 'goma' || S.sup === 'lisa') S.sup = 'madera'; S.ang = 30; }
    if (mo === 'descomponer') { S.ang = 30; }
    if (S.grande) ampliarGrafica(false);
    actualizarUI();
}
function cambiarSup(v) { if (!SUP[v]) return; reiniciar(); S.sup = v; actualizarUI(); }
// Ángulo: imanes en 30°, 45° y 60° al arrastrar
function fijarAngulo(v, o = {}) {
    let a = Math.max(0, Math.min(90, v));
    if (o.iman) { for (const im of [30, 45, 60]) if (Math.abs(a - im) < 1.6) a = im; a = Math.round(a * 2) / 2; }
    if (a === S.ang) return;
    if (S.inclinando) S.inclinando = false;
    if (S.mov) { S.mov = null; S.sello = null; }
    S.quietoT0 = 0;
    S.ang = a;
    actualizarUI();
}
function colocarMandos() {
    if (!LAY) return;
    const r = LAY.man, m = LAY.movil;
    colocarSobreLienzo($('mandos'), { x: r.x + (m ? 18 : 22), y: r.y + (m ? 14 : 16), w: r.w - (m ? 36 : 44) }, CV_W, CV_H);
    const t = LAY.tri;
    colocarSobreLienzo($('btn-porque'), { x: t.x + t.dx + 20, y: t.y + t.h - (m ? 42 : 0) + (m ? 0 : 2000), w: 220 }, CV_W, CV_H);
    // la tarjeta de los triángulos tiene sitio abajo para el botón solo en el móvil; en escritorio va bajo el título
    if (!m) colocarSobreLienzo($('btn-porque'), { x: t.x + t.dx + 18, y: t.y + 386, w: 220 }, CV_W, CV_H);
    const g = LAY.gra, z = $('btn-ampliar');
    colocarSobreLienzo(z, { x: g.x + g.w - 40, y: g.y + 8, w: 28 }, CV_W, CV_H);
    z.style.height = (100 * 28 / CV_H) + '%';
    colocarAsa();
}
function colocarAsa() {
    if (!LAY) return;
    const el = $('asa'), r = LAY.ram, a = S.ang * DEG, L = lpxDe(a);
    const x = r.x + (HX + Math.cos(a) * L) * r.s, y = r.y + (HY - Math.sin(a) * L) * r.s, d = 44 * r.s;
    colocarSobreLienzo(el, { x: x - d / 2, y: y - d / 2, w: d }, CV_W, CV_H);
    el.style.height = (100 * d / CV_H) + '%';
    el.hidden = S.grande && !LAY.movil;
}
function ampliarGrafica(si) {
    S.grande = si;
    rehacerComposicion();
    colocarMandos();
    actualizarUI();
}

// ═════════ PUNTERO: ARRASTRAR EL EXTREMO ALTO DE LA RAMPA ═════════
function puntoLienzo(ev) {
    const cv = document.querySelector('#canvas-container canvas'); if (!cv) return null;
    const r = cv.getBoundingClientRect();
    return [(ev.clientX - r.left) / r.width * CV_W, (ev.clientY - r.top) / r.height * CV_H];
}
const enRampa = (p) => { const r = LAY.ram; return [(p[0] - r.x) / r.s, (p[1] - r.y) / r.s]; };
function cercaAsa(p) {
    if (S.grande && !LAY.movil) return false;
    const [x, y] = enRampa(p), a = S.ang * DEG, L = lpxDe(a), tx = HX + Math.cos(a) * L, ty = HY - Math.sin(a) * L;
    if (x < 0 || x > AW || y < 0 || y > AH) return false;
    if (Math.hypot(x - tx, y - ty) < 46) return true;
    const ux = Math.cos(a), uy = -Math.sin(a), d = (x - HX) * ux + (y - HY) * uy, perp = Math.abs(-(x - HX) * uy + (y - HY) * ux);
    return d > L * 0.6 && d < L + 40 && perp < 26;      // también vale agarrar la mitad alta del tablero
}
const angDe = (p) => { const [x, y] = enRampa(p); return Math.atan2(HY - y, Math.max(1, x - HX)) / DEG; };
function enGrafica(p) {
    const g = GEO_G, r = LAY.gra;
    if (!g || !p || S.modo === 'subir') return null;
    if (p[0] < g.L - 6 || p[0] > g.Rr + 6 || p[1] < g.Tp - 6 || p[1] > g.B + 6 || p[0] > r.x + r.w - 44 && p[1] < r.y + 40) return null;
    return Math.max(0, Math.min(90, (p[0] - g.L) / (g.Rr - g.L) * 90));
}
let arrGraf = false;
function iniciarPuntero() {
    const cc = $('canvas-container');
    cc.style.touchAction = 'pan-y';
    cc.addEventListener('pointerdown', (e) => {
        const p = puntoLienzo(e); if (!p) return;
        if (cercaAsa(p)) {
            S.arr = true; S.ang0 = S.ang; S.pista = false;
            cc.setPointerCapture(e.pointerId); e.preventDefault();
            fijarAngulo(angDe(p), { iman: true }); despertar(); return;
        }
        const g = enGrafica(p);
        if (g != null) { arrGraf = true; cc.setPointerCapture(e.pointerId); e.preventDefault(); fijarAngulo(g, { iman: true }); }
    });
    cc.addEventListener('pointermove', (e) => {
        const p = puntoLienzo(e); if (!p) return;
        if (S.arr) { fijarAngulo(angDe(p), { iman: true }); despertar(); }
        else if (arrGraf) { const g = enGrafica(p); if (g != null) fijarAngulo(g, { iman: true }); }
        else cc.style.cursor = cercaAsa(p) ? 'pointer' : enGrafica(p) != null ? 'col-resize' : 'default';
    });
    const fin = () => { if (S.arr) { S.arr = false; S.ang0 = null; actualizarUI(); } arrGraf = false; };
    cc.addEventListener('pointerup', fin); cc.addEventListener('pointercancel', fin);
    // en la zona de la rampa, el arrastre no desplaza la página en el móvil
    cc.addEventListener('touchstart', (e) => { const t = e.touches[0], p = puntoLienzo(t); if (p && cercaAsa(p)) e.preventDefault(); }, { passive: false });
}

function iniciarEventos() {
    document.querySelectorAll('[data-modo]').forEach(b => b.addEventListener('click', () => cambiarModo(b.dataset.modo)));
    document.querySelectorAll('[data-sup]').forEach(b => b.addEventListener('click', () => cambiarSup(b.dataset.sup)));
    document.querySelectorAll('[data-ejes]').forEach(b => b.addEventListener('click', () => { S.ejes = b.dataset.ejes; actualizarUI(); }));
    $('sw-desc').addEventListener('click', () => { S.desc = !S.desc; actualizarUI(); });
    $('btn-accion').addEventListener('click', accion);
    $('btn-ampliar').addEventListener('click', () => ampliarGrafica(!S.grande));
    $('btn-porque').addEventListener('click', () => { S.porque = { t0: millis() }; RETOS_ESCENA.hecho('porque'); anunciar({ tag: 'porque' + Date.now(), txt: i18n.t("El ángulo de la rampa gira 90°: el suelo pasa a la dirección del peso y la rampa a la de Py. Lados perpendiculares, mismo ángulo α.") }); despertar(); });
    $('sl-ang').addEventListener('input', (e) => fijarAngulo(parseFloat(e.target.value)));
    const ia = $('in-ang');
    const leerIa = () => { const v = parseFloat(String(ia.value).replace(',', '.')); if (isFinite(v)) fijarAngulo(Math.round(v * 10) / 10); };
    ia.addEventListener('change', leerIa);
    ia.addEventListener('keydown', (e) => { if (e.key === 'Enter') { leerIa(); ia.blur(); } });
    document.querySelectorAll('.iman').forEach(b => b.addEventListener('click', () => fijarAngulo(+b.dataset.ang)));
    $('sl-masa').addEventListener('input', (e) => { S.m = parseFloat(e.target.value); if (S.mov) { S.mov = null; S.sello = null; } actualizarUI(); });
    $('sl-v0').addEventListener('input', (e) => { S.v0 = parseFloat(e.target.value); S.mov = null; actualizarUI(); });
    $('sl-f').addEventListener('input', (e) => { S.Fd = parseFloat(e.target.value); S.mov = null; actualizarUI(); });
    const asaEl = $('asa');
    asaEl.addEventListener('keydown', (e) => {
        const d = { ArrowRight: 0.5, ArrowUp: 0.5, ArrowLeft: -0.5, ArrowDown: -0.5, PageUp: 5, PageDown: -5 }[e.key];
        if (d) { e.preventDefault(); e.stopPropagation(); fijarAngulo(S.ang + d); }
        else if (e.key === 'Home') { e.preventDefault(); fijarAngulo(0); } else if (e.key === 'End') { e.preventDefault(); fijarAngulo(90); }
    });
    iniciarPuntero();
    $('check-pantalla').addEventListener('change', (e) => {
        try {
            if (e.target.checked && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
            else if (!e.target.checked && document.fullscreenElement) document.exitFullscreen();
        } catch (err) { /* nada */ }
    });
    iniciarPopover('btn-ayuda', 'panel-ayuda');
    document.querySelectorAll('[data-reenvia]').forEach(b => b.addEventListener('click', (e) => { e.stopPropagation(); $(b.dataset.reenvia).click(); }));
    iniciarTransporte({ hueco: '#transporte', ritmos: [1, 0.5, 0.25], alCambiar: () => { actualizarUI(); despertar(); } });
    iniciarEnlaceClase({ ruta: 'plano-inclinado', parametros: parametrosClase, nota: notaClase });
    ayudaTeclado('panel-ayuda', [i18n.t("← →: inclinar la rampa medio grado (con Mayús, 5°)"), i18n.t("↑ ↓: masa del bloque"), i18n.t("D: descomponer el peso"), i18n.t("Intro: el botón de acción (soltar, inclinar despacio, lanzar)")]);
    document.addEventListener('keydown', (e) => {
        if (e.ctrlKey || e.metaKey || e.altKey || focoEscribe(e)) return;
        if (e.key === 'Escape' && S.grande) { ampliarGrafica(false); return; }
        if (e.target.closest('input, select, textarea, [role="radiogroup"], [role="tablist"], button, [role="slider"]')) return;
        const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
        if (d) { e.preventDefault(); fijarAngulo(Math.round((S.ang + d * (e.shiftKey ? 5 : 0.5)) * 2) / 2); return; }
        const dm = { ArrowUp: 0.5, ArrowDown: -0.5 }[e.key];
        if (dm) { e.preventDefault(); S.m = Math.max(0.5, Math.min(10, S.m + dm)); if (S.mov) { S.mov = null; S.sello = null; } actualizarUI(); return; }
        if (e.key === 'd' || e.key === 'D') { e.preventDefault(); S.desc = !S.desc; actualizarUI(); }
        else if (e.key === 'Enter') { e.preventDefault(); accion(); }
    });
    document.querySelectorAll('.carril[role="radiogroup"], .carril[role="tablist"]').forEach(grupo_ => {
        grupo_.addEventListener('keydown', (e) => {
            const paso = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
            if (!paso) return;
            const bs = [...grupo_.querySelectorAll('.carril-btn')].filter(x => x.offsetParent && !x.disabled), i = bs.indexOf(document.activeElement);
            if (i < 0) return;
            e.preventDefault(); const b = bs[(i + paso + bs.length) % bs.length]; b.focus(); b.click();
        });
    });
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => { fitCanvas(); colocarSello(); }); document.querySelectorAll('.barra-sup, .barra-sus').forEach(n => ro.observe(n)); }
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement) $('check-pantalla').checked = false; setTimeout(() => { fitCanvas(); colocarSello(); }, 100); });
    document.querySelectorAll('.theme-opt').forEach(b => b.addEventListener('click', () => { try { localStorage.setItem('sim-plano-inclinado-tema', b.dataset.theme); } catch (e) { /* nada */ } despertar(); }));
    const t = temaActual(), clave = { pizarra: 'dark', dia: 'light', marca: 'marca', contraste: 'contrast' }[t];
    document.querySelectorAll('.theme-opt').forEach(b => b.classList.toggle('active', b.dataset.theme === clave));
}

// ═════════ ENLACE PARA CLASE Y DIRECCIÓN CON AJUSTES ═════════
// ?modo=descomponer|desliza|subir&a=30&sup=lisa|madera|goma|misteriosa&m=2&v=3&f=0&ejes=ninguno|inclinados|horizontales&descomponer=1
const SUP_URL = { lisa: 'lisa', madera: 'madera', goma: 'goma', misterio: 'misteriosa' };
const EJES_URL = { no: 'ninguno', inc: 'inclinados', hor: 'horizontales' };
function parametrosClase(p) {
    p.set('modo', S.modo);
    p.set('a', String(Math.round(S.ang * 10) / 10));
    p.set('sup', SUP_URL[S.sup]);
    p.set('m', String(S.m));
    if (S.modo === 'subir') { p.set('v', String(S.v0)); if (S.Fd) p.set('f', String(S.Fd)); }
    if (S.modo === 'descomponer' && S.ejes !== 'inc') p.set('ejes', EJES_URL[S.ejes]);
    if (!S.desc) p.set('descomponer', '0');
}
function notaClase(partes) {
    const mods = { descomponer: i18n.t("Descomponer el peso"), desliza: i18n.t("¿Cuándo desliza?"), subir: i18n.t("Subir y bajar") };
    partes.push(`${mods[S.modo]} a ${nf(S.ang)}°, ${nomSup()}, ${nf(S.m)} kg`);
}
function aplicarUrl() {
    const num = (v) => parseFloat(String(v).replace(',', '.'));
    let ang = null;
    aplicarParametrosUrl({
        tema: (v) => { const k = { simulaciencia: 'marca', marca: 'marca', claro: 'light', oscuro: 'dark', contraste: 'contrast' }[v]; const b = k && document.querySelector(`.theme-opt[data-theme="${k}"]`); if (b) b.click(); },
        modo: (v) => { const k = { descomponer: 'descomponer', desliza: 'desliza', subir: 'subir', bajar: 'subir' }[v]; if (k) cambiarModo(k); },
        sup: (v) => { const k = { lisa: 'lisa', sin: 'lisa', 'sin-rozamiento': 'lisa', madera: 'madera', goma: 'goma', misteriosa: 'misterio', misterio: 'misterio' }[v]; if (k) cambiarSup(k); },
        a: (v) => { const n = num(v); if (isFinite(n)) ang = n; },
        angulo: (v) => { const n = num(v); if (isFinite(n)) ang = n; },
        m: (v) => { const n = num(v); if (isFinite(n)) S.m = Math.max(0.5, Math.min(10, Math.round(n * 2) / 2)); },
        v: (v) => { const n = num(v); if (isFinite(n)) S.v0 = Math.max(0, Math.min(6, Math.round(n * 10) / 10)); },
        f: (v) => { const n = num(v); if (isFinite(n)) S.Fd = Math.max(0, Math.min(60, Math.round(n * 2) / 2)); },
        ejes: (v) => { const k = { ninguno: 'no', no: 'no', inclinados: 'inc', horizontales: 'hor' }[v]; if (k) S.ejes = k; },
        descomponer: (v) => { S.desc = ['1', 'si', 'sí', 'true'].includes(v); },
        retos: (v) => { if (['1', 'si', 'sí', 'true'].includes(v)) abrirRetos(); },
        ritmo: (v) => TIEMPO.ui && TIEMPO.ui.urlParam.ritmo(v),
        pausa: (v) => TIEMPO.ui && TIEMPO.ui.urlParam.pausa(v),
    });
    if (ang != null) S.ang = Math.max(0, Math.min(90, Math.round(ang * 10) / 10));
}

// ═════════ SELLO simulaciencia.es ═════════
function colocarSello() {
    const a = document.querySelector('.sc-sello'), esc = $('escena');
    if (!a || !esc) return;
    const panel = a.offsetParent || esc.parentElement;
    const re = esc.getBoundingClientRect(), rp = panel.getBoundingClientRect();
    const libre = rp.right - re.right, alto = a.offsetHeight || 22, largo = a.offsetWidth || 130;
    if (!esMovil() && libre >= alto + 12) {
        a.classList.add('sc-vertical');
        const cx = re.right - rp.left + Math.min(libre / 2, 8 + alto / 2);
        const cy = re.top - rp.top + re.height * 0.62;
        Object.assign(a.style, { left: (cx - largo / 2) + 'px', top: (cy - alto / 2) + 'px', right: 'auto', bottom: 'auto', transform: 'rotate(-90deg)' });
    } else {
        a.classList.remove('sc-vertical');
        ['left', 'top', 'right', 'bottom', 'transform'].forEach(k => { a.style[k] = ''; });
    }
}

// ── Móvil girado (escena-comun v1.6) ─────────────────────────────
// Lo principal, entero y grande; lo demás, en pestañas (rectángulos en unidades del lienzo de escritorio)
window.LETRA_APAISADO = true;
const MANDOS_LADO = ['mandos'];   // en el móvil girado, los mandos de debajo de la escena van a la columna izquierda
window.VISTAS_APAISADO = [
    { nombre: 'Experimento', x: 0, y: 0, w: 606, h: 440, mandos: MANDOS_LADO },
    { nombre: 'Triángulos', x: 604, y: 0, w: 346, h: 440, mandos: MANDOS_LADO },
    { nombre: 'Explicación', x: 950, y: 0, w: 380, h: 440, mandos: MANDOS_LADO },
    { nombre: 'Gráfica', x: 604, y: 440, w: 726, h: 240, mandos: MANDOS_LADO },
];
