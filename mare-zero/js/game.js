// Simulação: rodadas, combate, habilidades e bots. Não depende de tela.
const G = { ents: [], score: [0, 0], round: 0, phase: 'menu', t: 0, time: 0, atk: 1, smokes: [], slows: [], tempWalls: [], shots: [], fly: [], strikes: [], drops: [], spike: null, lossRun: [0, 0], level: LEVELS.normal, plan: null, over: false, on: {} };
const emit = (n, ...a) => G.on[n] && G.on[n](...a);
const rand = (a, b) => a + Math.random() * (b - a), choice = a => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const eyeY = e => e.pos.y + (e.crouchK ? 1.62 - .5 * e.crouchK : 1.62);
const dirOf = (yaw, pitch) => { const c = Math.cos(pitch); return { x: -Math.sin(yaw) * c, y: Math.sin(pitch), z: -Math.cos(yaw) * c }; };
const isAtk = e => e.team === G.atk, foes = e => G.ents.filter(o => o.team !== e.team), alive = t => G.ents.filter(e => e.team === t && e.alive);

const BOT_NAMES = ['Caju', 'Pipa', 'Tatuí', 'Dendê', 'Garoa', 'Mandacaru', 'Biju'];
function newMatch(agent, level) {
  G.level = LEVELS[level] || LEVELS.normal; G.score = [0, 0]; G.round = 0; G.lossRun = [0, 0]; G.over = false; G.time = 0;
  G.atk = Math.random() < .5 ? 0 : 1; G.ents = [];
  const mine = [agent, ...AGENT_IDS.filter(a => a !== agent)], theirs = [...AGENT_IDS].sort(() => Math.random() - .5);
  for (let i = 0; i < 8; i++) { const team = i < 4 ? 0 : 1, a = team ? theirs[i - 4] : mine[i];
    G.ents.push({ id: i, team, agent: a, isPlayer: i === 0, name: i === 0 ? 'Você' : BOT_NAMES[i - 1], pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, yaw: 0, pitch: 0, money: 0, k: 0, d: 0, a: 0, ult: 0, pri: null, sec: 'pingo', cur: 'pingo', armor: 0, alive: false, ammo: {}, q: 0, e: 1, in: {}, ai: {} }); }
  emit('match'); startRound();
}
function giveAmmo(e, w) { e.ammo[w] = { m: WEAPONS[w].mag, r: WEAPONS[w].res }; }
function startRound() {
  G.round++;
  const reset = G.round === 1 || G.round === RULES.half + 1;
  if (G.round === RULES.half + 1) { G.atk = 1 - G.atk; G.lossRun = [0, 0]; }
  G.smokes = []; G.slows = []; G.fly = []; G.strikes = []; G.drops = []; G.tempWalls = []; temp.fill(0);
  G.phase = 'buy'; G.t = RULES.buy; G.winner = null; G.firstSeen = {}; G.alerts = [];
  const n = [0, 0];
  for (const e of G.ents) {
    const i = n[e.team]++, atk = isAtk(e);
    if (reset) { e.money = RULES.startMoney; e.pri = null; e.sec = 'pingo'; e.armor = 0; e.q = 0; e.ammo = {}; }
    else if (!e.alive) { e.pri = null; e.sec = 'pingo'; e.armor = 0; e.ammo = {}; }
    if (G.round > 1) e.ult = Math.min(RULES.ult, e.ult + 1);
    [e.pri, e.sec, 'faca'].forEach(w => w && giveAmmo(e, w));
    e.e = Math.max(1, e.e | 0);
    Object.assign(e, { alive: true, hp: 100, cur: e.pri || e.sec, bought: [], reloadT: 0, next: 0, equipT: 0, bloom: 0, kickP: 0, kickY: 0, blind: 0, slow: 0, reveal: 0, frenzy: 0, dash: 0, use: 0, crouchK: 0, spotted: -9, in: {}, ai: {}, stepD: 0, hurt: {}, ads: false, trig: false, speed: 0 });
    e.pos = atk ? { x: 33 + i * 4.6, y: 0, z: 63 + (i % 2) * 2 } : { x: 33 + i * 4.6, y: 0, z: 5 + (i % 2) * 2 };
    e.vel = { x: 0, y: 0, z: 0 }; e.yaw = atk ? 0 : Math.PI; e.pitch = 0;
  }
  const carriers = G.ents.filter(isAtk); G.spike = { state: 'held', by: choice(carriers), x: 0, z: 0, t: 0, def: 0, beep: 0 };
  makePlan(); G.ents.forEach(e => { if (!e.isPlayer || G.auto) botBuy(e); });
  emit('round', reset);
}
function endRound(winTeam, why) {
  if (G.phase === 'end') return;
  G.phase = 'end'; G.t = RULES.end; G.winner = winTeam; G.score[winTeam]++;
  G.lossRun[winTeam] = 0; const L = 1 - winTeam;
  for (const e of G.ents) e.money = Math.min(RULES.maxMoney, e.money + (e.team === winTeam ? RULES.win : RULES.lose + RULES.streak * Math.min(2, G.lossRun[L])));
  G.lossRun[L]++;
  if (G.score[winTeam] >= RULES.winAt) G.over = true;
  emit('roundEnd', winTeam, why);
}

