// ═══════════════════════════════════════════════════════════════════
//  DIBUJOS DE «PLANO INCLINADO»
//  Pasados del boceto aprobado (capturas/plano-inclinado/boceto.html) al
//  lienzo de p5, con las mismas coordenadas. Perspectiva única: de frente
//  (alzado), como una lámina técnica. El volumen sale de degradados,
//  brillos y sombras de tinta. Usa forma(), R(), E(), T() de dibujo-comun.js.
// ═══════════════════════════════════════════════════════════════════
const CO = {
    ink: '#071a2b', cyan: '#00c8ff', txt: '#eef7ff', mut: '#b5d3ec', cam: '#ffd84a', line: '#2d6996',
    P: '#ff8f7f',      // peso (salmón, como en Fuerzas y Arquímedes)
    PX: '#ffb38a',     // P · sen α, a lo largo de la rampa · y la altura h
    PY: '#8fd0ff',     // P · cos α, contra la rampa · y la base b
    N: '#c7a6ff',      // normal (lila)
    FR: '#ff9f40',     // rozamiento (naranja)
    V: '#34e3a8',      // velocidad (verde)
    F: '#ff8fd0',      // dinamómetro (rosa, como «tu fuerza» en Fuerzas)
    ANG: '#ffd84a',    // el ángulo α: siempre amarillo
    headBg: '#0e2238', headEdge: '#9fb9cc',
};
const INK = CO.ink;
Object.assign(GR, {
    tablero: ['l', [0, 0, 0, 1], [[0, '#e3c08c'], [0.5, '#c89a5e'], [1, '#9c6f3c']]],
    canto:   ['l', [0, 0, 0, 1], [[0, '#c9d6e0'], [0.45, '#8fa4b5'], [1, '#55697a']]],
    base:    ['l', [0, 0, 0, 1], [[0, '#3e5871'], [1, '#22374b']]],
    varilla: ['l', [0, 0, 1, 0], [[0, '#6d8396'], [0.4, '#e8f1f8'], [1, '#5b7083']]],
    bloque:  ['l', [0, 0, 0, 1], [[0, '#d9a868'], [1, '#a8723b']]],
    goma:    ['l', [0, 0, 0, 1], [[0, '#3b3f45'], [1, '#1d2024']]],
    misterio:['l', [0, 0, 0, 1], [[0, '#3fa89a'], [1, '#1f6b62']]],
    nuez:    ['l', [0, 0, 0, 1], [[0, '#5f7d96'], [1, '#33495d']]],
    tubo:    ['l', [0, 0, 0, 1], [[0, '#f4f8fb'], [0.5, '#c9d6e0'], [1, '#8fa4b5']]],
});

// Temas oscuros (Pizarra y alto contraste): colores vivos; en los claros, versiones oscuras para el texto sobre la tarjeta
const OSC = () => { const t = temaActual(); return t === 'pizarra' || t === 'contraste'; };
const CONTRASTE = () => temaActual() === 'contraste';
const sombra = () => !!THEME.fun;
const K = () => OSC()
    ? { txt: THEME.text, mut: THEME.textDim, P: CO.P, PX: CO.PX, PY: CO.PY, N: CO.N, FR: CO.FR, V: CO.V, F: CO.F, ANG: CONTRASTE() ? '#ffff00' : CO.ANG, sep: CONTRASTE() ? '#888' : CO.line, cyan: CONTRASTE() ? '#00ffff' : CO.cyan }
    : { txt: THEME.text, mut: THEME.textDim, P: '#c0392b', PX: '#b4541f', PY: '#1f6fae', N: '#6b46c1', FR: '#b8610f', V: '#0f7a55', F: '#b0287f', ANG: '#8a5a00', sep: THEME.cardEdge, cyan: THEME.accent };

