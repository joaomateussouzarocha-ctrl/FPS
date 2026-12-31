// Mapa "Porto Salgado": grade de células de 2 m, colisão, raios, caminhos e cenário.
const CELL = 2, GW = 40, GH = 36, WALL = 99;
const grid = new Float32Array(GW * GH).fill(WALL);   // altura sólida de cada célula
const temp = new Float32Array(GW * GH);              // paredes criadas por habilidade
const idx = (c, r) => r * GW + c;
const cellOf = v => Math.floor(v / CELL);
const mid = c => c * CELL + 1;
const inG = (c, r) => c >= 0 && r >= 0 && c < GW && r < GH;
const hAt = (c, r) => inG(c, r) ? Math.max(grid[idx(c, r)], temp[idx(c, r)]) : WALL;
const isOpen = (c, r) => hAt(c, r) === 0;

const SITES = { A: { r: [4, 7, 11, 12] }, B: { r: [28, 7, 35, 12] } };
const inSite = (x, z) => { const c = cellOf(x), r = cellOf(z);
  for (const k in SITES) { const s = SITES[k].r; if (c >= s[0] && c <= s[2] && r >= s[1] && r <= s[3]) return k; } return null; };
const ATK_LINE = 27, DEF_LINE = 16;                  // limites da fase de compra (linhas da grade)
const PLANTERS = [];
{
  const carve = (a, b, c, d, h = 0) => { for (let r = b; r <= d; r++) for (let q = a; q <= c; q++) grid[idx(q, r)] = h; };
  [[14,30,25,34],[3,29,13,32],[3,14,7,29],[3,6,13,14],[26,29,36,32],[32,14,36,29],[26,6,36,14],
   [17,12,22,30],[16,16,23,22],[10,18,16,20],[10,14,12,20],[23,18,29,20],[27,14,29,20],
   [14,1,25,5],[8,2,14,4],[8,2,10,6],[25,2,31,4],[29,2,31,6],[18,5,21,12],[13,9,18,10],[21,9,26,10]].forEach(a => carve(...a));
  // blocos que quebram linhas de visão
  [[19,18,20,20],[17,26,19,26],[20,7,21,7],[18,11,18,11],[14,31,14,31],[25,31,25,31]].forEach(a => carve(...a, WALL));
  // caixas altas (2,2 m) e baixas (1,1 m)
  [[6,9],[7,9],[10,11],[32,10],[33,10],[29,8],[3,21],[36,20],[13,19],[26,19],[22,14],[5,27],[34,26],[15,4],[24,4]].forEach(([c, r]) => grid[idx(c, r)] = 2.2);
  [[8,9],[4,12],[10,12],[31,10],[35,12],[29,9],[4,21],[7,17],[35,20],[32,16],[17,18],[22,20],[21,14],[17,24],[22,23],[12,8],[27,12],[11,14],[28,16],[20,1]].forEach(([c, r]) => grid[idx(c, r)] = 1.1);
  [[3,6],[13,14],[36,6],[26,14],[16,16],[23,22],[14,34],[25,34],[14,1],[25,1]].forEach(([c, r]) => { grid[idx(c, r)] = 1.1; PLANTERS.push([c, r]); });
}