/* ---------- Compra ---------- */
function buy(e, kind, id) {
  if (G.phase !== 'buy' || !e.alive) return false;
  const ag = AGENTS[e.agent]; let cost, undo;
  if (kind === 'w') { const w = WEAPONS[id], s = w.slot, old = e[s], oa = old && e.ammo[old], oc = e.cur; if (old === id) return false; cost = w.cost; if (e.money < cost) return false; e[s] = id; giveAmmo(e, id); equip(e, id, true); undo = () => { e[s] = old; if (old) e.ammo[old] = oa; e.cur = old || (oc !== id ? oc : e.sec); }; }
  else if (kind === 's') { const o = e.armor, v = SHIELDS[id].v; cost = SHIELDS[id].cost; if (o >= v || e.money < cost) return false; e.armor = v; undo = () => e.armor = o; }
  else { const a = ag[id]; cost = a.cost; if (e[id] >= a.max || e.money < cost) return false; e[id]++; undo = () => e[id]--; }
  e.money -= cost; e.bought.push(() => { e.money += cost; undo(); }); return true;
}
function undoBuy(e) { if (G.phase !== 'buy' || !e.bought.length) return false; e.bought.pop()(); return true; }
function botBuy(e) {
  const tm = G.ents.filter(o => o.team === e.team), rich = tm.reduce((s, o) => s + o.money, 0) / 4;
  const save = G.round !== 1 && G.round !== RULES.half + 1 && rich < 2400 && !e.pri && Math.max(...G.score) < RULES.winAt - 1;
  if (!save) {
    if (!e.pri) { const m = e.money; const w = m >= 5500 && Math.random() < .22 ? 'albatroz' : m >= 3300 ? 'rajada' : m >= 2700 ? choice(['ventosul', 'siri']) : m >= 1900 ? choice(['siri', 'siri', 'arpeu']) : m >= 800 && Math.random() < .35 ? 'trovoada' : null; if (w) buy(e, 'w', w); }
    buy(e, 's', 'pesado') || buy(e, 's', 'leve');
  }
  while (e.money > 400 && buy(e, 'a', 'q')); if (e.money > 1200) buy(e, 'a', 'e');
}

/* ---------- Armas e dano ---------- */
function equip(e, w, quiet) { if (!w || e.cur === w || !WEAPONS[w]) return; e.cur = w; e.reloadT = 0; e.equipT = .45; e.ads = false; e.bloom = 0; if (!quiet && e.isPlayer) emit('equip'); }
function reload(e) { const w = WEAPONS[e.cur], a = e.ammo[e.cur]; if (e.reloadT > 0 || w.slot === 'melee' || a.m >= w.mag || a.r <= 0) return; e.reloadT = w.reload; e.ads = false; emit('reload', e); }
function losSmoke(a, ay, b, by) {
  const dx = b.x - a.x, dy = by - ay, dz = b.z - a.z, L = dx * dx + dy * dy + dz * dz || 1e-6;
  for (const s of G.smokes) { const k = clamp(((s.x - a.x) * dx + (s.y - ay) * dy + (s.z - a.z) * dz) / L, 0, 1); if (Math.hypot(a.x + dx * k - s.x, ay + dy * k - s.y, a.z + dz * k - s.z) < s.r * .92) return true; } return false;
}
function hitEnt(o, ox, oy, oz, d, max) {      // cabeça (esfera) e corpo/pernas (cilindro)
  const hy = eyeY(o) + .06, lx = o.pos.x - ox, lz = o.pos.z - oz, f = dirOf(o.yaw, 0), hx = lx + f.x * .06, hz = lz + f.z * .06, ly = hy - oy;
  const tc = hx * d.x + ly * d.y + hz * d.z;
  if (tc > 0) { const q = hx * hx + ly * ly + hz * hz - tc * tc; if (q < .0324) { const t = tc - Math.sqrt(.0324 - q); if (t < max) return { t, part: 'head' }; } }
  const a = d.x * d.x + d.z * d.z; if (a < 1e-6) return null; const b = lx * d.x + lz * d.z, q = b * b - a * (lx * lx + lz * lz - .1); if (q < 0) return null;
  const t = (b - Math.sqrt(q)) / a; if (t <= 0 || t > max) return null; const y = oy + d.y * t - o.pos.y; if (y < 0 || y > hy - o.pos.y - .16) return null;
  return { t, part: y < .75 ? 'legs' : 'body' };
}
function fire(e) {
  const id = e.cur, w = WEAPONS[id], a = e.ammo[id];
  e.next = G.time + 1 / (w.rate * (e.frenzy > 0 ? 1.35 : 1));
  const o = { x: e.pos.x, y: eyeY(e), z: e.pos.z };
  if (w.slot !== 'melee' && !(e.frenzy > 0)) a.m--;
  const air = e.air ? .09 : 0, sp = clamp(e.speed / 5.4, 0, 1), still = e.crouchK > .5 ? .7 : 1;
  let spread = (w.spread * still + w.move * sp * sp + air + e.bloom);
  if (w.scope && e.ads) spread = w.move * sp * sp + air; else if (e.ads) spread *= .7;
  const tally = new Map(); let endP = null, first = null;
  for (let p = 0; p < (w.pellets || 1); p++) {
    const r = spread * Math.sqrt(Math.random()), an = Math.random() * 6.283, d = dirOf(e.yaw + e.kickY + Math.cos(an) * r, e.pitch + e.kickP + Math.sin(an) * r);
    const h = rayWorld(o.x, o.y, o.z, d.x, d.y, d.z, w.range || 120); let best = h.t, who = null, part;
    for (const f of G.ents) if (f.alive && f.team !== e.team) { const k = hitEnt(f, o.x, o.y, o.z, d, best); if (k) { best = k.t; who = f; part = k.part; } }
    const P = { x: o.x + d.x * best, y: o.y + d.y * best, z: o.z + d.z * best }; endP ||= P;
    if (who) { let dm = w.dmg * (part === 'head' ? w.head : part === 'legs' ? .8 : 1); if (w.fall && best > w.fall) dm *= clamp(1 - (best - w.fall) / 40, .55, 1); if (w.slot === 'melee') { const f = dirOf(who.yaw, 0), g = dirOf(e.yaw, 0); if (f.x * g.x + f.z * g.z > .5) dm = 150; }
      const q = tally.get(who) || { dm: 0, head: false }; q.dm += dm; q.head ||= part === 'head'; tally.set(who, q); emit('impact', P, null, true); }
    else if (!h.none) emit('impact', P, h); first ||= P;
  }
  emit('shot', e, id, first);
  for (const [f, q] of tally) damage(f, Math.round(q.dm), e, id, q.head);
  if (w.slot !== 'melee') {
    G.alerts.push({ x: e.pos.x, z: e.pos.z, team: e.team, t: G.time });
    if (w.kick) { e.kickP = Math.min(e.kickP + w.kick * (e.crouchK > .5 ? .8 : 1), .15); e.kickY += (Math.random() - .5) * w.kick * (e.kickP > .06 ? 1.6 : .5); e.bloom = Math.min(e.bloom + w.kick * .16, .02); }
    if (a.m <= 0) reload(e);
  }
}
function damage(o, dm, by, how, head) {
  if (!o.alive || G.phase === 'buy') return; const ab = Math.min(o.armor, Math.round(dm * .66)); o.armor -= ab; const real = Math.min(o.hp, dm - ab); o.hp -= real;
  if (by && by !== o) { o.hurt[by.id] = (o.hurt[by.id] || 0) + dm; o.ai.hitBy = by; o.ai.hitT = G.time; }
  emit('hurt', o, by, dm, head); if (o.hp <= 0) die(o, by, how, head);
}
function die(o, by, how, head) {
  o.alive = false; o.hp = 0; o.d++; o.armor = 0; o.use = 0; G.lastDeath = { x: o.pos.x, z: o.pos.z, team: o.team, t: G.time };
  if (by && by !== o) { by.k++; by.money = Math.min(RULES.maxMoney, by.money + RULES.kill); by.ult = Math.min(RULES.ult, by.ult + 1); for (const k in o.hurt) if (+k !== by.id && o.hurt[k] > 30) G.ents[k].a++; }
  if (o.pri) G.drops.push({ w: o.pri, ammo: { ...o.ammo[o.pri] }, x: o.pos.x, y: o.pos.y, z: o.pos.z, id: Math.random() });
  if (G.spike.by === o && G.spike.state === 'held') dropSpike(o);
  emit('kill', o, by, how, head); checkWin();
}
function dropSpike(e) { Object.assign(G.spike, { state: 'down', by: null, x: e.pos.x, z: e.pos.z, y: e.pos.y, dropT: G.time }); emit('spike', 'down'); }
function checkWin() {
  if (G.phase !== 'live' && G.phase !== 'planted') return; const A = G.atk, D = 1 - A;
  if (!alive(D).length) endRound(A, 'Defesa eliminada'); else if (!alive(A).length && G.phase !== 'planted') endRound(D, 'Ataque eliminado');
}