// Atajos
const rect_ = (x, y, w, h, r, o) => forma(R(x, y, w, h, r), Object.assign({ bb: [x, y, w, h] }, o));
const circ_ = (cx, cy, r, o) => forma(E(cx, cy, r, r), Object.assign({ bb: [cx - r, cy - r, 2 * r, 2 * r] }, o));
function grupo(o, fn) {
    const ctx = cx2(); ctx.save();
    if (o.x || o.y) ctx.translate(o.x || 0, o.y || 0);
    if (o.rot) ctx.rotate(o.rot);
    if (o.s || o.sx || o.sy) ctx.scale(o.sx || o.s || 1, o.sy || o.s || 1);
    if (o.op != null) ctx.globalAlpha *= o.op;
    try { fn(); } finally { ctx.restore(); }
}
function radial(cx, cy, r, paradas) {
    const g = cx2().createRadialGradient(cx, cy, 0, cx, cy, Math.max(0.1, r));
    paradas.forEach(([o, c]) => g.addColorStop(Math.max(0, Math.min(1, o)), c));
    return g;
}
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16 & 255},${n >> 8 & 255},${n & 255},${a})`; };
// Números: coma decimal y signo menos tipográfico
const nf = (v, d = 1) => { const r = Math.abs(v) < 0.5 * Math.pow(10, -d) ? 0 : v; return (r < 0 ? '−' : '') + Math.abs(r).toFixed(d).replace('.', i18n.lang === 'en' ? '.' : ','); };
// Letra de las tarjetas que se encogen en el móvil (la rampa): KT la compensa
let KT = 1;
const fz = (fs) => fs * KT;

// ═════════ PIEZAS DEL BOCETO ═════════
function tarjetaE(x, y, w, h, fill) {
    if (sombra()) forma(R(x + 4, y + 5, w, h, 24), { f: INK, op: 0.55 });
    forma(R(x, y, w, h, 24), { f: fill || THEME.cardBg, s: THEME.cardEdge, sw: 1.5 });
}
// Ventana oscura: en los temas claros, la rampa y los triángulos se ven igual que en Pizarra
function ventana(x, y, w, h, r = 16) {
    if (OSC()) return;
    forma(R(x, y, w, h, r), { f: radial(x + w / 2, y + h * 0.4, Math.max(w, h) * 0.7, [[0, '#1d4c74'], [1, '#0d2a44']]), s: '#0b2236', sw: 1.5 });
}
function papel(x, y, w, h) {
    if (sombra()) forma(R(x + 4, y + 5, w, h, 16), { f: INK, op: 0.55 });
    forma(R(x, y, w, h, 16), { f: THEME.paper, s: sombra() ? INK : THEME.paperLine, sw: sombra() ? 2.5 : 1.5 });
}
function botonAmpliar(x, y, grande) {
    rect_(x, y, 28, 28, 8, { f: CONTRASTE() ? '#000' : '#eef5fb', s: CONTRASTE() ? '#ffff00' : THEME.paperInk, sw: 1.5 });
    T(x + 14, y + 20, grande ? '✕' : '⤢', { fs: 16, w: 700, a: 'middle', c: CONTRASTE() ? '#fff' : '#24323f', fija: true });
}
function flecha(x1, y1, x2, y2, col, w = 2.4, hd = 9, borde, dash) {
    const a = Math.atan2(y2 - y1, x2 - x1);
    const p = (t) => [x2 - hd * Math.cos(a + t), y2 - hd * Math.sin(a + t)];
    const ex = x2 - hd * 0.7 * Math.cos(a), ey = y2 - hd * 0.7 * Math.sin(a);
    const pu = P([x2, y2], p(0.45), p(-0.45));
    if (borde) { forma(`M${x1} ${y1}L${ex} ${ey}`, { s: INK, sw: w + 3.5, lc: 'round' }); forma(pu, { f: INK, s: INK, sw: 3.5, lj: 'round' }); }
    forma(`M${x1} ${y1}L${ex} ${ey}`, { s: col, sw: w, lc: dash ? 'butt' : 'round', dash });
    forma(pu, { f: col, s: col, sw: 1, lj: 'round' });
}
// Etiqueta en píldora oscura con borde de color
function etiqueta(x, y, t, col, an = 'middle', fs = 16, sys) {
    const lf = letraLegible(fs), w = anchoT(t, { fs, w: 700, sys }) + 20, h = lf + 11;
    const x0 = an === 'middle' ? x - w / 2 : an === 'end' ? x - w : x;
    forma(R(x0 + 2, y - h / 2 + 3, w, h, h / 2), { f: INK });
    forma(R(x0, y - h / 2, w, h, h / 2), { f: '#0f2338', s: col, sw: 2 });
    T(x0 + w / 2, y + lf * 0.36, t, { fs, w: 700, a: 'middle', c: col, sys });
    return w;
}
// Cabeza oscura de lectura: nombre a la izquierda y valor a la derecha
function lectura(x, y, lab, val, col = CO.txt, w = 150, h = 44, izq) {
    if (KT !== 1) { const x1 = x + w; w *= KT * 0.92; h *= KT * 0.92; if (!izq) x = x1 - w; y *= izq ? 1 : KT; }
    rect_(x + 3, y + 4, w, h, 12, { f: INK, op: 0.6 });
    rect_(x, y, w, h, 12, { f: CO.headBg, s: CO.headEdge, sw: 2 });
    T(x + 14, y + h * 0.64, lab, { fs: fz(16), w: 700, c: CO.mut });
    T(x + w - 14, y + h * 0.7, val, { fs: fz(22), w: 700, a: 'end', c: col });
}
function arcoAng(cx, cy, r, a0, a1, col = CO.ANG, w = 3) {
    // de a0 a a1 (radianes, sentido matemático: y hacia arriba)
    if (Math.abs(a1 - a0) < 0.004) return;
    const ctx = cx2(); ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r, -a0, -a1, a1 > a0);
    ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.stroke(); ctx.restore();
}
function anguloRecto(x, y, ang, l = 11, col = '#dcebf6') {
    const a = [Math.cos(ang), -Math.sin(ang)], b = [Math.cos(ang + Math.PI / 2), -Math.sin(ang + Math.PI / 2)];
    forma(`M${x + a[0] * l} ${y + a[1] * l}L${x + (a[0] + b[0]) * l} ${y + (a[1] + b[1]) * l}L${x + b[0] * l} ${y + b[1] * l}`, { s: col, sw: 1.6 });
}
function chipLeyenda(x, y, col, txt, disc) {
    forma(`M${x} ${y}h22`, { s: col, sw: disc ? 3 : 4.5, lc: disc ? 'butt' : 'round', dash: disc ? [6, 4] : null });
    T(x + 30, y + 5, txt, { fs: fz(15), w: 600, c: col, sys: true });
    return 30 + anchoT(txt, { fs: fz(15), w: 600, sys: true });
}
// Sello de papel del momento clave, girado −5°
function selloPapel(x, y, t, sub, t0, m) {
    const fsT = m ? 19 : 23, fsS = m ? 13 : 15;
    const w = Math.max(m ? 230 : 290, anchoT(t, { fs: fsT, w: 700 }) + 50, anchoT(sub, { fs: fsS, w: 600 }) + 40), h = m ? 70 : 82;
    grupo({ x: x + w / 2, y: y + h / 2, rot: -5 * DEG, s: salto(t0) }, () => {
        rect_(-w / 2 + 3, -h / 2 + 4, w, h, 10, { f: INK, op: 0.35 });
        rect_(-w / 2, -h / 2, w, h, 10, { f: '#fff6d6', s: '#a5281b', sw: 3.5 });
        rect_(-w / 2 + 5, -h / 2 + 5, w - 10, h - 10, 7, { s: '#a5281b', sw: 1.2 });
        T(0, -h / 2 + (m ? 32 : 38), t, { fs: fsT, w: 700, a: 'middle', c: '#a5281b' });
        T(0, -h / 2 + (m ? 56 : 63), sub, { fs: fsS, w: 600, a: 'middle', c: '#a5281b' });
    });
}

// ═════════ LA RAMPA DE LABORATORIO ═════════
// Bisagra en (HX, HY): vértice del ángulo. LPX = píxeles por metro (la vista se aleja al empinarse).
const AW = 600, AH = 432, HX = 100, HY = 372, ESP = 13;
const lpxDe = (a) => Math.min(440, 240 / Math.max(Math.sin(a), 0.01));
const U = (a) => [Math.cos(a), -Math.sin(a)];          // rampa arriba
const NN = (a) => [-Math.sin(a), -Math.cos(a)];        // normal hacia fuera de la superficie
function rampa(a, LPX, o = {}) {
    const [ux, uy] = U(a), tx = HX + ux * LPX, ty = HY + uy * LPX;
    // luz suave detrás del montaje
    forma(E(HX + 250, HY - 110, 330, 230), { f: radial(HX + 250, HY - 150, 330, [[0, 'rgba(43,106,155,.5)'], [1, 'rgba(43,106,155,0)']]) });
    // mesa de laboratorio (canto)
    rect_(14, HY + 30, AW - 28, 16, 3, { f: '#1a3044', s: INK, sw: 2 });
    forma(`M16 ${HY + 32}H${AW - 16}`, { s: '#4a6a86', sw: 1.5 });
    // base de la rampa, con patas
    const bw = Math.max(LPX * Math.cos(a), 140) + 70;
    rect_(HX - 34, HY + ESP, bw, 17, 4, { f: 'g:base', s: INK, sw: 2.4 });
    [HX - 22, HX - 34 + bw - 12].forEach(x => rect_(x - 9, HY + ESP + 16, 18, 6, 2, { f: '#11202e' }));
    // soporte: varilla vertical con nuez que sostiene la rampa
    if (a > 1.5 * DEG && a < 88.5 * DEG) {
        const k = 0.86, sx = HX + ux * LPX * k + Math.sin(a) * ESP, sy = HY + uy * LPX * k + Math.cos(a) * ESP;
        rect_(sx - 5, sy - 4, 10, HY + ESP - sy + 4, 4, { f: 'g:varilla', s: INK, sw: 2 });
        rect_(sx - 13, sy - 2, 26, 18, 4, { f: 'g:nuez', s: INK, sw: 2.2 });
        circ_(sx + 17, sy + 7, 5, { f: '#8fa9be', s: INK, sw: 1.8 });
    }
    // transportador de metacrilato en la bisagra
    const Rt = 128;
    forma(`M${HX} ${HY}L${HX + Rt} ${HY}A${Rt} ${Rt} 0 0 0 ${HX} ${HY - Rt}Z`, { f: radial(HX, HY, Rt, [[0, 'rgba(191,230,255,.05)'], [1, 'rgba(191,230,255,.17)']]), s: 'rgba(207,232,250,.55)', sw: 1.6 });
    for (let g = 0; g <= 90; g += 5) {
        const r1 = g % 30 === 0 ? Rt - 16 : g % 10 === 0 ? Rt - 11 : Rt - 6, c = Math.cos(g * DEG), sn = Math.sin(g * DEG);
        forma(`M${HX + c * r1} ${HY - sn * r1}L${HX + c * Rt} ${HY - sn * Rt}`, { s: 'rgba(220,239,255,.8)', sw: g % 30 === 0 ? 1.8 : 1.1 });
        if (g % 30 === 0 && g > 0) T(HX + c * (Rt + 16), HY - sn * (Rt + 16) + 5, g + '°', { fs: fz(15), a: 'middle', c: '#cfe3f3', sys: true });
    }
    // tablero girado: madera clara, regla grabada y canto de aluminio
    grupo({ x: HX, y: HY, rot: -a }, () => {
        rect_(-2, 2, LPX + 6, ESP + 4, 3, { f: INK, op: 0.5 });
        rect_(0, 0, LPX, ESP, 2.5, { f: 'g:tablero', s: INK, sw: 2.2 });
        forma(`M2 3.2H${LPX - 2}`, { s: '#f6dfb8', sw: 1.4, op: 0.8 });
        [0.11, 0.32, 0.52, 0.7, 0.89].forEach(k => forma(`M${k * LPX} 6c${LPX * 0.04} -2 ${LPX * 0.07} 2 ${LPX * 0.12} 0`, { s: '#8a5d2e', sw: 1, op: 0.45 }));
        rect_(0, ESP - 4, LPX, 4, 0, { f: 'g:canto', s: INK, sw: 1 });
        for (let i = 0; i <= 10; i++) forma(`M${i * LPX / 10} 0V${i % 5 === 0 ? 7 : 4}`, { s: '#5a3b1c', sw: 1.3 });
        // topes de los dos extremos
        rect_(-1, -9, 6, 10, 1.5, { f: '#8fa9be', s: INK, sw: 1.6 });
        rect_(LPX - 5, -9, 6, 10, 1.5, { f: '#8fa9be', s: INK, sw: 1.6 });
    });
    // bisagra
    circ_(HX, HY + ESP * 0.5, 7.5, { f: '#8fa9be', s: INK, sw: 2.2 });
    circ_(HX, HY + ESP * 0.5, 2.4, { f: INK });
    return { tx, ty };
}
// Bloque a una distancia d (m) de la bisagra (centro de la cara de abajo). mat: 'madera' | 'goma' | 'misterio' | 'lisa'
const BW0 = 78, BH0 = 46;
function bloque(a, d, mat, LPX, o = {}) {
    const k = LPX / 440, BW = BW0 * k, BHt = BH0 * k, [ux, uy] = U(a), [nx, ny] = NN(a);
    const jx = (o.jit || 0) * ux, jy = (o.jit || 0) * uy;
    const cx = HX + ux * d * LPX + jx, cy = HY + uy * d * LPX + jy;
    grupo({ x: cx, y: cy, rot: -a }, () => {
        rect_(-BW / 2 + 3, -BHt + 4, BW, BHt, 4, { f: INK, op: 0.45 });
        rect_(-BW / 2, -BHt, BW, BHt, 4, { f: 'g:bloque', s: o.aviso ? CO.FR : INK, sw: o.aviso ? 3.2 : 2.4 });
        forma(`M${-BW / 2 + 6 * k} ${-BHt + 12 * k}c${20 * k} ${-4 * k} ${40 * k} ${4 * k} ${66 * k} ${-1 * k}M${-BW / 2 + 6 * k} ${-BHt + 24 * k}c${22 * k} ${3 * k} ${40 * k} ${-3 * k} ${66 * k} ${1 * k}M${-BW / 2 + 6 * k} ${-BHt + 35 * k}c${18 * k} ${-3 * k} ${44 * k} ${3 * k} ${66 * k} ${-2 * k}`, { s: '#7d5126', sw: 1.2, op: 0.55 });
        forma(`M${-BW / 2 + 3} ${-BHt + 3}H${BW / 2 - 3}`, { s: '#f3d3a2', sw: 1.6, op: 0.8 });
        // gancho rampa arriba
        forma(`M${BW / 2} ${-BHt / 2}h${7 * k}`, { s: '#8fa9be', sw: 3 });
        circ_(BW / 2 + 11 * k, -BHt / 2, 4.5 * k, { s: '#8fa9be', sw: 2.6 });
        if (mat === 'goma' || mat === 'misterio') rect_(-BW / 2, -7 * k, BW, 7 * k, 2, { f: mat === 'goma' ? 'g:goma' : 'g:misterio', s: INK, sw: 1.6 });
        if (mat === 'misterio') T(0, -BHt / 2 + 6 * k, '?', { fs: 18 * k, w: 700, a: 'middle', c: '#0f4a43', fija: true });
    });
    return { gx: cx + nx * BHt / 2, gy: cy + ny * BHt / 2, cx, cy, BW, BHt, hookX: cx + ux * (BW / 2 + 15 * k) + nx * BHt / 2, hookY: cy + uy * (BW / 2 + 15 * k) + ny * BHt / 2 };
}
// Vector con borde de tinta (o discontinuo, para las componentes) y rótulo
function vector(x1, y1, dx, dy, col, lab, o = {}) {
    const x2 = x1 + dx, y2 = y1 + dy, L = Math.hypot(dx, dy);
    if (L < 2) return;
    if (o.disc) flecha(x1, y1, x2, y2, col, 3, 12, false, [8, 6]);
    else flecha(x1, y1, x2, y2, col, o.w || 4.2, 14, true);
    if (lab) etiqueta(x2 + (o.lx || 0), y2 + (o.ly || 0), lab, col, o.an || 'middle', fz(o.fs || 15));
}
function cotaV(x, y1, y2, lab, col) {
    forma(`M${x} ${y1}V${y2}`, { s: col, sw: 2, dash: [6, 5] });
    forma(`M${x - 6} ${y1}H${x + 6}M${x - 6} ${y2}H${x + 6}`, { s: col, sw: 2 });
    const izq = x + 16 + anchoT(lab, { fs: fz(15), w: 700 }) > AW - 14;
    etiqueta(izq ? x - 8 : x + 8, (y1 + y2) / 2, lab, col, izq ? 'end' : 'start', fz(15));
}
// Dinamómetro paralelo a la rampa, enganchado al gancho del bloque
function dinamometro(b, a, F, Fmax) {
    const [ux, uy] = U(a), L = 118, x0 = b.hookX, y0 = b.hookY;
    const ext = 8 + 30 * Math.min(1, F / Fmax);              // el muelle se estira con la fuerza
    grupo({ x: x0, y: y0, rot: -a }, () => {
        // gancho y varilla interior con escala
        forma(`M0 0h${10}`, { s: '#8fa9be', sw: 2.6 });
        rect_(10, -3, ext + 8, 6, 2, { f: '#f4f1de', s: INK, sw: 1.2 });
        for (let i = 0; i < 6; i++) forma(`M${12 + i * (ext / 6)} -3v6`, { s: '#a5281b', sw: 1 });
        // tubo
        rect_(10 + ext, -9, L - ext, 18, 6, { f: 'g:tubo', s: INK, sw: 2.2 });
        forma(`M${14 + ext} -5H${L + 6}`, { s: '#fff', sw: 1.4, op: 0.7 });
        // anilla de tirar
        circ_(L + 20, 0, 8, { s: '#8fa9be', sw: 3 });
    });
    const xe = x0 + ux * (L + 34), ye = y0 + uy * (L + 34);
    return { xe, ye };
}