/** Raio contra o cenário. Retorna distância e normal do primeiro impacto. */
function rayWorld(ox, oy, oz, dx, dy, dz, max) {
  let c = cellOf(ox), r = cellOf(oz), t = 0, nx = 0, nz = 0, first = true;
  const sc = dx > 0 ? 1 : -1, sr = dz > 0 ? 1 : -1;
  const tdx = dx ? Math.abs(CELL / dx) : Infinity, tdz = dz ? Math.abs(CELL / dz) : Infinity;
  let tx = dx ? ((c + (dx > 0)) * CELL - ox) / dx : Infinity, tz = dz ? ((r + (dz > 0)) * CELL - oz) / dz : Infinity;
  const floor = dy < 0 ? -oy / dy : Infinity;
  while (t < max) {
    const out = Math.min(tx, tz), h = hAt(c, r);
    if (h > 0) {
      const y = oy + dy * t;
      if (y < h && !first) return { t, nx, ny: 0, nz };
      if (dy < 0 && y >= h && oy + dy * out < h) { const k = (h - oy) / dy; return k < max ? { t: k, nx: 0, ny: 1, nz: 0 } : { t: max, none: true }; }
    }
    if (floor <= out) return floor < max ? { t: floor, nx: 0, ny: 1, nz: 0 } : { t: max, none: true };
    first = false; t = out;
    if (tx < tz) { c += sc; tx += tdx; nx = -sc; nz = 0; } else { r += sr; tz += tdz; nx = 0; nz = -sr; }
  }
  return { t: max, none: true };
}
function clearLine(a, ay, b, by) {
  const dx = b.x - a.x, dy = by - ay, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1e-4;
  return rayWorld(a.x, ay, a.z, dx / d, dy / d, dz / d, d).none === true;
}
const RAD = .38;
function blocked(x, z, y) {
  for (let r = cellOf(z - RAD); r <= cellOf(z + RAD); r++) for (let c = cellOf(x - RAD); c <= cellOf(x + RAD); c++) if (hAt(c, r) > y + .2) return true;
  return false;
}
function groundAt(x, z, y) {
  let g = 0;
  for (let r = cellOf(z - RAD); r <= cellOf(z + RAD); r++) for (let c = cellOf(x - RAD); c <= cellOf(x + RAD); c++) { const h = hAt(c, r); if (h <= y + .2 && h > g) g = h; }
  return g;
}
function nearestOpen(c, r) {
  for (let k = 0; k < 8; k++) for (let j = -k; j <= k; j++) for (let i = -k; i <= k; i++)
    if (Math.max(Math.abs(i), Math.abs(j)) === k && isOpen(c + i, r + j)) return [c + i, r + j];
  return [c, r];
}
/** A* em 8 direções, sem cortar quinas. Devolve lista de [c, r] ou null. */
function findPath(x0, z0, c1, r1) {
  let [c0, r0] = nearestOpen(cellOf(x0), cellOf(z0)); [c1, r1] = nearestOpen(c1, r1);
  const N = GW * GH, g = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), done = new Uint8Array(N), open = [];
  const h = (c, r) => { const a = Math.abs(c - c1), b = Math.abs(r - r1); return Math.max(a, b) + .414 * Math.min(a, b); };
  const s = idx(c0, r0), goal = idx(c1, r1); g[s] = 0; open.push([h(c0, r0), s]);
  while (open.length) {
    let b = 0; for (let i = 1; i < open.length; i++) if (open[i][0] < open[b][0]) b = i;
    const cur = open[b][1]; open[b] = open[open.length - 1]; open.pop();
    if (done[cur]) continue; done[cur] = 1;
    if (cur === goal) { const p = []; for (let k = cur; k !== -1; k = from[k]) p.push([k % GW, Math.floor(k / GW)]); return p.reverse(); }
    const c = cur % GW, r = Math.floor(cur / GW);
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      if (!i && !j || !isOpen(c + i, r + j) || i && j && (!isOpen(c + i, r) || !isOpen(c, r + j))) continue;
      const n = idx(c + i, r + j), w = g[cur] + (i && j ? 1.414 : 1);
      if (w < g[n]) { g[n] = w; from[n] = cur; open.push([w + h(c + i, r + j), n]); }
    }
  }
  return null;
}