/* ---------- Habilidades ---------- */
function aimPoint(e, max) { const d = dirOf(e.yaw, e.pitch), y = eyeY(e), h = rayWorld(e.pos.x, y, e.pos.z, d.x, d.y, d.z, max), t = Math.max(0, h.t - .3); return { x: e.pos.x + d.x * t, y: y + d.y * t, z: e.pos.z + d.z * t }; }
function cast(e, slot, target) {
  if (!e.alive || G.phase === 'end' || e.use > 0) return false; const ab = AGENTS[e.agent][slot];
  if (slot === 'x' ? e.ult < RULES.ult : e[slot] <= 0) return false;
  if (G.phase === 'buy') return false;
  if (!ABIL[ab.id](e, target)) return false;
  if (slot === 'x') e.ult = 0; else e[slot]--; emit('cast', e, ab, slot); return true;
}
const ABIL = {
  dash(e) { const m = Math.hypot(e.in.mx || 0, e.in.mz || 0), f = dirOf(e.yaw, 0); e.dash = .2; e.dashD = m > .1 ? { x: e.in.mx / m, z: e.in.mz / m } : f; return true; },
  flash(e) { const d = dirOf(e.yaw, e.pitch + .06), y = eyeY(e), h = rayWorld(e.pos.x, y, e.pos.z, d.x, d.y, d.z, 14), L = Math.max(.5, h.t - .5); G.fly.push({ kind: 'flash', by: e, x: e.pos.x, y, z: e.pos.z, x0: e.pos.x, y0: y, z0: e.pos.z, x1: e.pos.x + d.x * L, y1: y + d.y * L, z1: e.pos.z + d.z * L, t: 0, dur: .6 }); return true; },
  smoke(e, p) { p ||= aimPoint(e, 45); return throwAt(e, 'smoke', p, .8); },
  slow(e, p) { p ||= aimPoint(e, 30); return throwAt(e, 'slow', p, .6); },
  strike(e, p) { p ||= aimPoint(e, 60); G.strikes.push({ x: p.x, z: p.z, t: 1.7, by: e, r: 6.5 }); emit('strike', p); return true; },
  frenzy(e) { e.frenzy = 10; const a = e.ammo[e.cur]; a.m = WEAPONS[e.cur].mag; e.reloadT = 0; return true; },
  sonar(e) { let n = 0; foes(e).forEach(o => { if (o.alive && dist(o.pos, e.pos) < 24) { o.reveal = 4; o.spotted = G.time; n++; } }); emit('pulse', e, 24); return true; },
  beacon(e) { foes(e).forEach(o => { if (o.alive) { o.reveal = 9; o.spotted = G.time; } }); emit('pulse', e, 60); return true; },
  heal(e) { let b = null, bd = .94; const f = dirOf(e.yaw, 0); for (const o of alive(e.team)) if (o !== e && o.hp < 100 && dist(o.pos, e.pos) < 14) { const L = dist(o.pos, e.pos) || 1, k = ((o.pos.x - e.pos.x) * f.x + (o.pos.z - e.pos.z) * f.z) / L; if (k > bd) { b = o; bd = k; } }
    b ||= e; if (b.hp >= 100) return false; b.hp = Math.min(100, b.hp + 60); emit('heal', b); return true; },
  wall(e, p) { p ||= aimPoint(e, 12); const f = dirOf(e.yaw, 0), horiz = Math.abs(f.z) > Math.abs(f.x), c = cellOf(p.x), r = cellOf(p.z), cells = [];
    for (let k = -1; k <= 1; k++) { const a = c + (horiz ? k : 0), b = r + (horiz ? 0 : k); if (!isOpen(a, b)) continue; if (G.ents.some(o => o.alive && Math.abs(o.pos.x - mid(a)) < 1.45 && Math.abs(o.pos.z - mid(b)) < 1.45)) continue; if (G.spike.state === 'set' && cellOf(G.spike.x) === a && cellOf(G.spike.z) === b) continue; cells.push([a, b]); }
    if (!cells.length) return false; cells.forEach(([a, b]) => temp[idx(a, b)] = 2.6); const o = { cells, t: 14, id: Math.random() }; G.tempWalls.push(o); emit('wall', o); return true; },
  revive(e) { const o = G.ents.filter(o => o.team === e.team && !o.alive && dist(o.pos, e.pos) < 12).sort((a, b) => dist(a.pos, e.pos) - dist(b.pos, e.pos))[0]; if (!o) return false;
    const i = G.drops.findIndex(d => d.w === o.pri && dist(d, o.pos) < .5); if (i >= 0) G.drops.splice(i, 1); else o.pri = null; o.alive = true; o.hp = 100; o.cur = o.pri || o.sec; o.use = 0; o.reloadT = 0; o.blind = 0; o.ai = { lane: o.ai.lane, role: o.ai.role }; o.hurt = {}; o.kickP = o.kickY = o.bloom = 0; emit('revive', o); return true; },
};
function throwAt(e, kind, p, dur) { G.fly.push({ kind, by: e, x: e.pos.x, y: eyeY(e), z: e.pos.z, x0: e.pos.x, y0: eyeY(e), z0: e.pos.z, x1: p.x, y1: p.y, z1: p.z, arc: 1.6, t: 0, dur }); return true; }
function land(f) {
  if (f.kind === 'smoke') G.smokes.push({ x: f.x1, y: Math.max(1.4, Math.min(f.y1, 2.4)), z: f.z1, r: 3.9, t: 14, id: Math.random() });
  else if (f.kind === 'slow') G.slows.push({ x: f.x1, z: f.z1, r: 4.2, t: 9, team: f.by.team, id: Math.random() });
  else { emit('flash', f); for (const o of foes(f.by)) { if (!o.alive) continue; const y = eyeY(o), dx = f.x1 - o.pos.x, dy = f.y1 - y, dz = f.z1 - o.pos.z, L = Math.hypot(dx, dy, dz); if (L > 32 || !clearLine(o.pos, y, { x: f.x1, z: f.z1 }, f.y1) || losSmoke(o.pos, y, { x: f.x1, z: f.z1 }, f.y1)) continue; const v = dirOf(o.yaw, o.pitch), k = (v.x * dx + v.y * dy + v.z * dz) / L; if (k > .1) { o.blind = Math.max(o.blind, .7 + 1.4 * k); } } }
}

