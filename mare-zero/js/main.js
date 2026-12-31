// Tela: renderização, controles, interface.
const $ = s => document.querySelector(s), show = (s, v) => $(s).hidden = !v;
const cfg = Object.assign({ sens: 1, volu: .6, fov: 60, cor: '#ffffff', qual: '1', agent: 'jaca', level: 'normal' }, (() => { try { return JSON.parse(localStorage.mareZero || '{}'); } catch { return {}; } })());
if (!AGENTS[cfg.agent]) cfg.agent = 'jaca'; if (!LEVELS[cfg.level]) cfg.level = 'normal';
const save = () => { try { localStorage.mareZero = JSON.stringify(cfg); } catch { } };
const TOUCH = matchMedia('(pointer:coarse)').matches; document.body.classList.toggle('touch', TOUCH);

const rd = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: true, powerPreference: 'high-performance' });
rd.shadowMap.enabled = true; rd.shadowMap.type = THREE.PCFSoftShadowMap; rd.toneMapping = THREE.ACESFilmicToneMapping; rd.toneMappingExposure = .92; rd.autoClear = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .06, 600); cam.rotation.order = 'YXZ';
const world = buildWorld(scene); rd.shadowMap.autoUpdate = false; rd.shadowMap.needsUpdate = true;
const vs = new THREE.Scene(), vcam = new THREE.PerspectiveCamera(50, 1, .01, 10); vs.add(new THREE.HemisphereLight(0xe8f8ff, 0xc9a878, 2)); { const l = new THREE.DirectionalLight(0xfff0d0, 2.4); l.position.set(-1, 2, 1.4); vs.add(l); }
const vm = VM.root, flashL = new THREE.PointLight(0xffb050, 0, 3); vs.add(vm, flashL); 
function resize() { const w = innerWidth, h = innerHeight; rd.setPixelRatio(Math.min(devicePixelRatio, cfg.qual === '1' ? 2 : 1)); rd.setSize(w, h, false); cam.aspect = vcam.aspect = w / h; vcam.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

/* ---------- Retratos ---------- */
const portraits = {}, gunPics = {};
{ const r = new THREE.WebGLRenderer({ alpha: true, antialias: true }), s = new THREE.Scene(), c = new THREE.PerspectiveCamera(26, 1, .1, 10); s.add(new THREE.HemisphereLight(0xffffff, 0xc9a878, 2.2)); const l = new THREE.DirectionalLight(0xfff0d0, 3); l.position.set(-2, 2, -3); s.add(l);
  r.setSize(200, 200); c.position.set(.25, 1.7, -1.55); c.lookAt(0, 1.6, 0); for (const id of AGENT_IDS) { const m = makeAgent(id, 0); s.add(m); s.background = new THREE.Color(AGENTS[id].color).lerp(new THREE.Color(0x0b5a60), .55); r.render(s, c); portraits[id] = r.domElement.toDataURL(); s.remove(m); }
  s.background = null; r.setSize(390, 120); const o = new THREE.OrthographicCamera(-.65, .65, .2, -.2, .1, 10); l.position.set(-3, 2, -1); for (const id in WEAPONS) { const m = makeGun(id); s.add(m); const bb = new THREE.Box3().setFromObject(m), z = (bb.min.z + bb.max.z) / 2, yy = (bb.min.y + bb.max.y) / 2, hw = Math.max((bb.max.z - bb.min.z) / 2, (bb.max.y - bb.min.y) / 2 / .31) * 1.06; o.left = -hw; o.right = hw; o.top = hw * .31; o.bottom = -hw * .31; o.updateProjectionMatrix(); o.position.set(-3, yy, z); o.lookAt(0, yy, z); r.render(s, o); gunPics[id] = r.domElement.toDataURL(); s.remove(m); } r.dispose(); r.forceContextLoss(); }

/* ---------- Efeitos ---------- */
const bodies = new Map(), dyn = new THREE.Group(); scene.add(dyn);
const tracers = [], puffs = [], decals = [], shells = [];
const tracerG = new THREE.CylinderGeometry(.012, .012, 1, 5); tracerG.rotateX(Math.PI / 2);
for (let i = 0; i < 24; i++) { const m = new THREE.Mesh(tracerG, new THREE.MeshBasicMaterial({ color: 0xffe9a0, transparent: true, depthWrite: false })); m.visible = false; scene.add(m); tracers.push({ m, t: 0 }); }
for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(UBOX, new THREE.MeshBasicMaterial({ color: 0xffffff })); m.visible = false; scene.add(m); puffs.push({ m, t: 0, v: new THREE.Vector3() }); }
for (let i = 0; i < 70; i++) { const m = new THREE.Mesh(new THREE.CircleGeometry(.045, 8), new THREE.MeshBasicMaterial({ color: 0x2a2520, transparent: true, opacity: .75, polygonOffset: true, polygonOffsetFactor: -2 })); m.visible = false; scene.add(m); decals.push(m); }
let ti = 0, pi = 0, di = 0;
function burst(p, col, n, sp) { for (let i = 0; i < n; i++) { const q = puffs[pi++ % puffs.length]; q.m.visible = true; q.m.material.color.set(col); q.m.position.set(p.x, p.y, p.z); q.v.set(rand(-1, 1), rand(-.2, 1.4), rand(-1, 1)).multiplyScalar(sp); q.t = rand(.2, .5); q.s = rand(.02, .05) * Math.sqrt(sp); } }
const glow = canvasTex(64, 64, g => { const k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, '#fff'); k.addColorStop(.3, 'rgba(255,220,130,.9)'); k.addColorStop(1, 'rgba(255,140,40,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); });
const flashSpr = () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glow, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); s.visible = false; return s; };
const vmFlash = flashSpr(); vmFlash.material.map = canvasTex(128, 128, g => { g.translate(64, 64); const k = g.createRadialGradient(0, 0, 0, 0, 0, 62); k.addColorStop(0, '#fff'); k.addColorStop(.25, '#ffe9a0'); k.addColorStop(.6, 'rgba(255,130,30,.7)'); k.addColorStop(1, 'rgba(255,90,10,0)'); g.fillStyle = k; g.beginPath(); for (let i = 0; i < 20; i++) { const a = i * .3142, r = i % 2 ? 20 : i % 4 ? 40 : 62; g.lineTo(Math.cos(a) * r, Math.sin(a) * r); } g.fill(); }); vmFlash.scale.setScalar(.24);
// cápsulas ejetadas e fumaça do cano, na cena da arma
const smokeT = canvasTex(64, 64, g => { const k = g.createRadialGradient(32, 32, 0, 32, 32, 32); k.addColorStop(0, 'rgba(255,255,255,.7)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 64, 64); });
const caseG = new THREE.CylinderGeometry(.0045, .005, .024, 10), caseR = new THREE.CylinderGeometry(.008, .008, .04, 12); for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(caseG, GunTex.br); m.visible = false; vs.add(m); shells.push({ m, t: 0, v: new THREE.Vector3() }); }
const wisps = Array.from({ length: 10 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: smokeT, transparent: true, depthWrite: false })); m.visible = false; vs.add(m); return { m, t: 0 }; }); let si = 0, wi = 0, casePend = 0, caseW = '', muz = new THREE.Vector3();
function ejectCase(id) { const q = shells[si++ % shells.length], big = id === 'arpeu'; q.m.geometry = big ? caseR : caseG; q.m.material = big ? GunTex.red : GunTex.br; q.m.scale.setScalar(id === 'albatroz' ? 1.7 : id === 'ventosul' ? 1.3 : 1); q.m.position.set(.028, .045, id === 'pingo' ? -.05 : -.12).applyMatrix4(vm.matrixWorld); q.v.set(rand(.7, 1.1), rand(.7, 1.1), rand(.0, .35)); q.t = .7; q.m.visible = true; } vs.add(vmFlash); let vmFlashT = 0;
const rings = []; function ring(p, r, col) { const m = new THREE.Mesh(new THREE.RingGeometry(.94, 1, 48), new THREE.MeshBasicMaterial({ color: col, transparent: true, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(p.x, .15, p.z); scene.add(m); rings.push({ m, r, t: 0 }); }
// sifão
const spikeM = new THREE.Group(); part(spikeM, TUBE, M(0x26363c), 0, .06, 0, .24, .24, .12, Math.PI / 2); part(spikeM, TUBE, M(0xf0e6cf), 0, .3, 0, .13, .13, .4, Math.PI / 2); const spikeL = part(spikeM, GEO.ball, new THREE.MeshBasicMaterial({ color: 0xff7a1a }), 0, .56, 0, .09, .09, .09); for (let i = 0; i < 3; i++) { const a = i * 2.094; part(spikeM, UBOX, M(0xff7a1a), Math.cos(a) * .2, .16, Math.sin(a) * .2, .05, .3, .05); } scene.add(spikeM);
const fxMesh = new Map(); let shake = 0;
function sync(list, make, upd) { for (const o of list) { let m = fxMesh.get(o); if (!m) { m = make(o); fxMesh.set(o, m); dyn.add(m); m.userData.list = make; } upd && upd(m, o); m.userData.live = true; } }

/* ---------- Eventos da simulação ---------- */
const me = () => G.ents[0]; let msgT = 0, hitT = 0, specI = 0, dmgLog = [];
function msg(a, b = '', t = 2.6) { $('#msg b').textContent = a; $('#msg span').textContent = b; $('#msg').classList.add('on'); msgT = t; }
const nameTag = (e) => { const c = document.createElement('canvas'); c.width = 256; c.height = 64; const g = c.getContext('2d'); g.font = '700 34px "Saira Condensed",sans-serif'; g.textAlign = 'center'; g.lineWidth = 6; g.strokeStyle = '#053b40'; g.fillStyle = '#7ff5ea'; g.strokeText(e.name, 128, 40); g.fillText(e.name, 128, 40); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true })); s.scale.set(1.1, .275, 1); s.position.y = 2.1; return s; };
const mkSpr = (col) => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.fillStyle = col; g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.moveTo(32, 5); g.lineTo(57, 32); g.lineTo(32, 59); g.lineTo(7, 32); g.closePath(); g.fill(); g.stroke(); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, sizeAttenuation: false })); s.scale.setScalar(.035); return s; };
const spikeMark = mkSpr('#ff7a1a'); scene.add(spikeMark);
Object.assign(G.on, {
  match() { bodies.forEach(m => scene.remove(m)); bodies.clear(); for (const e of G.ents) { const m = makeAgent(e.agent, e.team); if (e.team === 0 && !e.isPlayer) m.add(nameTag(e)); const mk = mkSpr('#ff3d6e'); mk.position.y = 1.2; mk.visible = false; m.add(mk); m.userData.mk = mk; const sh = new THREE.Mesh(new THREE.CircleGeometry(.42, 20), new THREE.MeshBasicMaterial({ color: 0x1a2a28, transparent: true, opacity: .35, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = .03; m.add(sh); m.userData.sh = sh; scene.add(m); bodies.set(e, m); } $('#feed').innerHTML = ''; },
  round(sw) { decals.forEach(d => d.visible = false); specI = 0; dmgLog = []; const atk = isAtk(me()); msg(atk ? 'Atacar' : 'Defender', atk ? 'Plante o Sifão na estação A ou B' : 'Impeça o plantio ou desarme o Sifão', 3.5); if (sw && G.round > 1) feed('<span>Os lados trocaram</span>'); if (TOUCH) openShop(true); else { openShop(false); lock(); } },
  live() { openShop(false); Sfx.start(); msg('Rodada ' + G.round, G.spike.by === me() ? 'Você está com o Sifão' : isAtk(me()) ? `O time vai para a estação ${G.plan.site}` : '', 2); },
  roundEnd(t, why) { Sfx.end(t === 0); msg(t === 0 ? 'Rodada vencida' : 'Rodada perdida', why, 4.5); },
  matchEnd() { finish(); },
  equip() { Sfx.click(); }, dry() { Sfx.click(); }, reload(e) { Sfx.reload(e === viewEnt() ? null : e.pos, WEAPONS[e.cur].reload); }, step(e) { Sfx.step(e.pos, e === viewEnt()); },
  shot(e, id, p) { const mine = e === viewEnt(); Sfx.shot(id, mine ? null : e.pos); bodies.get(e).userData.kick = 1; if (mine) { VM.fire(id); if (id !== 'faca') { vmFlashT = .045; wisps[wi++ % 10].t = .55; if (id !== 'trovoada') { casePend = id === 'arpeu' ? .3 : id === 'albatroz' ? .52 : .015; caseW = id; } } }
    if (id === 'faca' || !p) return; const y = eyeY(e), d = dirOf(e.yaw, e.pitch), r = { x: -Math.cos(e.yaw) * -1, z: -Math.sin(e.yaw) }; const a = new THREE.Vector3(e.pos.x + d.x * .7 + r.x * .13, y - .13 + d.y * .7, e.pos.z + d.z * .7 + r.z * .13), b = new THREE.Vector3(p.x, p.y, p.z), L = a.distanceTo(b); if (L < 2) return; const q = tracers[ti++ % 24]; q.m.position.copy(a).lerp(b, .5); q.m.lookAt(b); q.m.scale.set(1, 1, L); q.m.visible = true; q.t = .07; if (!mine) burst(a, 0xffd27a, 2, .6); },
  impact(p, h, flesh) { if (flesh) return burst(p, 0xff4a5e, 5, 1.6); burst(p, 0xe8dcc0, 3, 1.4); const m = decals[di++ % 70]; m.visible = true; m.position.set(p.x + h.nx * .01, p.y + h.ny * .01, p.z + h.nz * .01); m.lookAt(p.x + h.nx, p.y + h.ny + (h.ny ? 0 : 0), p.z + h.nz); },
  hurt(o, by, dm, head) { if (by === viewEnt() && by !== o) { hitT = .18; $('#mark').style.color = o.hp <= 0 ? '#ff3d6e' : head ? '#f2c215' : '#fff'; Sfx.hit(head); } if (o === viewEnt() && by && by !== o) { dmgLog.push({ x: by.pos.x, z: by.pos.z, t: 1.3 }); Sfx.hiss(null, .3, .12, 500); redV = Math.min(1, redV + dm / 70); } },
  kill(o, by, how, head) { const n = e => `<span class="${e.team ? 'f' : 'a'}">${e.name}</span>`, w = WEAPONS[how] ? WEAPONS[how].name : how; feed(`${by ? n(by) : ''}<em>${w}${head ? ', na cabeça' : ''}</em>${n(o)}`); if (by === me()) { Sfx.kill(); } burst({ x: o.pos.x, y: 1.1, z: o.pos.z }, o.team ? 0xff3d6e : 0x1fd6c6, 14, 2.4); if (o === me()) { openShop(false); if (by) msg('Você caiu', `${by.name} com ${w}`, 2.5); } },
  cast(e, ab) { if (e === viewEnt()) VM.cast = 0; Sfx.cast(e === me() ? null : e.pos); if (e.team === 0 && e !== me()) feed(`<span class="a">${e.name}</span><em>${ab.name}</em>`); if (e.team === 1 && ab === AGENTS[e.agent].x) msg(ab.name, 'Suprema inimiga', 2); },
  flash(f) { Sfx.flash({ x: f.x1, z: f.z1 }); burst({ x: f.x1, y: f.y1, z: f.z1 }, 0xffffff, 16, 4); }, strike(p) { Sfx.tone(p, .4, 1.6, 90, 400, 'sawtooth', 0, 60); }, pulse(e, r) { if (e.team === 0 || dist(e.pos, viewEnt().pos) < 30) ring(e.pos, r, e.team ? 0xff3d6e : 0x1fd6c6); Sfx.tone(e.pos, .3, .8, 1200, 500, 'sine', 0, 70); },
  heal(o) { burst({ x: o.pos.x, y: 1, z: o.pos.z }, 0x4dffa0, 14, 1.6); }, revive(o) { ring(o.pos, 4, 0x4dffa0); feed(`<span class="${o.team ? 'f' : 'a'}">${o.name}</span><em>voltou à luta</em>`); }, wall(w) { Sfx.hiss({ x: mid(w.cells[0][0]), z: mid(w.cells[0][1]) }, .6, .5, 500); }, wallEnd() { },
  spike(k, e) { if (k === 'set') { msg('Sifão plantado', `Estação ${G.spike.site}`, 2.5); Sfx.tone(null, .3, .6, 300, 900, 'square'); } if (k === 'down') feed('<span>O Sifão caiu</span>'); if (k === 'pick' && e === me()) msg('Você está com o Sifão', '', 1.6); if (k === 'off') Sfx.tone(null, .3, .7, 900, 300, 'triangle'); }, beep() { Sfx.beep(G.spike, G.t < 10 ? 1400 : 1050); }, useStart(e) { Sfx.tone(e.pos, .2, .2, 500, 700, 'square', 0, 25); },
  boom(p, r) { Sfx.boom(p); ring(p, r, 0xffb060); burst({ x: p.x, y: .6, z: p.z }, 0x9fe8ff, 40, r * .7); shake = Math.max(shake, clamp(1.3 - dist(p, viewEnt().pos) / 40, 0, 1)); },
});
function feed(h) { const d = document.createElement('div'); d.innerHTML = h; $('#feed').append(d); setTimeout(() => d.remove(), 6000); while ($('#feed').children.length > 5) $('#feed').firstChild.remove(); }

/* ---------- Controles ---------- */
const keys = {}; let playing = false, paused = false, mFire = false, mAds = false, locked = false, noLock = false, drag = null, stick = { x: 0, y: 0 }, tk = {};
const KEYS = [['W A S D', 'Andar'], ['Mouse', 'Mirar, atirar (esquerdo), luneta (direito)'], ['Espaço', 'Pular'], ['Shift', 'Andar sem barulho'], ['C ou Ctrl', 'Agachar'], ['R', 'Recarregar'], ['Q, E, X', 'Habilidades e suprema'], ['F', 'Plantar, desarmar, pegar arma'], ['G', 'Largar o Sifão'], ['1, 2, 3 ou roda', 'Trocar arma'], ['V', 'Inspecionar a arma'], ['B', 'Loja na fase de compra'], ['Tab', 'Placar'], ['Esc ou P', 'Pausa']];
$('#keys').innerHTML = KEYS.map(k => `<dt>${k[0]}</dt><dd>${k[1]}</dd>`).join('');
// Prender o cursor pode falhar por um instante (logo após Esc, ou sem clique). Só cai no modo livre após várias recusas seguidas, e continua tentando a cada clique.
let letGo = false, fails = 0, retryT = 0;
const wantLock = () => !TOUCH && playing && !paused && !locked && $('#shop').hidden;
function lockFail(e) { if (e && (e.name === 'AbortError' || e.name === 'InvalidStateError')) return; if (!wantLock()) return; if (++fails >= 4) { noLock = true; return; } clearTimeout(retryT); retryT = setTimeout(() => wantLock() && lock(), 1300); }
function lock() { if (!wantLock()) return; try { const p = $('#view').requestPointerLock(); if (p && p.catch) p.catch(lockFail); } catch (e) { lockFail(e); } }
function unlock() { clearTimeout(retryT); if (document.pointerLockElement) { letGo = true; document.exitPointerLock(); } }
document.addEventListener('pointerlockchange', () => { const was = locked; locked = !!document.pointerLockElement; if (locked) { fails = 0; noLock = false; drag = null; clearTimeout(retryT); if (!playing || paused || !$('#shop').hidden) unlock(); } else if (was) { const mine = letGo; letGo = false; mFire = mAds = false; if (!mine && playing && $('#shop').hidden && !paused) setPause(true); else if (mine) lock(); } });
function look(dx, dy) { const e = me(); if (!e || !e.alive || paused) return; const s = .0021 * cfg.sens * (e.ads ? 1 / (WEAPONS[e.cur].zoom || 1) : 1); e.yaw = wrap(e.yaw - dx * s); e.pitch = clamp(e.pitch - dy * s, -1.5, 1.5); }
addEventListener('mousemove', e => { if (locked) look(clamp(e.movementX, -400, 400), clamp(e.movementY, -400, 400)); else if (noLock && playing && !TOUCH && $('#shop').hidden) { if (drag) look((e.clientX - drag.x) * 1.4, (e.clientY - drag.y) * 1.4); drag = { x: e.clientX, y: e.clientY }; } });
$('#view').addEventListener('mousedown', e => { if (TOUCH || !playing || paused) return; if (!locked) { const free = noLock && $('#shop').hidden; openShop(false); lock(); if (!free) return; } if (!me().alive) { if (e.button === 0) specI++; return; } if (e.button === 0) mFire = true; if (e.button === 2) mAds = true; });
addEventListener('mouseup', e => { if (e.button === 0) mFire = false; if (e.button === 2) mAds = false; }); addEventListener('contextmenu', e => playing && e.preventDefault());
addEventListener('wheel', e => { if (playing && !paused && $('#shop').hidden) cycle(e.deltaY > 0 ? 1 : -1); }, { passive: true });
function cycle(d) { const e = me(), l = [e.pri, e.sec, 'faca'].filter(Boolean); equip(e, l[(l.indexOf(e.cur) + d + l.length) % l.length]); }
function act(k) { const e = me(); if (!e.alive) { if (k === 'jump') specI++; return; } if (k === 'reload') reload(e); if (k === 'q' || k === 'e' || k === 'x') { if (!cast(e, k)) Sfx.no(); } if (k === 'use' && pickable(e)) pickDrop(e); if (k === 'drop' && G.spike.by === e && G.phase === 'live') { const d = dirOf(e.yaw, 0); dropSpike(e); for (const k of [2, 1]) if (!blocked(e.pos.x + d.x * k, e.pos.z + d.z * k, e.pos.y)) { G.spike.x = e.pos.x + d.x * k; G.spike.z = e.pos.z + d.z * k; break; } } }
addEventListener('keydown', e => {
  if (!playing || /INPUT|SELECT/.test(e.target.tagName) && e.code !== 'Escape') return; const c = e.code; if (['Tab', 'Space', 'ControlLeft', 'KeyF', 'Slash', 'Quote'].includes(c) || e.ctrlKey && c !== 'KeyC') e.preventDefault(); if (e.repeat) return;
  if (c === 'Escape' && !$('#shop').hidden) { openShop(false); return; } if (c === 'Escape' || c === 'KeyP') { setPause(!paused); return; } if (paused) return;
  keys[c] = true; if (c === 'KeyB') openShop($('#shop').hidden); if (c === 'KeyZ' && !$('#shop').hidden && undoBuy(me())) { Sfx.click(); drawShop(); } if (c === 'Tab') { drawScore('#score'); show('#score', true); }
  const w = me(); if (w.alive) { if (c === 'Digit1' && w.pri) equip(w, w.pri); if (c === 'Digit2') equip(w, w.sec); if (c === 'Digit3') equip(w, 'faca'); if (c === 'KeyV') VM.inspect(); }
  const m = { KeyR: 'reload', KeyQ: 'q', KeyE: 'e', KeyX: 'x', KeyF: 'use', KeyG: 'drop', Space: 'jump' }[c]; if (m) act(m); });
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'Tab') show('#score', false); });
addEventListener('blur', () => { for (const k in keys) keys[k] = false; mFire = mAds = false; }); document.addEventListener('visibilitychange', () => { if (document.hidden && playing) setPause(true); });
if (TOUCH) {
  $('#touch').hidden = false; let lid = null, lp;
  $('#view').addEventListener('pointerdown', e => { if (lid === null) { lid = e.pointerId; lp = e; $('#view').setPointerCapture(lid); } if (playing && !me().alive) specI++; });
  const mv = e => { if (!playing) return; look((e.clientX - lp.clientX) * 2.6, (e.clientY - lp.clientY) * 2.6); lp = e; }; $('#view').addEventListener('pointermove', e => { if (e.pointerId === lid) mv(e); });
  for (const t of ['pointerup', 'pointercancel']) $('#view').addEventListener(t, e => { if (e.pointerId === lid) lid = null; });
  const st = $('#stick'), sm = e => { const b = st.getBoundingClientRect(); let x = (e.clientX - b.left - 65) / 50, y = (e.clientY - b.top - 65) / 50; const L = Math.hypot(x, y); if (L > 1) { x /= L; y /= L; } stick = { x, y }; st.firstChild.style.transform = `translate(${x * 38}px,${y * 38}px)`; };
  st.addEventListener('pointerdown', e => { st.setPointerCapture(e.pointerId); sm(e); }); st.addEventListener('pointermove', e => st.hasPointerCapture(e.pointerId) && sm(e)); for (const t of ['pointerup', 'pointercancel']) st.addEventListener(t, () => { stick = { x: 0, y: 0 }; st.firstChild.style.transform = ''; });
  document.querySelectorAll('#touch button').forEach(b => { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); lpB = e; if (k === 'ads' || k === 'crouch') tk[k] = !tk[k]; else tk[k] = true; if (k === 'swap') cycle(1); else if (k === 'shop') openShop($('#shop').hidden); else if (k === 'pause') setPause(true); else act(k); });
    let lpB; b.addEventListener('pointermove', e => { if (k === 'fire' && tk.fire && lpB) { look((e.clientX - lpB.clientX) * 2.2, (e.clientY - lpB.clientY) * 2.2); lpB = e; } }); for (const t of ['pointerup', 'pointercancel']) b.addEventListener(t, () => { if (k !== 'ads' && k !== 'crouch') tk[k] = false; }); });
}
function pickable(e) { const S = G.spike; if (S.state === 'set' && dist(e.pos, S) < 1.9 && !isAtk(e) || S.by === e && inSite(e.pos.x, e.pos.z)) return null; return G.drops.find(d => dist(d, e.pos) < 2); }
function readInput() {
  const e = me(), I = e.in, z = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + stick.y, x = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + stick.x, c = Math.cos(e.yaw), s = Math.sin(e.yaw), sh = !$('#shop').hidden;
  I.mx = x * c + z * s; I.mz = -x * s + z * c; I.jump = keys.Space || tk.jump; I.crouch = keys.KeyC || keys.ControlLeft || tk.crouch; I.walk = keys.ShiftLeft || TOUCH && Math.hypot(stick.x, stick.y) < .55; I.fire = !sh && (mFire || tk.fire); I.ads = mAds || tk.ads; I.use = keys.KeyF || tk.use;
}