/* ---------- Cenário 3D ---------- */
function rng(seed) { return () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
function instanced(geo, mat, list, scene, shadow = true) {
  if (!list.length) return null;
  const m = new THREE.InstancedMesh(geo, mat, list.length), d = new THREE.Object3D(), col = new THREE.Color();
  list.forEach((q, i) => { d.position.set(q.x, q.y, q.z); d.rotation.set(q.rx || 0, q.ry || 0, q.rz || 0, 'YXZ'); d.scale.set(q.sx || 1, q.sy || 1, q.sz || 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix); if (q.color !== undefined) m.setColorAt(i, col.set(q.color)); });
  m.castShadow = m.receiveShadow = shadow; m.frustumCulled = false; scene.add(m); return m;
}

function buildWorld(scene) {
  const R = rng(77), W = GW * CELL, D = GH * CELL, pick = a => a[Math.floor(R() * a.length)];
  // céu, sol e mar
  const sun = new THREE.Vector3(-.55, .72, .42).normalize();
  scene.add(new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { s: { value: sun } },
    vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 p;uniform vec3 s;void main(){vec3 d=normalize(p);float h=max(d.y,0.);vec3 c=mix(vec3(.80,.94,.90),vec3(.10,.50,.72),pow(h,.55));float k=max(dot(d,s),0.);c+=vec3(1.,.75,.4)*(pow(k,12.)*.25+pow(k,900.)*3.);gl_FragColor=vec4(c,1.);}` })));
  scene.fog = new THREE.Fog(0xc4e6df, 70, 260);
  scene.add(new THREE.HemisphereLight(0xd8f4ff, 0xc9a878, 1.5));
  const L = new THREE.DirectionalLight(0xfff0d0, 2.9); L.position.set(W / 2 + sun.x * 90, sun.y * 90, D / 2 + sun.z * 90); L.target.position.set(W / 2, 0, D / 2);
  L.castShadow = true; L.shadow.mapSize.set(4096, 4096); const sc = L.shadow.camera; sc.left = -56; sc.right = 56; sc.top = 50; sc.bottom = -50; sc.near = 1; sc.far = 200; L.shadow.bias = -.0004; L.shadow.normalBias = .05; scene.add(L, L.target);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(390, 40), new THREE.MeshStandardMaterial({ color: 0x0d8a94, roughness: .25, metalness: .1 })); sea.rotation.x = -Math.PI / 2; sea.position.set(W / 2, -1.2, D / 2); scene.add(sea);

  // piso de pedra e calçada em ondas
  const stone = canvasTex(512, 512, (g, w, h) => { g.fillStyle = '#d8c6a2'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < 8; y++) for (let x = -1; x < 8; x++) { const v = R() * 22 - 11; g.fillStyle = `rgb(${212 + v},${193 + v},${157 + v})`; g.fillRect(x * 64 + (y % 2) * 32 + 2, y * 64 + 2, 60, 60); }
    for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(80,60,30,${R() * .12})`; g.fillRect(R() * w, R() * h, 2, 2); } }, W / 8, D / 8);
  const base = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshStandardMaterial({ map: stone, roughness: .95 })); base.rotation.x = -Math.PI / 2; base.position.set(W / 2, 0, D / 2); base.receiveShadow = true; scene.add(base);
  const wave = (a, b) => (g, w, h) => { g.fillStyle = a; g.fillRect(0, 0, w, h); g.strokeStyle = b; g.lineWidth = 30; for (let y = -64; y <= h + 64; y += 64) { g.beginPath(); for (let x = -8; x <= w + 8; x += 4) g.lineTo(x, y + 18 * Math.sin(x / w * Math.PI * 4)); g.stroke(); }
    for (let i = 0; i < 1800; i++) { g.fillStyle = `rgba(255,255,255,${R() * .16})`; g.fillRect(R() * w, R() * h, 5, 4); } };
  const pave = (c0, r0, c1, r1, a, b) => { const w = (c1 - c0 + 1) * CELL, d = (r1 - r0 + 1) * CELL; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: canvasTex(256, 256, wave(a, b), w / 5, d / 5), roughness: .9 })); m.rotation.x = -Math.PI / 2; m.position.set(c0 * CELL + w / 2, .015, r0 * CELL + d / 2); m.receiveShadow = true; scene.add(m); };
  pave(16, 16, 23, 22, '#e9e3d2', '#3b4a4d'); pave(...SITES.A.r, '#f0d9bd', '#d95f2b'); pave(...SITES.B.r, '#eadfca', '#2f7fb0');

  // prédios
  const plaster = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(120,95,60,${R() * .05})`; const s = R() * 34; g.fillRect(R() * w, R() * h, s, s * .5); } const k = g.createLinearGradient(0, h * .6, 0, h); k.addColorStop(0, 'rgba(110,80,50,0)'); k.addColorStop(1, 'rgba(110,80,50,.28)'); g.fillStyle = k; g.fillRect(0, 0, w, h); });
  const tones = [0xfff6e6, 0xf7cf7a, 0x8fd0c8, 0xf2a488, 0xfff6e6, 0xa9cfe6, 0xf6e2c0];
  const walls = [], bands = [], caps = [], shutters = [], frames = [], awn = [], doors = [], blocks = {};
  const box = new THREE.BoxGeometry(1, 1, 1);
  for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) {
    if (grid[idx(c, r)] !== WALL) continue;
    const key = Math.floor((c + 1) / 5) + '_' + Math.floor((r + 2) / 5), b = blocks[key] ||= { h: 4.6 + Math.floor(R() * 4) * .9, t: pick(tones), s: pick([0x1f7a78, 0xc4502a, 0x2c5f8f, 0x6c8f3a]) };
    const x = mid(c), z = mid(r); walls.push({ x, y: b.h / 2, z, sx: 2, sy: b.h, sz: 2, color: b.t }); caps.push({ x, y: b.h + .1, z, sx: 2.24, sy: .22, sz: 2.24, color: 0xc9683d });
    for (const [i, j, ry] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) {
      if (!inG(c + i, r + j) || grid[idx(c + i, r + j)] === WALL) continue;
      const at = (d, y) => ({ x: x + i * (1 + d), y, z: z + j * (1 + d), ry });
      bands.push({ ...at(.015, .4), sx: 2, sy: .8, sz: .05, color: b.s });
      const k = R();
      if (k < .5) { frames.push({ ...at(.02, 3.1), sx: 1.3, sy: 1.5, sz: .08, color: 0xfffaf0 }); shutters.push({ ...at(.05, 3.1), sx: 1.08, sy: 1.28, sz: .08, color: b.s }); if (R() < .35) awn.push({ ...at(.42, 4.05), sx: 1.7, sy: .07, sz: .95, rx: .45, color: pick([0xff7a1a, 0xf2c215, 0xffffff, 0x1f9a94]) }); }
      else if (k < .62 && grid[idx(c + i, r + j)] === 0) { frames.push({ ...at(.02, 1.2), sx: 1.4, sy: 2.4, sz: .08, color: 0xfffaf0 }); doors.push({ ...at(.05, 1.12), sx: 1.12, sy: 2.24, sz: .08, color: b.s }); }
    }
  }
  const std = o => new THREE.MeshStandardMaterial({ roughness: .85, ...o });
  instanced(box, std({ map: plaster }), walls, scene); instanced(box, std({}), caps, scene); instanced(box, std({}), bands, scene); instanced(box, std({}), frames, scene);
  const slat = canvasTex(64, 128, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.28)'; for (let y = 4; y < h; y += 10) g.fillRect(5, y, w - 10, 3); g.fillRect(w / 2 - 1, 0, 2, h); });
  instanced(box, std({ map: slat }), shutters, scene); instanced(box, std({ map: slat }), doors, scene); instanced(box, std({ side: THREE.DoubleSide }), awn, scene);

  // caixas de carga
  const wood = canvasTex(256, 256, (g, w, h) => { for (let i = 0; i < 6; i++) { const v = R() * 26; g.fillStyle = `rgb(${190 + v},${142 + v},${88 + v})`; g.fillRect(0, i * 43, w, 41); } g.fillStyle = '#8d5f33'; g.fillRect(0, 0, w, 22); g.fillRect(0, h - 22, w, 22); g.fillRect(0, 0, 22, h); g.fillRect(w - 22, 0, 22, h); });
  const metal = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 32) { g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(x, 0, 10, h); } g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, w, 10); g.fillRect(0, h - 10, w, 10); });
  const low = [], tall = [], pots = [];
  for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) { const h = grid[idx(c, r)]; if (!h || h === WALL) continue;
    const q = { x: mid(c), y: h / 2, z: mid(r), sx: 1.98, sy: h, sz: 1.98 };
    if (PLANTERS.some(p => p[0] === c && p[1] === r)) pots.push({ ...q, color: 0xe9ddc6 }); else if (h > 2) tall.push({ ...q, color: pick([0x1f8a88, 0xe0682c, 0x2f6ea3]) }); else low.push(q); }
  instanced(box, std({ map: wood }), low, scene); instanced(box, std({ map: metal, metalness: .15 }), tall, scene); instanced(box, std({ map: plaster }), pots, scene);

  // palmeiras: nos canteiros e em volta da ilha
  const trunks = [], leaves = [];
  const palm = (x, y, z, h) => { trunks.push({ x, y: y + h / 2, z, sx: 1, sy: h, sz: 1, rz: (R() - .5) * .1 }); const n = 9; for (let i = 0; i < n; i++) leaves.push({ x, y: y + h, z, ry: i / n * 6.283 + R() * .3, rx: .1 + R() * .3, sx: 1, sy: 1, sz: 1 + R() * .3, color: pick([0x3f8f3a, 0x5aa83f, 0x2f7a3c]) }); };
  PLANTERS.forEach(([c, r]) => palm(mid(c), 1, mid(r), 4.2 + R() * 1.6));
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; palm(W / 2 + Math.cos(a) * (W / 2 + 5 + R() * 4), 0, D / 2 + Math.sin(a) * (D / 2 + 9 + R() * 4), 8 + R() * 5); }
  const lg = new THREE.BufferGeometry(), v = [], ix = []; for (let i = 0; i <= 5; i++) { const t = i / 5, w = .34 * Math.sin(Math.PI * (t * .85 + .12)), y = .55 * Math.sin(t * 2.4) - t * t * .9; v.push(-w, y - w * .5, t * 2.6, 0, y, t * 2.6, w, y - w * .5, t * 2.6); if (i) { const b = i * 3; ix.push(b - 3, b - 2, b, b, b - 2, b + 1, b - 2, b - 1, b + 1, b + 1, b - 1, b + 2); } }
  lg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); lg.setIndex(ix); lg.computeVertexNormals();
  instanced(new THREE.CylinderGeometry(.12, .2, 1, 7), std({ color: 0x9a7550 }), trunks, scene); instanced(lg, std({ side: THREE.DoubleSide }), leaves, scene);

  // bandeirinhas
  const flags = [], fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute([-.17, 0, 0, .17, 0, 0, .17, -.42, 0, -.17, 0, 0, .17, -.42, 0, 0, -.28, 0, -.17, 0, 0, 0, -.28, 0, -.17, -.42, 0], 3)); fg.computeVertexNormals();
  const line = (x0, z0, x1, z1, y) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / .5), pts = []; for (let i = 0; i <= n; i++) { const t = i / n, yy = y - Math.sin(t * Math.PI) * .7; pts.push(new THREE.Vector3(x0 + (x1 - x0) * t, yy, z0 + (z1 - z0) * t)); flags.push({ ...pts[i], x: pts[i].x, y: yy, z: pts[i].z, ry: -Math.atan2(z1 - z0, x1 - x0), color: [0xff7a1a, 0xf2c215, 0x1fa39c, 0xffffff, 0xe0457b][i % 5] }); } scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x554433 }))); };
  line(32, 32, 48, 46, 4.5); line(48, 32, 32, 46, 4.5); line(34, 56, 46, 57, 4.4); line(6, 40, 16, 41, 4.4); line(64, 40, 74, 41, 4.4); line(6, 28, 14, 14, 4.5); line(58, 14, 74, 27, 4.5); line(28, 62, 52, 66, 4.5);
  instanced(fg, std({ side: THREE.DoubleSide }), flags, scene);

  // farol ao longe, morros e nuvens
  for (let i = 0; i < 6; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(3.4 - i * .32, 3.7 - i * .32, 6, 20), std({ color: i % 2 ? 0xe0502c : 0xffffff })); m.position.set(-26, i * 6 + 2, -30); scene.add(m); }
  const lamp = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 3, 12), new THREE.MeshBasicMaterial({ color: 0xffe9a0 })); lamp.position.set(-26, 36, -30); const roof = new THREE.Mesh(new THREE.ConeGeometry(2.6, 2.6, 12), std({ color: 0xe0502c })); roof.position.set(-26, 38.8, -30); scene.add(lamp, roof);
  instanced(new THREE.SphereGeometry(1, 14, 10), std({ fog: true }), Array.from({ length: 12 }, (_, i) => ({ x: W / 2 + Math.cos(i * .33 - 2.9) * (190 + R() * 50), y: -8, z: D / 2 + Math.sin(i * .33 - 2.9) * (190 + R() * 50), sx: 34 + R() * 24, sy: 34 + R() * 34, sz: 30, color: pick([0x4f8f78, 0x3f7f70, 0x68a088]) })), scene, false);
  const cl = []; for (let i = 0; i < 16; i++) { const a = R() * 6.283, d = 190 + R() * 90, y = 85 + R() * 70; for (let k = 0; k < 4; k++) cl.push({ x: W / 2 + Math.cos(a) * d + (R() - .5) * 34, y: y + R() * 6, z: D / 2 + Math.sin(a) * d + (R() - .5) * 34, sx: 13 + R() * 12, sy: 4 + R() * 4, sz: 10 + R() * 6 }); }
  instanced(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: .8 }), cl, scene, false);

  // letras das estações, pintadas nas paredes
  const sign = (t, col, x, y, z, ry, s = 1.7) => { const m = new THREE.Mesh(new THREE.CircleGeometry(s / 2, 28), new THREE.MeshStandardMaterial({ map: canvasTex(128, 128, (g) => { g.fillStyle = col; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.font = '800 96px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 64, 69); }) })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); };
  sign('A', '#d95f2b', 13, 4.1, 12.12, 0); sign('B', '#2f7fb0', 67 - 12, 4.1, 12.12, 0); sign('A', '#d95f2b', 6.12, 3.9, 47, Math.PI / 2, 1.3); sign('B', '#2f7fb0', 73.88, 3.9, 47, -Math.PI / 2, 1.3);

  // barreiras da fase de compra
  const gates = new THREE.Group(), gm = side => new THREE.MeshBasicMaterial({ color: side ? 0xff7a1a : 0x19c9bd, transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false });
  [[ATK_LINE, 1], [DEF_LINE, 0]].forEach(([r, s]) => { const m = gm(s); for (let c = 0; c < GW; c++) if (grid[idx(c, r)] < WALL && grid[idx(c, r - 1)] < WALL) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2, 3.4), m); p.position.set(mid(c), 1.7, r * CELL); gates.add(p); } });
  scene.add(gates);
  return { gates };
}