/* ---------- Passo de cada personagem ---------- */
function stepEnt(e, dt) {
  const I = e.in, w = WEAPONS[e.cur];
  for (const k of ['blind', 'slow', 'reveal', 'frenzy', 'equipT']) e[k] = Math.max(0, e[k] - dt);
  if (e.reloadT > 0 && (e.reloadT -= dt) <= 0) { const a = e.ammo[e.cur], n = Math.min(w.mag - a.m, a.r); a.m += n; a.r -= n; }
  if (G.time > e.next + .06) { const k = Math.exp(-dt * 9); e.kickP *= k; e.kickY *= k; e.bloom *= k; }
  e.crouchK = clamp(e.crouchK + (I.crouch ? 1 : -1) * dt * 8, 0, 1);
  e.ads = !!(I.ads && w.zoom && e.reloadT <= 0);
  // usar: plantar ou desarmar
  const S = G.spike; let using = false;
  if (I.use && !e.air && (G.phase === 'live' || G.phase === 'planted')) {
    if (S.state === 'held' && S.by === e && inSite(e.pos.x, e.pos.z) && e.pos.y < .1) { using = true; if (e.use === 0) emit('useStart', e, 'plant'); e.use += dt; if (e.use >= RULES.plant) { e.use = 0; Object.assign(S, { state: 'set', by: null, x: e.pos.x, z: e.pos.z, y: 0, site: inSite(e.pos.x, e.pos.z), t: RULES.fuse, def: 0 }); G.phase = 'planted'; G.t = RULES.fuse; e.ult = Math.min(RULES.ult, e.ult + 1); G.ents.forEach(o => { if (isAtk(o)) o.money = Math.min(RULES.maxMoney, o.money + RULES.plantBonus); o.ai.goal = null; }); emit('spike', 'set', e); } }
    else if (S.state === 'set' && G.phase === 'planted' && !isAtk(e) && dist(e.pos, S) < 1.9 && (!S.who || S.who === e)) { using = true; S.who = e; if (e.use === 0) { e.use = S.def; emit('useStart', e, 'defuse'); } e.use += dt; if (e.use >= RULES.defuse / 2) S.def = RULES.defuse / 2; if (e.use >= RULES.defuse) { S.state = 'off'; e.ult = Math.min(RULES.ult, e.ult + 1); emit('spike', 'off', e); endRound(1 - G.atk, 'Sifão desarmado'); } }
  }
  if (!using) { e.use = 0; if (S.who === e) S.who = null; }
  // movimento
  let mx = using ? 0 : I.mx || 0, mz = using ? 0 : I.mz || 0; const m = Math.hypot(mx, mz); if (m > 1) { mx /= m; mz /= m; }
  for (const s of G.slows) if (s.team !== e.team && Math.hypot(s.x - e.pos.x, s.z - e.pos.z) < s.r) e.slow = .3;
  let sp = (w.slot === 'melee' ? 6.3 : w.slot === 'sec' ? 5.8 : 5.4) * (I.walk ? .52 : 1) * (1 - .52 * e.crouchK) * (e.ads ? .7 : 1) * (e.slow > 0 ? .45 : 1) * (e.frenzy > 0 ? 1.18 : 1);
  if (e.dash > 0) { e.dash -= dt; e.vel.x = e.dashD.x * 30; e.vel.z = e.dashD.z * 30; if (e.dash <= 0) { e.vel.x *= .2; e.vel.z *= .2; } }
  else { const k = 1 - Math.exp(-dt * (e.air ? 2.5 : 14)); e.vel.x += (mx * sp - e.vel.x) * k; e.vel.z += (mz * sp - e.vel.z) * k; }
  if (I.jump && !e.air && !using) { e.vel.y = 6.8; e.air = true; }
  const n = Math.max(1, Math.ceil(Math.hypot(e.vel.x, e.vel.z) * dt / .3));
  for (let i = 0; i < n; i++) {
    const nx = e.pos.x + e.vel.x * dt / n; if (!blocked(nx, e.pos.z, e.pos.y) && gateOk(e, nx, e.pos.z)) e.pos.x = nx; else e.vel.x = 0;
    const nz = e.pos.z + e.vel.z * dt / n; if (!blocked(e.pos.x, nz, e.pos.y) && gateOk(e, e.pos.x, nz)) e.pos.z = nz; else e.vel.z = 0;
  }
  e.vel.y -= 18 * dt; const g = groundAt(e.pos.x, e.pos.z, e.pos.y); e.pos.y += e.vel.y * dt; if (e.pos.y <= g) { e.pos.y = g; e.vel.y = 0; e.air = false; } else if (e.pos.y > g + .02) e.air = true;
  for (const o of G.ents) if (o !== e && o.alive) { const dx = e.pos.x - o.pos.x, dz = e.pos.z - o.pos.z, L = Math.hypot(dx, dz); if (L < .7 && L > .001) { const p = (.7 - L) * .3, x = e.pos.x + dx / L * p, z = e.pos.z + dz / L * p; if (!blocked(x, z, e.pos.y) && gateOk(e, x, z)) { e.pos.x = x; e.pos.z = z; } } }
  e.speed = Math.hypot(e.vel.x, e.vel.z);
  if (!e.air && e.speed > 3.4) { e.stepD += e.speed * dt; if (e.stepD > 2.3) { e.stepD = 0; emit('step', e); G.alerts.push({ x: e.pos.x, z: e.pos.z, team: e.team, t: G.time, r: 13 }); } }
  // pegar o sifão
  if (S.state === 'down' && isAtk(e) && dist(e.pos, S) < 1.3 && G.time - S.dropT > 1) { S.state = 'held'; S.by = e; e.ai.goal = null; emit('spike', 'pick', e); }
  // tiro
  if (I.fire && !using && G.phase !== 'buy') { if (G.time >= e.next && e.equipT <= 0 && e.reloadT <= 0 && (w.auto || !e.trig || !e.isPlayer || G.auto)) { if (w.slot === 'melee' || e.ammo[e.cur].m > 0) { fire(e); } else { reload(e); if (e.ammo[e.cur].r <= 0 && !e.trig) emit('dry', e); } } e.trig = true; } else e.trig = false;
}
function gateOk(e, x, z) { if (G.phase !== 'buy') return true; return isAtk(e) ? z > ATK_LINE * CELL + .4 : z < DEF_LINE * CELL - .4; }
function pickDrop(e) { let i = -1, b = 2; G.drops.forEach((d, k) => { const L = dist(d, e.pos); if (L < b) { b = L; i = k; } }); if (i < 0) return false; const d = G.drops[i]; if (e.pri) G.drops.push({ w: e.pri, ammo: { ...e.ammo[e.pri] }, x: e.pos.x, y: e.pos.y, z: e.pos.z, id: Math.random() }); G.drops.splice(i, 1); e.pri = d.w; e.ammo[d.w] = d.ammo; e.cur = null; equip(e, d.w); return true; }