/* ---------- Telas ---------- */
function drawMenu() {
  $('#agents').innerHTML = AGENT_IDS.map(i => `<button role="radio" aria-checked="${i === cfg.agent}" data-a="${i}"><img alt="" src="${portraits[i]}">${AGENTS[i].name}<small>${AGENTS[i].role}</small></button>`).join('');
  const A = AGENTS[cfg.agent]; $('#info').innerHTML = `<p>${A.bio}</p><div>${['q', 'e', 'x'].map(k => `<b>${k.toUpperCase()}</b><span><strong>${A[k].name}.</strong> ${A[k].desc}</span>`).join('')}</div>`;
  $('#levels').innerHTML = Object.keys(LEVELS).map(l => `<button role="radio" aria-checked="${l === cfg.level}" data-l="${l}">${LEVELS[l].name}</button>`).join('');
  if (menuM) scene.remove(menuM); menuM = makeAgent(cfg.agent, 0); menuM.position.set(39, 0, 57); menuM.userData.hold.add(makeGun('rajada')); scene.add(menuM);
}
let menuM = null;
$('#agents').onclick = e => { const b = e.target.closest('[data-a]'); if (b) { cfg.agent = b.dataset.a; save(); drawMenu(); $(`[data-a=${cfg.agent}]`).focus(); } };
$('#levels').onclick = e => { const b = e.target.closest('[data-l]'); if (b) { cfg.level = b.dataset.l; save(); drawMenu(); } };
function play() { Sfx.init(); Sfx.setVol(cfg.volu); show('#menu', false); show('#final', false); show('#hud', true); if (menuM) { scene.remove(menuM); menuM = null; } playing = true; paused = false; mapFlip = null; newMatch(cfg.agent, cfg.level); lock(); }
$('#play').onclick = play; $('#again').onclick = play;
function toMenu() { playing = false; for (const i of document.querySelectorAll('#fx i')) i.style.opacity = 0; paused = false; G.phase = 'menu'; ['#hud', '#pause', '#shop', '#score', '#final'].forEach(s => show(s, false)); show('#menu', true); bodies.forEach(m => scene.remove(m)); unlock(); drawMenu(); }
$('#tomenu').onclick = $('#quit').onclick = toMenu;
function setPause(v) { if (playing) paused = v; show('#pause', v); $('#pt').textContent = playing ? 'Pausa' : 'Ajustes'; $('#resume').textContent = playing ? 'Continuar' : 'Fechar'; show('#quit', playing); if (v) { mFire = mAds = false; unlock(); } else if (playing && $('#shop').hidden) lock(); }
$('#openset').onclick = () => setPause(true); $('#resume').onclick = () => setPause(false);
for (const k of ['sens', 'volu', 'fov', 'cor', 'qual']) { const i = $('#' + k), o = $('#o' + k), f = () => { if (o) o.textContent = k === 'volu' ? Math.round(cfg.volu * 100) + '%' : k === 'fov' ? cfg.fov + '°' : (+cfg.sens).toFixed(2); $('#cross').style.setProperty('--c', cfg.cor); }; i.value = cfg[k]; f(); i.oninput = () => { cfg[k] = i.type === 'range' ? +i.value : i.value; f(); save(); if (k === 'volu') Sfx.setVol(cfg.volu); if (k === 'qual') resize(); }; }

