/* Motor de desenho: cada quadro é calculado só a partir do tempo t (em segundos).
   Mesmo t = mesmo desenho. Palco de 540 x 960 (9:16). */
const Motor = (() => {
  const W = 540, H = 960, CHAO = 640, PE = 735;
  const LINHA = '#3a1f2d', CREME = '#fdf0d2', AMARELO = '#ffd23f', TOMATE = '#dc4155';
  const TAU = Math.PI * 2;
  const acaso = n => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
  const limitar = (v, a, b) => Math.max(a, Math.min(b, v));
  const suave = p => { p = limitar(p, 0, 1); return p * p * (3 - 2 * p); };

  const HORAS = {
    entardecer: { ceu: ['#3b2f86', '#7d4f9f', '#f08a78'], chao: '#8b689c', astro: '#fde7a3', casa: '#23265f', longe: '#5b4a94', estrelas: .7 },
    noite: { ceu: ['#191a52', '#2c2b82', '#54479c'], chao: '#544a8c', astro: '#fde7a3', casa: '#15173f', longe: '#33337c', estrelas: 1 },
    dia: { ceu: ['#5cc0e6', '#a5e0ea', '#fdf0d2'], chao: '#e6c89d', astro: '#ffd563', casa: '#4d8fb5', longe: '#8cc9dc', estrelas: 0 }
  };
  const PESSOAS = {
    menino: { s: .84, pele: '#9a5f3c', cabelo: '#33211f', estilo: 'cachos', blusa: '#ffc53d', perna: '#3b6ea5', estrela: 1 },
    menina: { s: .84, pele: '#b87a50', cabelo: '#33211f', estilo: 'coques', blusa: '#ffc53d', perna: '#3b6ea5', casaco: 1 },
    vo: { s: .96, pele: '#eebb95', cabelo: '#cfcdd8', estilo: 'coque', blusa: '#8a55b0', perna: '#eebb95', saia: '#2c8b7d', oculos: 1 },
    velhinho: { s: 1, pele: '#f5c39e', cabelo: '#f2eee9', estilo: 'boina', blusa: '#477da8', perna: '#5b4561', oculos: 1, bigode: 1, casaco: 1, cachecol: 1 }
  };

  /* ---------- utilidades de traço ---------- */
  const el = (c, x, y, rx, ry = rx, r = 0) => { c.beginPath(); c.ellipse(x, y, rx, ry, r, 0, TAU); };
  const pinta = (c, cor, lw = 5) => { if (cor) { c.fillStyle = cor; c.fill(); } if (lw) { c.lineWidth = lw; c.strokeStyle = LINHA; c.stroke(); } };
  const cx = (c, x, y, w, h, r = 6) => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  const tubo = (c, faz, cor, w) => { faz(); c.strokeStyle = LINHA; c.lineWidth = w + 10; c.stroke(); faz(); c.strokeStyle = cor; c.lineWidth = w; c.stroke(); };
  const risco = (c, pts, w = 5, cor = LINHA) => { c.beginPath(); c.moveTo(pts[0], pts[1]); if (pts.length === 6) c.quadraticCurveTo(pts[2], pts[3], pts[4], pts[5]); else c.lineTo(pts[2], pts[3]); c.strokeStyle = cor; c.lineWidth = w; c.stroke(); };
  const coracao = (c, x, y, s, cor = TOMATE, lw = 4) => {
    c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(0, 14);
    c.bezierCurveTo(-26, -4, -14, -22, 0, -9); c.bezierCurveTo(14, -22, 26, -4, 0, 14); c.closePath(); pinta(c, cor, lw); c.restore();
  };
  const fechado = t => ((t + 1.1) % 3.3) < .15;

  /* ---------- gato ---------- */
  function gato(c, o) {
    const { t, emocao: e, mov, cor = '#ef9335', risca = '#c96a1a' } = o;
    const ar = mov.respira ? Math.sin(t * 2.4) * .014 : 0;
    const rabo = mov.rabo ? Math.sin(t * 2.1) * 20 : 0;
    const pulo = mov.respira && e === 'surpreso' ? Math.max(0, Math.sin(t * 9)) * 6 * Math.max(0, 1 - t) : 0;
    c.fillStyle = 'rgba(40,16,50,.25)'; el(c, 0, 2, 112, 13); c.fill();
    c.save(); c.translate(0, -pulo); c.scale(1 - ar, 1 + ar);
    tubo(c, () => { c.beginPath(); c.moveTo(68, -20); c.bezierCurveTo(130, -14, 150, -50, 136 + rabo, -112); }, cor, 24);
    const corpo = () => { c.beginPath(); c.moveTo(-62, -160); c.quadraticCurveTo(-92, -70, -90, -14); c.quadraticCurveTo(-90, 0, -70, 0);
      c.lineTo(72, 0); c.quadraticCurveTo(90, 0, 90, -14); c.quadraticCurveTo(90, -70, 62, -160); c.closePath(); };
    corpo(); c.fillStyle = cor; c.fill();
    c.save(); c.clip(); c.fillStyle = 'rgba(110,50,50,.22)'; c.beginPath(); c.moveTo(38, -170); c.lineTo(48, 5); c.lineTo(110, 5); c.lineTo(110, -170); c.fill();
    c.fillStyle = CREME; el(c, 0, -140, 40, 66); c.fill(); c.restore(); corpo(); pinta(c, null);
    for (const x of [-32, 32]) { el(c, x, -10, 27, 16); pinta(c, cor); risco(c, [x - 6, -12, x - 6, -2], 3.5); risco(c, [x + 7, -12, x + 7, -2], 3.5); }
    c.save(); c.translate(0, -238); c.rotate(mov.respira ? Math.sin(t * 1.1) * .025 : 0);
    for (const s of [-1, 1]) {
      c.beginPath(); c.moveTo(s * 112, -20); c.quadraticCurveTo(s * 112, -90, s * 102, -122); c.quadraticCurveTo(s * 66, -110, s * 34, -78); c.closePath(); pinta(c, cor);
      c.beginPath(); c.moveTo(s * 100, -48); c.lineTo(s * 96, -96); c.lineTo(s * 66, -78); c.closePath(); c.fillStyle = '#f7a09a'; c.fill();
    }
    el(c, 0, 0, 124, 97); c.fillStyle = cor; c.fill();
    c.save(); c.clip();
    c.fillStyle = 'rgba(110,50,50,.13)'; el(c, 150, 40, 84, 130); c.fill();
    c.fillStyle = CREME; el(c, -27, 56, 36, 29); c.fill(); el(c, 27, 56, 36, 29); c.fill(); el(c, 0, 78, 44, 26); c.fill();
    risco(c, [0, -92, 0, -52], 11, risca); risco(c, [-40, -88, -26, -52], 11, risca); risco(c, [40, -88, 26, -52], 11, risca);
    for (const s of [-1, 1]) { risco(c, [s * 122, 8, s * 96, 14], 9, risca); risco(c, [s * 118, 32, s * 92, 34], 9, risca); }
    c.restore(); el(c, 0, 0, 124, 97); pinta(c, null);
    for (const s of [-1, 1]) { risco(c, [s * 60, 48, s * 158, 32], 3); risco(c, [s * 60, 58, s * 162, 60], 3); }
    const fecha = e === 'feliz' || e === 'dormindo' || (mov.pisca && fechado(t));
    const olhar = mov.pisca ? Math.sin(t * .8) * 4 : 0;
    for (const s of [-1, 1]) {
      const x = s * 53, y = 4;
      if (fecha) { risco(c, e === 'feliz' ? [x - 26, y + 8, x, y - 26, x + 26, y + 8] : [x - 26, y, x, y + 20, x + 26, y], 6.5); continue; }
      el(c, x, y, 34); c.fillStyle = '#8ecb4b'; c.fill(); c.save(); c.clip();
      c.fillStyle = 'rgba(40,90,30,.35)'; el(c, x, y - 26, 36, 22); c.fill();
      const p = e === 'bravo' ? 17 : e === 'surpreso' ? 20 : 25;
      c.fillStyle = '#241418'; el(c, x + olhar, y + 2, p, p * 1.05); c.fill();
      c.fillStyle = '#fff'; el(c, x - 9 + olhar, y - 9, 8.5); c.fill(); el(c, x + 9 + olhar, y + 12, 4); c.fill();
      if (e === 'triste' || e === 'bravo') {
        const d = e === 'triste' ? -s : s; c.fillStyle = cor; c.beginPath(); c.moveTo(x - 40, y - 40); c.lineTo(x + 40, y - 40); c.lineTo(x + 40, y - 10 - d * 11); c.lineTo(x - 40, y - 10 + d * 11); c.fill();
        risco(c, [x - 40, y - 10 + d * 11, x + 40, y - 10 - d * 11], 5);
      }
      c.restore(); el(c, x, y, 34); pinta(c, null);
    }
    c.beginPath(); c.moveTo(-12, 34); c.quadraticCurveTo(0, 28, 12, 34); c.quadraticCurveTo(8, 47, 0, 49); c.quadraticCurveTo(-8, 47, -12, 34); c.closePath(); pinta(c, '#ef6f78', 4);
    if (e === 'triste') risco(c, [-16, 74, 0, 58, 16, 74], 5);
    else if (e === 'surpreso') { el(c, 0, 69, 10, 13); pinta(c, '#7a2036', 4.5); }
    else if (e === 'feliz') { c.beginPath(); c.moveTo(-19, 57); c.quadraticCurveTo(0, 63, 19, 57); c.quadraticCurveTo(14, 84, 0, 84); c.quadraticCurveTo(-14, 84, -19, 57); c.closePath(); pinta(c, '#b52f48', 4.5); }
    else { risco(c, [-20, 57, -11, 70, 0, 58], 4.5); risco(c, [0, 58, 11, 70, 20, 57], 4.5); }
    c.restore(); c.restore();
  }

  /* ---------- pessoas ---------- */
  function pessoa(c, o) {
    const { t, emocao: e, mov, p } = o, ar = mov.respira ? Math.sin(t * 2 + 1) : 0;
    c.fillStyle = 'rgba(40,16,50,.25)'; el(c, 0, 2, 94, 12); c.fill();
    for (const s of [-1, 1]) { cx(c, s * 27 - 18, -80, 36, 72, 4); pinta(c, p.perna); cx(c, s * 29 - 25, -20, 50, 22, 11); pinta(c, p.saia ? TOMATE : '#3b2436'); }
    c.save(); c.translate(0, ar * 1.6);
    const mao = e === 'feliz' ? [118, -230 + ar * 9] : e === 'surpreso' ? [104, -170] : [98, -92 + ar * 3];
    const braco = (s, m) => { tubo(c, () => { c.beginPath(); c.moveTo(s * 52, -190); c.quadraticCurveTo(s * 100, -150, s * m[0], m[1]); }, p.blusa, 26); el(c, s * m[0], m[1], 16); pinta(c, p.pele); };
    braco(-1, [94, -94 - ar * 3]);
    if (p.saia) { c.beginPath(); c.moveTo(-52, -140); c.lineTo(-82, -52); c.quadraticCurveTo(0, -38, 82, -52); c.lineTo(52, -140); c.closePath(); pinta(c, p.saia); }
    const tronco = () => { c.beginPath(); c.moveTo(-48, -222); c.lineTo(p.saia ? -62 : -78, p.saia ? -112 : -62); c.quadraticCurveTo(0, p.saia ? -98 : -50, p.saia ? 62 : 78, p.saia ? -112 : -62); c.lineTo(48, -222); c.closePath(); };
    tronco();
    c.fillStyle = p.blusa; c.fill(); c.save(); c.clip(); c.fillStyle = 'rgba(60,20,60,.17)'; c.fillRect(34, -230, 70, 190); c.restore(); tronco(); pinta(c, null);
    if (p.casaco || p.saia) { risco(c, [0, -216, 0, p.saia ? -108 : -58], 4); for (let i = 0; i < 3; i++) { c.fillStyle = CREME; el(c, 13, -182 + i * (p.saia ? 26 : 38), 5); c.fill(); } }
    if (p.estrela) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 11 : 24; c.lineTo(Math.cos(a) * r, -138 + Math.sin(a) * r); } c.closePath(); pinta(c, '#ef6b3b', 4); }
    braco(1, mao);
    if (p.cachecol) { cx(c, -54, -228, 108, 26, 13); pinta(c, '#e0a92e'); }
    c.translate(0, -304); c.rotate(mov.respira ? Math.sin(t * .9 + 2) * .022 : 0);
    if (p.estilo === 'coques') for (const s of [-1, 1]) { el(c, s * 88, -66, 40); pinta(c, p.cabelo); }
    if (p.estilo === 'coque') { el(c, 0, -112, 32, 28); pinta(c, p.cabelo); }
    for (const s of [-1, 1]) { el(c, s * 101, 8, 15, 19); pinta(c, p.pele); }
    el(c, 0, 0, 103, 90); c.fillStyle = p.pele; c.fill();
    c.save(); c.clip(); c.fillStyle = 'rgba(90,20,40,.1)'; el(c, 122, 30, 70, 120); c.fill();
    c.fillStyle = p.cabelo;
    if (p.estilo === 'boina') { c.fillRect(-110, -40, 24, 56); c.fillRect(86, -40, 24, 56); }
    else { c.beginPath(); c.moveTo(-120, -4); c.quadraticCurveTo(-78, -46, 0, -48); c.quadraticCurveTo(78, -46, 120, -4); c.lineTo(120, -120); c.lineTo(-120, -120); c.closePath(); pinta(c, p.cabelo, 4); }
    c.fillStyle = 'rgba(232,70,80,.36)'; el(c, -64, 34, 18, 12); c.fill(); el(c, 64, 34, 18, 12); c.fill(); c.restore(); el(c, 0, 0, 103, 90); pinta(c, null);
    if (p.estilo === 'cachos') { for (let i = 0; i < 9; i++) { const a = Math.PI * (1.03 + i * .1175); el(c, Math.cos(a) * 92, Math.sin(a) * 80, 27); pinta(c, p.cabelo); } c.fillStyle = p.cabelo; el(c, 0, -56, 82, 25); c.fill(); }
    if (p.estilo === 'boina') { c.beginPath(); c.moveTo(-104, -48); c.bezierCurveTo(-116, -124, 116, -128, 106, -48); c.closePath(); pinta(c, '#7b4a2d'); cx(c, -118, -60, 236, 22, 11); pinta(c, '#5f3722'); }
    const fecha = e === 'feliz' || e === 'dormindo' || (mov.pisca && fechado(t + 1.4));
    for (const s of [-1, 1]) {
      const x = s * 38, y = 4, g = e === 'surpreso' ? 1.3 : 1;
      if (fecha) risco(c, e === 'feliz' ? [x - 15, y + 5, x, y - 15, x + 15, y + 5] : [x - 15, y, x, y + 12, x + 15, y], 5.5);
      else { c.fillStyle = '#241418'; el(c, x, y, 11 * g, 15 * g); c.fill(); c.fillStyle = '#fff'; el(c, x - 4, y - 6, 4.6); c.fill(); el(c, x + 4, y + 6, 2.2); c.fill(); }
      if (p.oculos) { el(c, x, y + 1, 27); c.lineWidth = 4.5; c.strokeStyle = p.bigode ? '#a8792c' : LINHA; c.stroke(); }
      const b = e === 'triste' ? -7 : e === 'bravo' ? 8 : 0, alto = e === 'surpreso' ? 40 : 32;
      if (e !== 'neutro' && e !== 'dormindo') risco(c, [x - s * 14, y - alto + b, x + s * 14, y - alto - b], 5);
    }
    if (p.oculos) risco(c, [-11, 2, 0, -4, 11, 2], 4.5, p.bigode ? '#a8792c' : LINHA);
    risco(c, [-6, 24, 0, 31, 6, 24], 4.5);
    if (p.bigode) { c.beginPath(); c.moveTo(0, 36); c.bezierCurveTo(24, 24, 44, 40, 56, 52); c.bezierCurveTo(30, 62, 12, 58, 0, 50); c.bezierCurveTo(-12, 58, -30, 62, -56, 52); c.bezierCurveTo(-44, 40, -24, 24, 0, 36); c.closePath(); pinta(c, '#fff'); }
    const by = p.bigode ? 14 : 0;
    if (e === 'triste' || e === 'bravo') risco(c, [-15, 58 + by, 0, 43 + by, 15, 58 + by], 5.5);
    else if (e === 'surpreso') { el(c, 0, 55 + by, 11, 14); pinta(c, '#7a2036', 4.5); }
    else if (e === 'feliz') { c.beginPath(); c.moveTo(-23, 44 + by); c.quadraticCurveTo(0, 50 + by, 23, 44 + by); c.quadraticCurveTo(15, 72 + by, 0, 72 + by); c.quadraticCurveTo(-15, 72 + by, -23, 44 + by); c.closePath(); pinta(c, '#b52f48', 4.5); }
    else risco(c, [-16, 46 + by, 0, 59 + by, 16, 46 + by], 5.5);
    c.restore();
  }

  /* ---------- cenários ---------- */
  function relogio(c, x, y, r, t, aro = CREME) {
    el(c, x, y, r); pinta(c, aro, 6); el(c, x, y, r * .86); c.fillStyle = CREME; c.fill();
    for (let i = 0; i < 12; i++) { const a = i * TAU / 12; risco(c, [x + Math.cos(a) * r * .72, y + Math.sin(a) * r * .72, x + Math.cos(a) * r * .8, y + Math.sin(a) * r * .8], r * .05); }
    risco(c, [x, y, x, y + r * .45], r * .1); risco(c, [x, y, x, y - r * .66], r * .07);
    const s = Math.floor(t) * TAU / 60; risco(c, [x, y, x + Math.sin(s) * r * .68, y - Math.cos(s) * r * .68], r * .035, TOMATE);
    c.fillStyle = TOMATE; el(c, x, y, r * .08); c.fill();
  }
  function casas(c, h, longe) {
    const cor = longe ? h.longe : h.casa, n = longe ? 8 : 7;
    for (let i = -1; i < n; i++) {
      const w = longe ? 76 : 88, x = i * (w + (longe ? 4 : 5)) + (longe ? -20 : -8), a = (longe ? 210 : 120) + acaso(i + (longe ? 40 : 7)) * 100, y = CHAO - a;
      c.fillStyle = cor; c.fillRect(x, y, w, a + 4); c.beginPath(); c.moveTo(x - 9, y + 1); c.lineTo(x + w / 2, y - 46); c.lineTo(x + w + 9, y + 1); c.fill();
      c.fillStyle = h.estrelas ? '#ffd166' : '#e6f7f6';
      if (!longe) for (let k = 0; k < 4; k++) if (acaso(i * 9 + k) > .3) c.fillRect(x + 17 + (k % 2) * 32, y + 22 + (k >> 1) * 38, 21, 25);
    }
  }
  const FUNDOS = {
    estacao(c, h, t) {
      c.fillStyle = h.chao; c.fillRect(-60, CHAO, 660, 400);
      c.fillStyle = '#54356b'; c.fillRect(-60, CHAO, 660, 22); c.fillStyle = '#ffd166'; c.fillRect(-60, CHAO + 7, 660, 8); risco(c, [-60, CHAO, 600, CHAO], 5); risco(c, [-60, CHAO + 22, 600, CHAO + 22], 5);
      for (const y of [568, 602, 648]) { cx(c, 318, y, 260, y > 620 ? 22 : 26, 5); pinta(c, y > 620 ? '#cd8a48' : '#a9642f'); }
      cx(c, 345, 670, 16, 46, 4); pinta(c, '#4d2b3a');
      c.fillStyle = '#23265f'; c.fillRect(-60, -20, 660, 84); risco(c, [-60, 64, 600, 64], 5);
      for (let i = -1; i < 11; i++) { c.beginPath(); c.moveTo(i * 54, 64); c.lineTo(i * 54 + 54, 64); c.arc(i * 54 + 27, 66, 27, 0, Math.PI); c.closePath(); pinta(c, i % 2 ? TOMATE : CREME, 4); }
      risco(c, [70, 92, 70, 142], 4); risco(c, [170, 92, 170, 142], 4); cx(c, 34, 142, 172, 50, 9); pinta(c, CREME);
      c.fillStyle = LINHA; c.font = '800 25px Poppins, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ESTAÇÃO', 120, 169);
      risco(c, [430, 92, 430, 140], 5); relogio(c, 430, 184, 45, t);
    },
    cidade(c, h) { c.fillStyle = h.chao; c.fillRect(-60, CHAO, 660, 400); risco(c, [-60, CHAO, 600, CHAO], 5); c.fillStyle = 'rgba(40,16,60,.16)'; c.fillRect(-60, CHAO + 3, 660, 18); },
    torre(c, h, t) {
      FUNDOS.cidade(c, h); c.beginPath(); c.moveTo(160, CHAO); c.lineTo(175, 200); c.lineTo(365, 200); c.lineTo(380, CHAO); c.closePath(); pinta(c, h.estrelas ? '#845898' : '#c77a6c');
      c.fillStyle = 'rgba(40,16,60,.2)'; for (let i = 0; i < 9; i++) c.fillRect(190 + acaso(i) * 130, 380 + i * 27, 28, 12);
      c.beginPath(); c.moveTo(146, 202); c.lineTo(270, 84); c.lineTo(394, 202); c.closePath(); pinta(c, h.estrelas ? '#54307a' : '#a34a4a'); relogio(c, 270, 292, 72, t, '#b98235');
    },
    rua(c, h) {
      const cores = h.estrelas ? ['#8a4b77', '#377c86', '#b0653f', '#58529b'] : ['#ee8f86', '#5fc0b4', '#f7c25c', '#9c8fdb'];
      for (let i = 0; i < 4; i++) {
        const x = -14 + i * 143, a = 300 + acaso(i + 3) * 90, y = CHAO - a; c.beginPath(); c.rect(x, y, 140, a); pinta(c, cores[i]);
        c.beginPath(); c.moveTo(x - 12, y + 3); c.lineTo(x + 70, y - 62); c.lineTo(x + 152, y + 3); c.closePath(); pinta(c, h.estrelas ? '#6c2f49' : '#c2503f');
        for (const k of [0, 1]) { cx(c, x + 21 + k * 58, y + 36, 40, 58, [20, 20, 3, 3]); pinta(c, h.estrelas ? '#ffc857' : '#e6f7f6', 4); risco(c, [x + 41 + k * 58, y + 38, x + 41 + k * 58, y + 94], 3); }
        cx(c, x + 42, CHAO - 118, 56, 118, [28, 28, 0, 0]); pinta(c, '#69402f'); c.fillStyle = AMARELO; el(c, x + 87, CHAO - 54, 4.5); c.fill();
      }
      c.fillStyle = h.chao; c.fillRect(-60, CHAO, 660, 400); risco(c, [-60, CHAO, 600, CHAO], 5); c.fillStyle = 'rgba(50,20,60,.13)';
      for (let l = 0; l < 9; l++) for (let i = -1; i < 7; i++) { cx(c, i * 96 + (l % 2) * 48, CHAO + 14 + l * 38, 86, 28, 9); c.fill(); }
    },
    sala(c, h) {
      c.fillStyle = '#c88a63'; c.fillRect(-60, -60, 660, 720); c.fillStyle = 'rgba(120,55,50,.17)'; for (let i = 0; i < 9; i++) c.fillRect(i * 66 - 10, -60, 30, 720);
      cx(c, 312, 180, 176, 210, 8); pinta(c, '#6b3f2c', 6); c.save(); cx(c, 326, 194, 148, 182, 3); c.clip(); const g = c.createLinearGradient(0, 194, 0, 376); h.ceu.forEach((k, i) => g.addColorStop(i / 2, k)); c.fillStyle = g; c.fillRect(326, 194, 148, 182); c.fillStyle = h.astro; el(c, 432, 246, 25); c.fill(); c.restore(); cx(c, 326, 194, 148, 182, 3); pinta(c, null, 4); risco(c, [400, 194, 400, 376], 5); risco(c, [326, 285, 474, 285], 5);
      cx(c, 74, 210, 118, 132, 6); pinta(c, '#dba63a'); cx(c, 90, 226, 86, 100, 2); pinta(c, '#9fd8d2', 4); c.save(); cx(c, 90, 226, 86, 100, 2); c.clip(); c.translate(133, 392); c.scale(.4, .4); gato(c, { t: 0, emocao: 'feliz', mov: {} }); c.restore();
      c.fillStyle = '#74432f'; c.fillRect(-60, CHAO - 10, 660, 400); risco(c, [-60, CHAO - 10, 600, CHAO - 10], 6); for (const y of [720, 800, 880]) risco(c, [-60, y, 600, y], 2.5, 'rgba(40,16,30,.35)');
      el(c, 270, 742, 252, 50); pinta(c, '#b7354f'); el(c, 270, 742, 212, 38); c.lineWidth = 9; c.strokeStyle = '#eeb04b'; c.stroke();
    }
  };

  function clima(c, tipo, t) {
    if (tipo === 'chuva') { c.fillStyle = 'rgba(35,40,90,.25)'; c.fillRect(0, 0, W, H); for (let i = 0; i < 70; i++) { const v = 800 + acaso(i) * 500, y = (acaso(i + 90) * 1100 + t * v) % 1100 - 90, x = acaso(i + 200) * 640 - y * .12; risco(c, [x, y, x - 6, y + 42], 2.8, 'rgba(190,220,255,.6)'); } }
    if (tipo === 'neve') for (let i = 0; i < 70; i++) { const y = (acaso(i + 9) * 1000 + t * (50 + acaso(i) * 70)) % 1000 - 20, x = acaso(i + 50) * W + Math.sin(t * 1.3 + i) * 16; c.fillStyle = '#fff'; el(c, x, y, 2.5 + acaso(i + 5) * 5); c.fill(); }
    if (tipo === 'coracoes') for (let i = 0; i < 8; i++) { const p = (t * .27 + i / 8) % 1; c.globalAlpha = Math.min(1, (1 - p) * 2.2) * Math.min(1, p * 8); coracao(c, 80 + acaso(i + 2) * 380 + Math.sin(t * 2 + i) * 13, 600 - p * 520, 1 + acaso(i) * .8); c.globalAlpha = 1; }
  }
  function fogos(c, t) {
    const cor = ['#ffd23f', '#ff6f91', '#7fe0ff', '#c79bff'];
    for (let i = 0; i < 4; i++) { const T = t * .55 + i * .27 + .3, k = Math.floor(T), p = T - k, x = 90 + acaso(k * 7 + i) * 360, y = 130 + acaso(k * 5 + i * 3) * 220, r = 125 * (1 - Math.pow(1 - p, 3));
      c.globalAlpha = 1 - suave((p - .45) / .55); for (let a = 0; a < 18; a++) { const q = a * TAU / 18; for (const m of [.45, .75, 1]) { c.fillStyle = m === 1 ? '#fff' : cor[(i + k) % 4]; el(c, x + Math.cos(q) * r * m, y + Math.sin(q) * r * m + p * p * 26, 2 + 2.6 * m); c.fill(); } } c.globalAlpha = 1; }
  }

  const VIDA = { respira: 1, pisca: 1, rabo: 1, camera: 1 };
  /* Desenha uma cena no tempo t. dur = duração do plano. */
  function cena(c, s, t, dur = 4, op = {}) {
    const h = HORAS[s.hora] || HORAS.entardecer, mov = op.mov || VIDA, some = op.some || {};
    const elenco = (s.elenco || []).slice(0, 3), n = elenco.length;
    const posX = i => n === 1 ? 270 : n === 2 ? [172, 372][i] : [105, 275, 440][i];
    const esc = q => (q === 'gato' ? .88 : PESSOAS[q].s) * (n === 3 ? .82 : 1);
    const p = mov.camera ? suave(t / dur) : 0;
    const base = { aberto: 1, medio: 1.2, close: 1.85 }[s.plano] || 1, z = base * (1 + p * .08) * (op.zoom || 1);
    const cab = n ? PE - (elenco[0] === 'gato' ? 225 : 285) * esc(elenco[0]) : 500;
    const fx = s.plano === 'close' && n ? posX(0) : 270, fy = s.plano === 'close' ? cab : s.plano === 'medio' ? 575 : 480, sy = s.plano === 'close' ? 420 : 480;
    const camada = (prof, faz) => { const k = 1 + (z - 1) * prof, x = 270 + (fx - 270) * prof, y = 480 + (fy - 480) * prof; c.save(); c.translate(limitar(270 - x * k, W - W * k, 0), limitar(sy - y * k, H - H * k, 0)); c.scale(k, k); faz(); c.restore(); };
    c.save(); c.beginPath(); c.rect(0, 0, W, H); c.clip(); c.lineCap = c.lineJoin = 'round';
    c.fillStyle = '#efe3cc'; c.fillRect(0, 0, W, H);
    if (!some.ceu) { const g = c.createLinearGradient(0, 0, 0, CHAO + 30); h.ceu.forEach((k, i) => g.addColorStop([0, .5, 1][i], k)); c.fillStyle = g; c.fillRect(0, 0, W, H);
      for (let i = 0; i < 54 * h.estrelas; i++) { c.globalAlpha = .45 + .5 * Math.abs(Math.sin(t * .9 + i)); c.fillStyle = '#fff'; el(c, acaso(i) * W, acaso(i + 70) * 460, 1.2 + acaso(i + 30) * 2.2); c.fill(); } c.globalAlpha = 1; }
    if (s.fundo !== 'sala') {
      if (!some.astro) camada(.35, () => { c.fillStyle = h.astro; el(c, 335, 330, 104); c.fill(); });
      if (s.clima === 'fogos') fogos(c, t);
      if (!some.casas) { camada(.5, () => casas(c, h, true)); camada(.72, () => casas(c, h, false)); }
    }
    if (!some.palco) camada(1, () => FUNDOS[s.fundo in FUNDOS ? s.fundo : 'cidade'](c, h, t));
    if (!some.elenco) camada(1, () => elenco.map((q, i) => [q, i]).sort((a, b) => (a[0] === 'gato') - (b[0] === 'gato')).forEach(([q, i]) => {
      c.save(); c.translate(posX(i), PE + (q === 'gato' && n > 1 ? 12 : 0)); c.scale(esc(q), esc(q));
      const o = { t: t + i * .7, emocao: s.emocao || 'neutro', mov, cor: s.cor, risca: s.risca, p: PESSOAS[q] }; q === 'gato' ? gato(c, o) : pessoa(c, o); c.restore();
    }));
    if (!some.clima) clima(c, s.clima, t);
    c.restore();
  }

  /* ---------- legenda ---------- */
  function legendas(texto) {
    const palavras = String(texto || '').trim().split(/\s+/).filter(Boolean), grupos = []; let g = [], T = 0;
    const fecha = () => { if (g.length) { grupos.push({ ini: g[0].ini, fim: T, palavras: g }); g = []; } };
    for (const w of palavras) {
      if (g.length >= 4 || (g.length && g.map(x => x.w).join(' ').length + w.length > 19)) fecha();
      const pausa = /[.!?…]["”]?$/.test(w) ? .42 : /[,:;]$/.test(w) ? .2 : 0, d = .16 + w.length * .043;
      g.push({ w, ini: T }); T += d + pausa; if (pausa) fecha();
    }
    fecha(); return { grupos, dur: T };
  }
  function legenda(c, L, t) {
    const g = L.grupos.find(x => t >= x.ini && t < x.fim); if (!g) return;
    const txt = g.palavras.map(x => x.w).join(' '), ativa = g.palavras.filter(x => x.ini <= t).length - 1;
    let px = 45; c.save(); c.font = `800 ${px}px Poppins, sans-serif`; px *= Math.min(1, 480 / c.measureText(txt).width);
    c.translate(270, 812); const pop = .86 + .14 * suave((t - g.ini) / .12); c.scale(pop, pop);
    c.font = `800 ${px}px Poppins, sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'left'; c.lineJoin = 'round';
    let x = -c.measureText(txt).width / 2; const pos = g.palavras.map(q => { const r = x; x += c.measureText(q.w + ' ').width; return r; });
    c.lineWidth = px * .36; c.strokeStyle = '#1f1022'; g.palavras.forEach((q, i) => c.strokeText(q.w, pos[i], 0));
    g.palavras.forEach((q, i) => { c.fillStyle = i === ativa ? AMARELO : '#fff'; c.fillText(q.w, pos[i], 0); }); c.restore();
  }
  const duracao = s => Math.max(1.6, legendas(s.texto).dur + .25);
  const total = cs => cs.reduce((a, s) => a + duracao(s), 0);
  function filme(c, cs, t) {
    let i = 0; while (i < cs.length - 1 && t >= duracao(cs[i])) t -= duracao(cs[i++]);
    const s = cs[i]; if (!s) return 0; cena(c, s, t, duracao(s)); legenda(c, legendas(s.texto), t); return i;
  }
  return { W, H, cena, legendas, legenda, duracao, total, filme };
})();