/* ---------- Bots ---------- */
const HOLD = {
  A: { south: [[5, 16], [11, 16]], north: [[9, 5], [15, 9]] }, B: { south: [[34, 16], [28, 16]], north: [[30, 5], [24, 9]] },
  M: { south: [[18, 22], [22, 22]], north: [[19, 9]] },
};
const LANES = { A: [[5, 23], [5, 23], [12, 19]], B: [[34, 23], [34, 23], [27, 19]] };
function cellsIn(b) { const o = []; for (let r = b[1]; r <= b[3]; r++) for (let c = b[0]; c <= b[2]; c++) if (isOpen(c, r)) o.push([c, r]); return o; }
function makePlan() {
  const site = choice(['A', 'B']); G.plan = { site, go: RULES.live - rand(14, 34) };
  let i = 0; const roles = Math.random() < .5 ? ['A', 'B', 'M', 'A'] : ['B', 'A', 'M', 'B'];
  for (const e of G.ents) { if (e.isPlayer && !G.auto) continue; if (isAtk(e)) { const L = LANES[site]; e.ai.lane = L[i++ % L.length]; } else e.ai.role = roles[i++ % 4]; }
}
function holdSpot(k, e) { const b = k === 'M' ? [17, 9, 22, 13] : SITES[k].r; const f = cellsIn(b); let best = null, bs = -1e9; for (let i = 0; i < 14; i++) { const c = choice(f); let s = Math.random() * 3; for (const h of HOLD[k].south) if (clearLine({ x: mid(c[0]), z: mid(c[1]) }, 1.5, { x: mid(h[0]), z: mid(h[1]) }, 1.5)) s += 2; for (const o of G.ents) if (o !== e && o.team === e.team && o.ai.goal && Math.abs(o.ai.goal[0] - c[0]) + Math.abs(o.ai.goal[1] - c[1]) < 3) s -= 4; if (hAt(c[0], c[1] + 1) > 0) s += 1.5; if (s > bs) { bs = s; best = c; } } return best; }
function setGoal(e, c, r) { const a = e.ai; if (a.goal && a.goal[0] === c && a.goal[1] === r) return; a.goal = [c, r]; a.path = null; a.arrived = false; }
function canSee(e, o) {
  if (e.blind > .25) return false; const d = dist(e.pos, o.pos); if (d > 75) return false; const ang = Math.abs(wrap(Math.atan2(-(o.pos.x - e.pos.x), -(o.pos.z - e.pos.z)) - e.yaw)); if (ang > 1 && d > 2.5) return false;
  const y = eyeY(e), hy = eyeY(o); return !losSmoke(e.pos, y, o.pos, hy) && (clearLine(e.pos, y, o.pos, hy) || clearLine(e.pos, y, o.pos, o.pos.y + 1));
}
function think(e) {
  const a = e.ai, S = G.spike, atk = isAtk(e), L = G.level; a.nextThink = G.time + rand(.09, .15);
  // percepção
  let tgt = null, bd = 1e9; for (const o of foes(e)) if (o.alive && canSee(e, o)) { o.spotted = G.time; o.seenAt = { x: o.pos.x, z: o.pos.z }; const d = dist(e.pos, o.pos) - (o === a.tgt ? 6 : 0); if (d < bd) { bd = d; tgt = o; } }
  if (tgt && tgt !== a.tgt) { a.react = G.time + L.react * (!atk && a.arrived ? .7 : 1) * rand(.75, 1.3) * (G.time - (a.lastT || -9) < 2 ? .6 : 1); a.ex = rand(-1, 1) * L.err * 2.4; a.ey = rand(-1, 1) * L.err * 1.4; a.head = Math.random() < (L.react < .3 ? .5 : .25); }
  a.tgt = tgt; if (tgt) { a.sawT = G.time; a.lastPos = { x: tgt.pos.x, z: tgt.pos.z }; a.lastT = G.time; }
  else { if (a.hitT && G.time - a.hitT < .3) { a.lastPos = { x: a.hitBy.pos.x, z: a.hitBy.pos.z }; a.lastT = G.time; }
    for (const h of G.alerts) if (h.team !== e.team && G.time - h.t < .3 && dist(h, e.pos) < (h.r || 26) && (!a.lastT || G.time - a.lastT > 1)) { a.lastPos = { x: h.x + rand(-1, 1), z: h.z + rand(-1, 1) }; a.lastT = G.time; } }
  if (G.phase === 'buy') { if (!a.goal && atk) setGoal(e, clamp(a.lane[0], 5, 34), 29); else if (!a.goal) setGoal(e, ...holdSpot(a.role, e)); return; }
  if (G.phase === 'end') return;
  const w = WEAPONS[e.cur], am = e.ammo[e.cur];
  if (!tgt && w.slot !== 'melee' && am.m < w.mag * .45 && G.time - (a.lastT || -9) > 1.5) reload(e);
  if (e.reloadT <= 0 && w.slot !== 'melee' && am.m + am.r <= 0) equip(e, e.cur === e.pri ? e.sec : 'faca'); else if (e.reloadT > 0 && tgt && e.cur === e.pri && bd < 16 && e.ammo[e.sec].m > 0) equip(e, e.sec); else if (!tgt && e.pri && e.cur !== e.pri && e.ammo[e.pri].m + e.ammo[e.pri].r > 0 && G.time - (a.lastT || -9) > 2) equip(e, e.pri);
  // objetivos
  if (S.state === 'set') {
    const c = cellOf(S.x), r = cellOf(S.z);
    if (atk) { if (S.who && !tgt) setGoal(e, c, r); else if (!a.post) { a.post = true; const f = cellsIn([c - 6, r - 5, c + 6, r + 7]).filter(p => { const d = Math.hypot(p[0] - c, p[1] - r); return d > 2.5 && clearLine({ x: mid(p[0]), z: mid(p[1]) }, 1.5, S, .5); }); setGoal(e, ...(f.length ? choice(f) : [c, r])); } }
    else { const near = alive(e.team).filter(o => !o.isPlayer || G.auto).sort((p, q) => dist(p.pos, S) - dist(q.pos, S)); const late = G.t < 24;
      if (near[0] === e || late && near[1] === e || dist(e.pos, S) > 14) setGoal(e, c, r); else if (!a.cover) { a.cover = true; const f = cellsIn([c - 4, r - 4, c + 4, r + 4]); setGoal(e, ...choice(f)); }
      a.def = dist(e.pos, S) < 1.6 && !tgt && near[0] === e && (G.time - (a.sawT || -9) > .6 || G.t < 9); }
  } else if (atk) {
    const human = S.by && S.by.isPlayer && !G.auto; if (human) { const s = inSite(S.by.pos.x, S.by.pos.z); if (s && s !== G.plan.site) { G.plan.site = s; G.ents.forEach(o => { if (isAtk(o) && !o.isPlayer) { o.ai.goal = null; o.ai.inSite = false; } }); } }
    const go = G.t < G.plan.go || alive(1 - e.team).length < 3;
    if (S.state === 'down') { const near = alive(e.team).filter(o => !o.isPlayer || G.auto).sort((p, q) => dist(p.pos, S) - dist(q.pos, S))[0]; if (near === e) { setGoal(e, cellOf(S.x), cellOf(S.z)); a.inSite = false; return; } }
    if (!go && !a.inSite) setGoal(e, a.lane[0] + 0, a.lane[1]);
    else if (S.by === e) { if (!a.inSite) { a.inSite = true; setGoal(e, ...choice(cellsIn(SITES[G.plan.site].r))); } a.plant = !!inSite(e.pos.x, e.pos.z) && !tgt && (a.arrived || G.t < 14) && (G.time - (a.lastT || -9) > .7 || G.t < 10); if (a.arrived && !inSite(e.pos.x, e.pos.z)) a.inSite = false; }
    else if (!a.inSite) { a.inSite = true; const s = SITES[G.plan.site].r; setGoal(e, ...choice(cellsIn([s[0], s[1], s[2], s[3]]))); }
    if (go && !a.util && G.t < G.plan.go + 1 && Math.random() < .3) { a.util = true; const s = SITES[G.plan.site].r, ag = AGENTS[e.agent]; const p = { x: mid(choice(G.plan.site === 'A' ? [9, 13] : [30, 26])), y: 1.5, z: mid(choice([6, 9])) }; if (ag.q.id === 'smoke') cast(e, 'q', p); if (ag.x.id === 'beacon') cast(e, 'x'); if (ag.x.id === 'strike') cast(e, 'x', { x: mid((s[0] + s[2]) / 2 | 0), z: mid(9) }); }
  } else {
    if (!a.goal) setGoal(e, ...holdSpot(a.role, e));
    // rotação conforme o time enxerga o ataque
    if (!a.rot || G.time - a.rot > 9) { const cnt = { A: 0, B: 0 }; foes(e).forEach(o => { if (o.alive && G.time - o.spotted < 2.5) { if (o.pos.x < 28 && o.pos.z < 40) cnt.A++; if (o.pos.x > 52 && o.pos.z < 40) cnt.B++; } }); const h = cnt.A >= 2 ? 'A' : cnt.B >= 2 ? 'B' : null; const one = cnt.A ? 'A' : cnt.B ? 'B' : null; const mv = h ? Math.random() < .5 : a.role === 'M' && Math.random() < .2; if ((h || one) && (h || one) !== a.role && mv) { a.role = h || one; a.rot = G.time; setGoal(e, ...holdSpot(a.role, e)); } }
    if (a.arrived && G.time > (a.shift ||= G.time + rand(14, 30))) { a.shift = 0; setGoal(e, ...holdSpot(a.role, e)); }
  }
  // habilidades em combate
  if (G.time > (a.castT || 0)) { const ag = AGENTS[e.agent], ok = s => { if (cast(e, s)) { a.castT = G.time + 4; return true; } };
    for (const s of ['q', 'e']) { const id = ag[s].id, seen = G.time - (a.lastT || -9);
      if (id === 'heal' && e.hp < 55 && !tgt && seen > 1.5) ok(s); else if (id === 'flash' && !tgt && seen < 1.6 && a.lastPos && dist(a.lastPos, e.pos) < 20 && Math.random() < .12) ok(s); else if (id === 'dash' && tgt && e.hp < 45 && Math.random() < .1) ok(s);
      else if (id === 'sonar' && !tgt && seen < 1.5 && Math.random() < .15) ok(s); else if ((id === 'slow' || id === 'wall') && !atk && seen < 1.5 && !tgt && a.lastPos && dist(a.lastPos, e.pos) > 7 && Math.random() < .1) ok(s); }
    if (e.ult >= RULES.ult) { const id = ag.x.id; if (id === 'frenzy' && tgt) ok('x'); else if (id === 'revive' && !tgt) ok('x'); else if (id === 'strike' && !tgt && a.lastPos && G.time - a.lastT < 1.5 && Math.random() < .2 && cast(e, 'x', { x: a.lastPos.x, z: a.lastPos.z })) a.castT = G.time + 4; else if (id === 'beacon' && !atk && (S.state === 'set' || tgt)) ok('x'); } }
}
function stepBot(e, dt) {
  const a = e.ai, I = e.in, L = G.level; if (G.time > (a.nextThink || 0)) think(e);
  I.fire = I.ads = I.use = I.jump = I.crouch = false; I.walk = false; I.mx = I.mz = 0;
  let wy = e.yaw, wp = 0, look = false; const T = a.tgt && a.tgt.alive ? a.tgt : null, w = WEAPONS[e.cur];
  // caminho
  let mx = 0, mz = 0;
  if (a.goal) {
    if (!a.path) { a.path = findPath(e.pos.x, e.pos.z, ...a.goal); a.i = 1; a.stT = G.time; a.sx = e.pos.x; a.sz = e.pos.z; if (!a.path) { a.path = []; a.retry = G.time + 1; } }
    const p = a.path[a.i];
    if (p && a.path) { const dx = mid(p[0]) - e.pos.x, dz = mid(p[1]) - e.pos.z, d = Math.hypot(dx, dz); if (d < .45) a.i++; else { mx = dx / d; mz = dz / d; }
      if (G.time - a.stT > 1.1) { if (!T && Math.hypot(e.pos.x - a.sx, e.pos.z - a.sz) < .4) a.path = null; a.stT = G.time; a.sx = e.pos.x; a.sz = e.pos.z; } }
    else if (a.retry) { if (G.time > a.retry) { a.path = null; a.retry = 0; } } else a.arrived = true;
  }
  const since = G.time - (a.lastT || -9);
  if (T) {
    const dx = T.pos.x - e.pos.x, dz = T.pos.z - e.pos.z, d = Math.hypot(dx, dz), aimY = eyeY(T) - (a.head ? 0 : .38), k = Math.exp(-dt * 1.7); a.ex = a.ex * k + rand(-1, 1) * L.err * .22 * Math.sqrt(dt * 60); a.ey = a.ey * k + rand(-1, 1) * L.err * .13 * Math.sqrt(dt * 60);
    const far = clamp(14 / d, .3, 1.3); wy = Math.atan2(-dx, -dz) + a.ex * far; wp = Math.atan2(aimY - eyeY(e), d) + a.ey * far - e.kickP * (L.react < .3 ? .8 : .5); look = true;
    const on = Math.abs(wrap(wy - e.yaw)) < .07 + .3 / d; I.ads = w.zoom && d > 12;
    if (G.time > a.react && on) { if (!(a.burst > 0) && G.time > (a.rest || 0)) a.burst = w.auto ? L.burst + Math.random() * 4 | 0 : 1; if (a.burst > 0 && G.time >= e.next && e.equipT <= 0 && e.reloadT <= 0) { I.fire = true; a.burst--; if (a.burst <= 0) a.rest = G.time + (w.auto ? rand(.18, .42) : rand(.05, .3)); } }
    if (w.slot === 'melee') { mx = dx / d; mz = dz / d; }
    else { if (G.time > (a.strT || 0)) { a.strT = G.time + rand(.35, .9); a.str = choice([-1, 1, 1, -1, 0]); a.cr = Math.random() < .2; } const f = a.burst > 0 && d > 8 ? .12 : .75; mx = -dz / d * a.str * f; mz = dx / d * a.str * f; I.crouch = a.cr && d > 8; }
  } else if (since < 3.5 && a.lastPos) { wy = Math.atan2(-(a.lastPos.x - e.pos.x), -(a.lastPos.z - e.pos.z)); look = true; if (!isAtk(e) && since < 2.2 && G.phase === 'live') { mx *= .1; mz *= .1; } else I.walk = true; }
  else if ((mx || mz) && a.path) { const q = a.path[Math.min(a.i + 2, a.path.length - 1)]; wy = Math.atan2(-(mid(q[0]) - e.pos.x), -(mid(q[1]) - e.pos.z)); look = true; }
  else if (a.arrived) { if (G.time > (a.lookT || 0)) { a.lookT = G.time + rand(1.5, 4); const S = G.spike; let p; if (S.state === 'set') p = isAtk(e) && Math.random() < .5 ? [cellOf(S.x), cellOf(S.z)] : choice([...HOLD[S.site].south, ...HOLD[S.site].north]); else { const k = isAtk(e) ? G.plan.site : a.role || 'M'; p = isAtk(e) ? (a.inSite ? choice(HOLD[k].north) : [a.lane[0], a.lane[1] - 8]) : choice(HOLD[k].south); } a.lookY = Math.atan2(-(mid(p[0]) - e.pos.x), -(mid(p[1]) - e.pos.z)) + rand(-.1, .1); } wy = a.lookY; look = true; }
  if (!T && (a.plant && G.spike.by === e || a.def && G.spike.state === 'set')) { I.use = true; mx = mz = 0; }
  if (look) { const dy = wrap(wy - e.yaw), s = (T ? L.turn : 6) * dt; e.yaw = wrap(e.yaw + clamp(dy * Math.min(1, dt * 14), -s, s)); e.pitch += clamp(wp - e.pitch, -s, s) * Math.min(1, dt * 14 + .1); }
  I.mx = mx; I.mz = mz;
}