function openShop(v) { if (v && (G.phase !== 'buy' || !me().alive)) return; const was = !$('#shop').hidden; show('#shop', v); if (v) { drawShop(); mFire = false; unlock(); } else if (was && playing) lock(); }
function drawShop() {
  const e = me(), A = AGENTS[e.agent], it = (k, id, n, c, d, has, img) => `<button class="item${has ? ' has' : ''}" data-b="${k}:${id}" ${has !== true && e.money < c || has === true ? 'disabled' : ''}><span>${n}<b>${c ? '$' + c : 'Grátis'}</b></span>${img ? `<img alt="" src="${gunPics[id]}">` : ''}<small>${d}</small></button>`;
  const ws = l => l.map(i => it('w', i, WEAPONS[i].name, WEAPONS[i].cost, WEAPONS[i].desc, e.pri === i || e.sec === i, true)).join('');
  $('#shop').innerHTML = `<div class="head"><h2>Loja</h2><span class="m">$${e.money}</span><button data-u>Desfazer${TOUCH ? '' : ' (Z)'}</button><button class="go" data-x>Pronto</button></div><div class="cols"><div><h3>Pistolas</h3>${ws(['pingo', 'trovoada'])}<h3>Colete</h3>${Object.keys(SHIELDS).map(s => it('s', s, SHIELDS[s].name, SHIELDS[s].cost, `+${SHIELDS[s].v} de proteção`, e.armor >= SHIELDS[s].v)).join('')}</div><div><h3>De perto</h3>${ws(['arpeu', 'siri'])}</div><div><h3>Fuzis e sniper</h3>${ws(['ventosul', 'rajada', 'albatroz'])}</div><div><h3>Habilidades</h3>${['q', 'e'].map(k => it('a', k, `${A[k].name} ${e[k]}/${A[k].max}`, A[k].cost, A[k].desc, e[k] >= A[k].max)).join('')}</div></div>`;
}
$('#shop').onclick = ev => { if (ev.target.closest('[data-x]')) return openShop(false); if (ev.target.closest('[data-u]')) { undoBuy(me()) ? Sfx.click() : Sfx.no(); return drawShop(); } const b = ev.target.closest('[data-b]'); if (b) { buy(me(), ...b.dataset.b.split(':')) ? Sfx.buy() : Sfx.no(); drawShop(); } };
function table() { return `<table><tr><th>Jogador</th><th>Abates</th><th>Mortes</th><th>Assist.</th><th>$</th></tr>${[0, 1].map(t => G.ents.filter(e => e.team === t).sort((a, b) => b.k - a.k).map(e => `<tr class="${t ? 'f' : 'a'}${e.alive ? '' : ' dead'}${e.isPlayer ? ' me' : ''}"><td>${e.name}, ${AGENTS[e.agent].name}</td><td>${e.k}</td><td>${e.d}</td><td>${e.a}</td><td>${t ? '' : e.money}</td></tr>`).join('')).join('')}</table>`; }
function drawScore(s) { $(s).innerHTML = `<h2>${G.score[0]} a ${G.score[1]}</h2>${table()}`; }
function finish() { playing = false; unlock(); show('#hud', false); show('#shop', false); show('#pause', false); show('#score', false); $('#final h2').textContent = G.score[0] > G.score[1] ? 'Vitória' : 'Derrota'; $('#final p').textContent = `${G.score[0]} a ${G.score[1]} no Porto Salgado`; $('#ftab').innerHTML = table().replaceAll(' dead', ''); $('#red').style.opacity = $('#blind').style.opacity = $('#fog').style.opacity = $('#scope').style.opacity = 0; show('#final', true); }

/* ---------- HUD ---------- */
const mapBase = document.createElement('canvas'); mapBase.width = 320; mapBase.height = 288; { const g = mapBase.getContext('2d'); for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) { const h = grid[idx(c, r)]; if (h === WALL) continue; g.fillStyle = h ? '#b98f5c' : inSite(mid(c), mid(r)) === 'A' ? '#e58a55' : inSite(mid(c), mid(r)) === 'B' ? '#5aa3cf' : '#dfe9dc'; g.fillRect(c * 8, r * 8, 8.3, 8.3); } }
let mapFlip = null, last = {}; const put = (s, v) => { if (last[s] !== v) { last[s] = v; $(s).textContent = v; } };
function drawMap() {
  const g = $('#map').getContext('2d'), v = viewEnt(), flip = !isAtk(me()), k = 4; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 320, 288); if (flip) g.setTransform(-1, 0, 0, -1, 320, 288); g.globalAlpha = .9; g.drawImage(mapBase, 0, 0); g.globalAlpha = 1;
  const txt = (t, x, z, col, f = '900 26px "Saira Condensed",sans-serif') => { g.save(); g.translate(x * k, z * k); if (flip) g.rotate(Math.PI); g.font = f; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(t, 0, 1); g.restore(); };
  txt('A', 16, 20, '#053b40'); txt('B', 64, 20, '#053b40');
  for (const s of G.smokes) { g.fillStyle = '#8295a0cc'; g.beginPath(); g.arc(s.x * k, s.z * k, s.r * k, 0, 7); g.fill(); }
  for (const e of G.ents) { const X = e.pos.x * k, Z = e.pos.z * k; if (e.team === 0) { if (!e.alive) { txt('×', e.pos.x, e.pos.z, '#0a7a74'); continue; } g.save(); g.translate(X, Z); g.rotate(-e.yaw); if (e === v) { g.fillStyle = '#ffffff55'; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 46, -Math.PI / 2 - .7, -Math.PI / 2 + .7); g.fill(); } g.fillStyle = e === v ? '#ff7a1a' : '#0a9d92'; g.strokeStyle = '#053b40'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -12); g.lineTo(8, 8); g.lineTo(-8, 8); g.closePath(); g.fill(); g.stroke(); g.restore(); } else if (e.alive && (e.reveal > 0 || G.time - e.spotted < 1.5)) { const p = e.reveal > 0 ? e.pos : e.seenAt || e.pos; g.fillStyle = '#e8134a'; g.beginPath(); g.arc(p.x * k, p.z * k, 7, 0, 7); g.fill(); } }
  const S = G.spike; if (S.state === 'set' || S.state === 'down' && isAtk(me())) { g.fillStyle = '#ff7a1a'; g.strokeStyle = '#053b40'; g.lineWidth = 3; g.fillRect(S.x * k - 7, S.z * k - 7, 14, 14); g.strokeRect(S.x * k - 7, S.z * k - 7, 14, 14); }
}
function drawHud() {
  const v = viewEnt(), m = me(), w = WEAPONS[v.cur], a = v.ammo[v.cur], T = Math.max(0, Math.ceil(G.t)); put('#time', G.phase === 'end' ? '0:00' : `${T / 60 | 0}:${String(T % 60).padStart(2, '0')}`); put('#phase', { buy: 'Compra', live: 'Rodada ' + G.round, planted: 'Sifão ativo', end: 'Fim' }[G.phase] || ''); $('#clock').classList.toggle('hot', G.phase === 'planted' || G.phase === 'live' && T <= 10);
  put('#sa', '' + G.score[0]); put('#sb', '' + G.score[1]); const pk = G.ents.map(e => e.agent + +e.alive).join(); if (last.pk !== pk) { last.pk = pk; for (const t of [0, 1]) $(t ? '#pb' : '#pa').innerHTML = G.ents.filter(e => e.team === t).map(e => `<img alt="${e.name}" class="${e.alive ? '' : 'off'}" src="${portraits[e.agent]}">`).join(''); }
  put('#hp', '' + Math.ceil(v.hp)); $('#hpb').style.width = v.hp + '%'; put('#arm', v.armor ? `Colete ${v.armor}` : 'Sem colete'); put('#gn', v === m ? w.name : `Vendo ${v.name}`); put('#am', w.slot === 'melee' ? '∞' : '' + a.m); put('#ar', w.slot === 'melee' ? '' : v.reloadT > 0 ? '...' : '/ ' + a.r);
  const A = AGENTS[m.agent], ak = [m.agent, m.q, m.e, m.ult].join(); if (last.ak !== ak) { last.ak = ak; $('#abil').innerHTML = ['q', 'e', 'x'].map(k => { const n = k === 'x' ? m.ult : m[k], ok = k === 'x' ? n >= RULES.ult : n > 0; return `<button tabindex="-1" data-ab="${k}" class="${ok ? '' : 'no'}${k === 'x' && ok ? ' full' : ''}"><b>${k.toUpperCase()} ${k === 'x' ? n + '/' + RULES.ult : n}</b><span>${A[k].name}</span></button>`; }).join(''); }
  const S = G.spike; let h = ''; const F = TOUCH ? 'Usar' : 'F'; if (!m.alive) h = `${TOUCH ? 'Toque' : 'Clique'} para trocar de aliado`; else if (G.phase === 'buy') h = $('#shop').hidden ? (TOUCH ? 'Toque em Loja para comprar' : 'B abre a loja') : ''; else if (G.phase === 'live' && S.by === m && !m.use) h = inSite(m.pos.x, m.pos.z) ? `Segure ${F} para plantar` : 'Leve o Sifão até A ou B'; else if (G.phase === 'planted' && !isAtk(m) && dist(m.pos, S) < 1.9 && !m.use) h = `Segure ${F} para desarmar`; else { const d = pickable(m); if (d) h = `${F} pega ${WEAPONS[d.w].name}`; } if (playing && !TOUCH && !locked && !noLock && $('#shop').hidden && !paused) h = 'Clique para controlar a mira'; put('#hint', h);
  const u = v.use > 0; $('#bar').style.display = u ? 'block' : 'none'; if (u) { const pl = isAtk(v); $('#bar span').textContent = pl ? 'Plantando' : 'Desarmando'; $('#bar u').style.width = v.use / (pl ? RULES.plant : RULES.defuse) * 100 + '%'; }
  const sp = w.spread * (v.crouchK > .5 ? .7 : 1) + w.move * Math.min(1, v.speed / 5.4) ** 2 + (v.air ? .09 : 0) + v.bloom; $('#cross').style.setProperty('--g', 3 + Math.min(sp, .1) * 420 + 'px'); $('#cross').style.display = w.scope && v.ads ? 'none' : '';
  if ((frameN % 3) === 0) drawMap(); if ((frameN % 20) === 0 && !$('#score').hidden) drawScore('#score');
}
$('#gun').addEventListener('pointerdown', () => VM.inspect());
$('#abil').addEventListener('pointerdown', e => { const b = e.target.closest('[data-ab]'); if (b && TOUCH) act(b.dataset.ab); });