/* ---------- Passo do jogo ---------- */
function step(dt) {
  if (G.phase === 'menu') return; G.time += dt; G.t -= dt; G.alerts = G.alerts.filter(a => G.time - a.t < .4);
  for (const e of G.ents) if (e.alive) { if (!e.isPlayer || G.auto) stepBot(e, dt); stepEnt(e, dt); }
  const me = G.ents[0]; if (me.alive && !G.auto) for (const o of foes(me)) if (o.alive && G.time > (o.chk || 0)) { o.chk = G.time + .15; if (canSee(me, o)) { o.spotted = G.time; o.seenAt = { x: o.pos.x, z: o.pos.z }; } }
  for (const l of ['smokes', 'slows']) { G[l].forEach(s => s.t -= dt); G[l] = G[l].filter(s => s.t > 0); }
  G.tempWalls = G.tempWalls.filter(w => { if ((w.t -= dt) > 0) return true; w.cells.forEach(([c, r]) => temp[idx(c, r)] = 0); emit('wallEnd', w); return false; });
  G.fly = G.fly.filter(f => { f.t += dt; const k = Math.min(1, f.t / f.dur); f.x = f.x0 + (f.x1 - f.x0) * k; f.y = f.y0 + (f.y1 - f.y0) * k + (f.arc || 0) * Math.sin(k * Math.PI); f.z = f.z0 + (f.z1 - f.z0) * k; if (k < 1) return true; land(f); return false; });
  G.strikes = G.strikes.filter(s => { if ((s.t -= dt) > 0) return true; emit('boom', s, s.r); for (const o of foes(s.by)) if (o.alive) { const d = dist(o.pos, s); if (d < s.r) { damage(o, Math.round(120 - d / s.r * 70), s.by, 'ressaca'); o.slow = 2; } } return false; });
  const S = G.spike;
  if (G.phase === 'buy' && G.t <= 0) { G.phase = 'live'; G.t = RULES.live; emit('live'); }
  else if (G.phase === 'live' && G.t <= 0) { if (!(S.by && S.by.use > 0)) endRound(1 - G.atk, 'Tempo esgotado'); }
  else if (G.phase === 'planted') { S.t = G.t; if (G.time > S.beep) { S.beep = G.time + (G.t > 20 ? 1 : G.t > 10 ? .5 : G.t > 5 ? .25 : .13); emit('beep'); } if (G.t <= 0) { S.state = 'boom'; emit('boom', S, 18); const a = G.atk; for (const o of G.ents) if (o.alive && dist(o.pos, S) < 16) { o.alive = false; o.hp = 0; o.d++; emit('kill', o, null, 'sifão'); } endRound(a, 'Sifão detonado'); } }
  else if (G.phase === 'end' && G.t <= 0) { if (G.over) { G.phase = 'menu'; emit('matchEnd'); } else startRound(); }
}