/* ---------- Quadro ---------- */
function viewEnt() { const m = me(); if (!m || m.alive) return m; const l = alive(0); return l.length ? l[specI % l.length] : m; }
let redV = 0, frameN = 0, lt = 0, fovNow = 60, pv = null;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - lt) / 1000 || 0); lt = t; tick(dt);
}
function tick(dt) {
  frameN++; document.body.classList.toggle('aim', playing && !paused && $('#shop').hidden);
  if (noLock && !locked && drag && playing && !paused && $('#shop').hidden) { const w = innerWidth, k = Math.max(60, w * .08), x = drag.x < k ? drag.x / k - 1 : drag.x > w - k ? (drag.x - w + k) / k : 0; if (x) look(x * dt * 1500, 0); }   // sem cursor preso, a borda da tela continua girando
  if (playing && !paused) { if (!G.auto) readInput(); step(dt); }
  if (!playing) {
    const wide = innerWidth > 900, a = Math.sin(performance.now() / 6000) * .12; if ($('#final').hidden) { cam.fov = wide ? 38 : 46; cam.position.set(39 - Math.sin(a + .35) * 3.7, 1.35, 57 - Math.cos(a + .35) * 3.7); cam.lookAt(39, 1.1, 57); cam.setViewOffset(innerWidth, innerHeight, wide ? -innerWidth * .2 : 0, wide ? 0 : innerHeight * .22, innerWidth, innerHeight); if (menuM) { menuM.userData.up.position.y = .86 + Math.sin(performance.now() / 700) * .006; menuM.rotation.y = a * .5; } } cam.updateProjectionMatrix(); spikeM.visible = spikeMark.visible = false; world.gates.visible = false; dyn.visible = false; rd.clear(); rd.render(scene, cam); return;
  }
  dyn.visible = true; const v = viewEnt(), w = WEAPONS[v.cur]; if (cam.view && cam.view.enabled) cam.clearViewOffset();
  // corpos
  for (const e of G.ents) { const m = bodies.get(e), U = m.userData; if (!e.alive) { U.fall = Math.min(1, (U.fall || 0) + dt * 3); m.visible = e !== v || true; m.rotation.x = U.fall * 1.45; m.position.y = e.pos.y + .1 * U.fall; U.mk.visible = false; continue; } U.fall = 0; m.rotation.set(0, e.yaw, 0, 'YXZ'); m.position.set(e.pos.x, e.pos.y, e.pos.z); m.visible = e !== v; U.mk.visible = e.team === 1 && e.reveal > 0; if (m.visible) poseAgent(m, e, paused ? 0 : dt); }
  // câmera
  shake = Math.max(0, shake - dt * 1.4); cam.position.set(v.pos.x + (Math.random() - .5) * shake * .15, eyeY(v) + (Math.random() - .5) * shake * .15, v.pos.z); if (!v.alive) cam.position.y = 1.2; cam.rotation.set(v.pitch + v.kickP * .75, v.yaw + v.kickY * .75, 0);
  const base = cam.aspect < 1 ? 74 : cfg.fov, want = v.ads ? base / w.zoom : base + (v.dash > 0 ? 9 : 0); fovNow += (want - fovNow) * Math.min(1, dt * 16); cam.fov = fovNow; cam.updateProjectionMatrix(); Sfx.ear = { x: v.pos.x, z: v.pos.z, yaw: v.yaw };
  // efeitos
  for (const q of tracers) if (q.t > 0 && (q.t -= dt) <= 0) q.m.visible = false; else q.m.material.opacity = q.t * 10;
  for (const q of puffs) if (q.t > 0) { q.t -= dt; q.v.y -= 7 * dt; q.m.position.addScaledVector(q.v, dt); q.m.scale.setScalar(Math.max(.001, q.s * Math.min(1, q.t * 5))); if (q.t <= 0) q.m.visible = false; }
  for (let i = rings.length; i--;) { const r = rings[i]; r.t += dt; const k = r.t / .7; r.m.scale.setScalar(Math.max(.01, r.r * Math.min(1, k))); r.m.material.opacity = 1 - k; if (k >= 1) { scene.remove(r.m); r.m.geometry.dispose(); rings.splice(i, 1); } }
  fxMesh.forEach(m => m.userData.live = false);
  sync(G.smokes, () => { const g = new THREE.Group(), mt = new THREE.MeshStandardMaterial({ color: 0xcfd8de, roughness: 1, side: THREE.DoubleSide, emissive: 0x8899a4, emissiveIntensity: .35 }); part(g, GEO.ball, mt, 0, 0, 0); for (let i = 0; i < 26; i++) { const y = 1 - i / 13, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.4; part(g, GEO.ball, mt, Math.cos(a) * r * .78, y * .78, Math.sin(a) * r * .78, .34, .34, .34); } return g; }, (m, s) => { m.position.set(s.x, s.y, s.z); m.scale.setScalar(s.r * Math.min(1, (14 - s.t) * 4 + .1, s.t * 3) * .93); m.rotation.y = s.t * .08; });
  sync(G.slows, s => { const m = new THREE.Mesh(new THREE.CircleGeometry(1, 36), new THREE.MeshStandardMaterial({ color: s.team ? 0xb03565 : 0x5a4bb5, transparent: true, opacity: .75, roughness: .15 })); m.rotation.x = -Math.PI / 2; return m; }, (m, s) => { m.position.set(s.x, .05, s.z); m.scale.setScalar(s.r * Math.min(1, (9 - s.t) * 4 + .05)); });
  sync(G.tempWalls, w => { const g = new THREE.Group(); w.cells.forEach(([c, r], i) => { part(g, UBOX, M(0xe8674f), mid(c), 1.25, mid(r), 1.96, 2.5, 1.96); for (let k = 0; k < 7; k++) part(g, GEO.ball, M([0xff9a6a, 0xf2c215, 0xf07a9a][k % 3]), mid(c) + Math.sin(k * 2.1 + i) * .85, .4 + k * .33, mid(r) + Math.cos(k * 2.1 + i) * .85, .32, .4, .32); }); return g; }, (m, w) => { m.scale.y = Math.min(1, (14 - w.t) * 5 + .02); });
  sync(G.fly, f => { const m = new THREE.Mesh(GEO.ball, new THREE.MeshBasicMaterial({ color: f.kind === 'flash' ? 0xfff6c0 : f.kind === 'smoke' ? 0xe0e8ee : 0x7d6bd6 })); m.scale.setScalar(.11); return m; }, (m, f) => m.position.set(f.x, f.y, f.z));
  sync(G.strikes, s => { const m = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 40, 1, true), new THREE.MeshBasicMaterial({ color: 0x4fd0ff, transparent: true, opacity: .4, side: THREE.DoubleSide, depthWrite: false })); return m; }, (m, s) => { const h = .3 + (1.7 - s.t) * 2; m.position.set(s.x, h / 2, s.z); m.scale.set(s.r, h, s.r); });
  sync(G.drops, d => { const g = makeGun(d.w); g.rotation.z = Math.PI / 2; g.rotation.y = d.id * 6; g.position.set(d.x, d.y + .06, d.z); return g; });
  fxMesh.forEach((m, k) => { if (!m.userData.live) { dyn.remove(m); fxMesh.delete(k); } });
  const S = G.spike, vis = S.state === 'set' || S.state === 'down' || S.state === 'off'; spikeM.visible = vis; if (vis) { spikeM.position.set(S.x, S.y || 0, S.z); spikeL.material.color.set(S.state === 'off' ? 0x4dffa0 : G.time < S.beep - .1 && S.state === 'set' ? 0xff2020 : 0xffb060); }
  spikeMark.visible = S.state === 'set' || S.state === 'down' && isAtk(me()); if (spikeMark.visible) spikeMark.position.set(S.x, 1.2, S.z); world.gates.visible = G.phase === 'buy';
  rd.clear(); rd.render(scene, cam);
  // arma em primeira pessoa
  VM.update(v, w, paused ? 0 : dt, innerWidth < innerHeight); vmFlashT -= dt;
  if (casePend > 0 && (casePend -= dt) <= 0) ejectCase(caseW);
  for (const q of shells) if (q.t > 0) { q.t -= dt; q.v.y -= 5.5 * dt; q.m.position.addScaledVector(q.v, dt); q.m.rotation.x += dt * 17; q.m.rotation.z += dt * 11; if (q.t <= 0) q.m.visible = false; }
  if (v.alive && !(w.scope && v.ads)) {
    vm.updateMatrixWorld(true); muz.set(0, w === WEAPONS.arpeu ? .04 : .036, VM.gun.userData.end - .03).applyMatrix4(vm.matrixWorld); vmFlash.visible = vmFlashT > 0; flashL.intensity = vmFlash.visible ? 1.6 : 0;
    if (vmFlash.visible) { vmFlash.position.copy(muz); flashL.position.copy(muz); flashL.position.y += .08; vmFlash.material.rotation = Math.random() * 6; vmFlash.scale.setScalar(rand(.2, .32) * (v.ads ? .55 : 1)); }
    for (const q of wisps) { if (q.t > 0) { if (q.t >= .55) q.m.position.copy(muz); q.t -= dt; const k = 1 - q.t / .55; q.m.position.y += dt * .12; q.m.scale.setScalar(.04 + k * .14); q.m.material.opacity = (1 - k) * .3 * (v.ads ? .4 : 1); } q.m.visible = q.t > 0; }
    rd.clearDepth(); rd.render(vs, vcam);
  }
  // camadas de tela
  if ((msgT -= dt) < 0) $('#msg').classList.remove('on'); hitT = Math.max(0, hitT - dt); $('#mark').style.opacity = hitT > 0 ? 1 : 0; redV = Math.max(0, redV - dt * 1.3); $('#red').style.opacity = Math.max(redV * .8, v.alive && v.hp < 30 ? .35 : 0); $('#blind').style.opacity = v.alive ? clamp(v.blind * 1.6, 0, 1) : 0; $('#scope').style.opacity = w.scope && v.ads ? 1 : 0;
  let inS = 0; for (const s of G.smokes) inS = Math.max(inS, clamp((s.r + .1 - Math.hypot(s.x - cam.position.x, s.y - cam.position.y, s.z - cam.position.z)) * 1.5, 0, .97)); $('#fog').style.opacity = inS;
  dmgLog = dmgLog.filter(d => (d.t -= dt) > 0); $('#dirs').innerHTML = dmgLog.slice(-4).map(d => { const a = wrap(Math.atan2(-(d.x - v.pos.x), -(d.z - v.pos.z)) - v.yaw); return `<i style="transform:rotate(${-a}rad) translateY(-120px);opacity:${Math.min(1, d.t)}"></i>`; }).join('');
  if (playing) drawHud();
}
drawMenu(); requestAnimationFrame(frame);
