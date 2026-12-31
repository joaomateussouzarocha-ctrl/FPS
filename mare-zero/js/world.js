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

/** Par cor + relevo pintado junto: draw(cor, relevo, w, h). */
function relief(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'), b = document.createElement('canvas'); c.width = b.width = w; c.height = b.height = h; const gb = b.getContext('2d'); gb.fillStyle = '#888'; gb.fillRect(0, 0, w, h); draw(c.getContext('2d'), gb, w, h);
  const t = [c, b].map((q, i) => { const t = new THREE.CanvasTexture(q); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8; if (!i) t.colorSpace = THREE.SRGBColorSpace; return t; }); return { map: t[0], bumpMap: t[1] };
}
/** Textura em coordenadas do mundo (metros por repetição) com variação larga de tom, para não repetir por célula. */
function worldMat(o, size, vary = .22) {
  const m = new THREE.MeshStandardMaterial({ roughness: .9, ...o }), S = (1 / size).toFixed(5);
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <uv_vertex>', `#include <uv_vertex>
#ifdef USE_INSTANCING
 mat4 wm = modelMatrix * instanceMatrix;
#else
 mat4 wm = modelMatrix;
#endif
 vWp = (wm * vec4(position, 1.)).xyz; vec3 wn = abs(normalize(mat3(wm) * normal)); vec2 wu = (wn.y > .6 ? vWp.xz : wn.x > .6 ? vWp.zy : vWp.xy) * ${S};
#ifdef USE_MAP
 vMapUv = wu;
#endif
#ifdef USE_BUMPMAP
 vBumpMapUv = wu;
#endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vWp; float h3(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.5);} float n3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 e=vec2(0.,1.);return mix(mix(mix(h3(i),h3(i+e.yxx),f.x),mix(h3(i+e.xyx),h3(i+e.yyx),f.x),f.y),mix(mix(h3(i+e.xxy),h3(i+e.yxy),f.x),mix(h3(i+e.xyy),h3(i+e.yyy),f.x),f.y),f.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n diffuseColor.rgb *= 1. + ${vary.toFixed(3)} * (n3(vWp * .45) + .5 * n3(vWp * 1.7) - .75);`);
  }; m.customProgramCacheKey = () => 'w' + S + vary; return m;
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

  // piso de lajotas gastas
  const lum = (g, n, a, w, h, s = 2) => { for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${R() < .5 ? '60,40,15' : '255,250,235'},${R() * a})`; g.fillRect(R() * w, R() * h, 1 + R() * s, 1 + R() * s); } };
  const stone = relief(1024, 1024, (g, b, w, h) => { g.fillStyle = '#8f7f5f'; g.fillRect(0, 0, w, h); b.fillStyle = '#222'; b.fillRect(0, 0, w, h); let y = 0; const rows = [120, 88, 136, 100, 124, 92, 140, 112, 112]; for (const rh of rows) { let x = 0; while (x < w) { let l = 90 + R() * 120; if (w - x - l < 80) l = w - x; const v = R() * 34 - 17, t = R() * 10; g.fillStyle = `rgb(${214 + v},${197 + v - t * .4},${163 + v - t})`; const q = () => R() * 5; for (const c of [g, b]) { if (c === b) { const z = 150 + R() * 70 | 0; b.fillStyle = `rgb(${z},${z},${z})`; } c.beginPath(); c.roundRect(x + 4 + q() * .3, y + 4 + q() * .3, l - 8, rh - 8, 9); c.fill(); } g.strokeStyle = 'rgba(255,248,225,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 12, y + 6); g.lineTo(x + l - 12, y + 6); g.stroke(); if (R() < .25) { g.strokeStyle = 'rgba(80,60,35,.6)'; b.strokeStyle = '#333'; let X = x + R() * l, Y = y + 5; for (const c of [g, b]) { c.lineWidth = 2; c.beginPath(); c.moveTo(X, Y); } for (let i = 0; i < 6; i++) { X += R() * 26 - 13; Y += rh / 7; g.lineTo(X, Y); b.lineTo(X, Y); } g.stroke(); b.stroke(); } if (R() < .3) { g.fillStyle = 'rgba(96,120,56,.4)'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc(x + R() * l, y + rh - 3, 2 + R() * 4, 0, 7); g.fill(); } } x += l; } y += rh; } lum(g, 16000, .16, w, h); lum(b, 9000, .2, w, h, 3); });
  const base = new THREE.Mesh(new THREE.PlaneGeometry(W, D), worldMat({ ...stone, bumpScale: 2.5, roughness: .92 }, 6)); base.rotation.x = -Math.PI / 2; base.position.set(W / 2, 0, D / 2); base.receiveShadow = true; scene.add(base);
  // calçada de pedrinhas cortadas à mão formando ondas
  const pave = (c0, r0, c1, r1, a, c, k = [0, 0, 0]) => { const w = (c1 - c0 + 1) * CELL, d = (r1 - r0 + 1) * CELL; const t = relief(1024, 1024, (g, b, W, H) => { g.fillStyle = '#6f6654'; g.fillRect(0, 0, W, H); b.fillStyle = '#1a1a1a'; b.fillRect(0, 0, W, H); const n = 64, q = W / n; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = (x + .5) / n, v = (y + .5) / n, f = (v * 4 + .2 * Math.sin(u * 12.566) + 8) % 1, on = f < .5, edge = Math.abs(f - .25) > .21 && Math.abs(f - .25) < .29, m = on ? c : a, j = R() * 34 - 20 + (edge ? -10 : 0), p = [[1, 1], [q - 1, 1], [q - 1, q - 1], [1, q - 1]].map(z => [x * q + z[0] + R() * 3 - 1.5, y * q + z[1] + R() * 3 - 1.5]); g.fillStyle = `rgb(${m.map(z => Math.max(0, Math.min(255, z + j | 0)))})`; const z = 140 + R() * 100 | 0; b.fillStyle = `rgb(${z},${z},${z})`; for (const G of [g, b]) { G.beginPath(); p.forEach(P => G.lineTo(...P)); G.closePath(); G.fill(); } g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(p[0][0] + 1, p[0][1] + 1, q - 4, 2); } lum(g, 9000, .14, W, H); }, w / 5, d / 5);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ ...t, bumpScale: 2, roughness: .72 })); m.rotation.x = -Math.PI / 2; m.position.set(c0 * CELL + w / 2, .015, r0 * CELL + d / 2); m.receiveShadow = true; scene.add(m);
    const e = []; for (const s of [-1, 1]) { e.push({ x: c0 * CELL + w / 2, y: .02, z: r0 * CELL + d / 2 + s * d / 2, sx: w + .3, sy: .03, sz: .3 }, { x: c0 * CELL + w / 2 + s * w / 2, y: .02, z: r0 * CELL + d / 2, sx: .3, sy: .03, sz: d + .3 }); } instanced(new THREE.BoxGeometry(1, 1, 1), worldMat({ color: 0xb9ac8e, roughness: .9 }, 1), e, scene); };
  pave(16, 16, 23, 22, [232, 226, 210], [54, 68, 72]); pave(...SITES.A.r, [238, 220, 194], [206, 92, 48]); pave(...SITES.B.r, [234, 225, 204], [48, 120, 168]);
  // sujeira e sombra de contato no pé das paredes
  { const c = document.createElement('canvas'), k = 24; c.width = GW * k; c.height = GH * k; const g = c.getContext('2d'); g.shadowColor = 'rgba(40,24,6,.95)'; for (const [bl, al] of [[20, .5], [7, .55]]) { g.shadowBlur = bl; g.globalAlpha = al; g.fillStyle = '#28180a'; for (let r = 0; r < GH; r++) for (let q = 0; q < GW; q++) if (grid[idx(q, r)] > 0) g.fillRect(q * k, r * k, k, k); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, opacity: .8, polygonOffset: true, polygonOffsetFactor: -1 })); m.rotation.x = -Math.PI / 2; m.position.set(W / 2, .04, D / 2); scene.add(m); }

  // prédios
  const cracks = (g, b, n, w, h) => { for (let i = 0; i < n; i++) { let x = R() * w, y = R() * h, a = R() * 6.28; for (const c of [g, b]) { c.beginPath(); c.moveTo(x, y); } for (let k = 0; k < 16; k++) { a += R() - .5; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); b.lineTo(x, y); } g.strokeStyle = 'rgba(70,50,30,.6)'; g.lineWidth = 1.6; g.stroke(); b.strokeStyle = '#222'; b.lineWidth = 2.5; b.stroke(); } };
  const plaster = relief(1024, 1024, (g, b, w, h) => { g.fillStyle = '#fbf7ee'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) { const x = R() * w, y = R() * h, r = 20 + R() * 100; for (const X of [x, x - w]) for (const Y of [y, y - h]) { const k = g.createRadialGradient(X + r, Y + r, 0, X + r, Y + r, r); const c = R() < .55 ? '150,120,80' : '255,255,255'; k.addColorStop(0, `rgba(${c},${.05 + R() * .1})`); k.addColorStop(1, `rgba(${c},0)`); g.fillStyle = k; g.fillRect(X, Y, r * 2, r * 2); } }
    for (let i = 0; i < 1100; i++) { const x = R() * w, y = R() * h, l = 16 + R() * 60, z = R() < .5 ? 255 : 40; b.strokeStyle = `rgba(${z},${z},${z},.12)`; b.lineWidth = 3 + R() * 9; b.beginPath(); b.arc(x, y, l, R() * 6, R() * 6 + 1); b.stroke(); }
    for (let i = 0; i < 46; i++) { const x = R() * w, y = R() * h * .6, l = 80 + R() * 260, k = g.createLinearGradient(0, y, 0, y + l); k.addColorStop(0, 'rgba(110,85,50,.22)'); k.addColorStop(1, 'rgba(110,85,50,0)'); g.fillStyle = k; g.fillRect(x, y, 3 + R() * 12, l); }
    for (const [x, y, r] of [[220, 260, 92], [690, 640, 120], [860, 170, 66], [330, 820, 74]]) { const o = []; for (let i = 0; i < 22; i++) { const a = i / 22 * 6.283, q = r * (.62 + R() * .5); o.push([x + Math.cos(a) * q * 1.25, y + Math.sin(a) * q]); } for (const c of [g, b]) { c.save(); c.beginPath(); o.forEach(p => c.lineTo(...p)); c.closePath(); if (c === g) { g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 9; g.stroke(); } c.clip(); c.fillStyle = c === g ? '#b9a78c' : '#111'; c.fillRect(0, 0, w, h); for (let yy = 0, k = 0; yy < h; yy += 26, k++) for (let xx = -(k % 2) * 30; xx < w; xx += 60) { const v = R() * 40; c.fillStyle = c === g ? `rgb(${182 + v},${98 + v * .7},${66 + v * .5})` : `rgb(${70 + v},${70 + v},${70 + v})`; c.fillRect(xx + 2, yy + 2, 55, 21); } if (c === g) { g.shadowColor = 'rgba(40,20,0,.9)'; g.shadowBlur = 16; g.shadowOffsetY = 7; g.strokeStyle = 'rgba(70,40,15,.7)'; g.lineWidth = 4; g.beginPath(); o.forEach(p => g.lineTo(...p)); g.closePath(); g.stroke(); } c.restore(); } }
    cracks(g, b, 11, w, h); lum(g, 9000, .1, w, h); lum(b, 14000, .16, w, h, 3); });
  const tileArt = [['#1f5f9e', '#e9b53a'], ['#1f7f6c', '#e8743a'], ['#b8452a', '#2c6f8f'], ['#5a7a2e', '#d9a02c']].map(([a, c]) => relief(512, 512, (g, b, w) => { b.fillStyle = '#bbb'; b.fillRect(0, 0, w, w); for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.save(); g.translate(x * 256, y * 256); const v = R() * 12; g.fillStyle = `rgb(${250 - v},${246 - v},${232 - v})`; g.fillRect(0, 0, 256, 256); g.strokeStyle = g.fillStyle = a; g.lineWidth = 9; for (const [p, q] of [[0, 0], [256, 0], [0, 256], [256, 256]]) { g.beginPath(); g.arc(p, q, 92, 0, 7); g.stroke(); g.beginPath(); g.arc(p, q, 72, 0, 7); g.fill(); g.fillStyle = '#faf6e8'; g.beginPath(); g.arc(p, q, 44, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(p, q, 26, 0, 7); g.fill(); g.fillStyle = a; } g.translate(128, 128); for (let i = 0; i < 8; i++) { g.rotate(Math.PI / 4); g.fillStyle = i % 2 ? a : c; g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(24, -44, 0, i % 2 ? -92 : -66); g.quadraticCurveTo(-24, -44, 0, -12); g.fill(); } g.fillStyle = '#faf6e8'; g.beginPath(); g.arc(0, 0, 13, 0, 7); g.fill(); g.restore(); g.strokeStyle = '#8f8876'; g.lineWidth = 7; g.strokeRect(x * 256, y * 256, 256, 256); b.strokeStyle = '#000'; b.lineWidth = 9; b.strokeRect(x * 256, y * 256, 256, 256); } lum(g, 1500, .12, w, w); }));
  const roofT = relief(256, 256, (g, b, w) => { g.fillStyle = '#7a3218'; g.fillRect(0, 0, w, w); for (let y = 0; y < 4; y++) for (let x = 0; x < 8; x++) { const v = R() * 40; for (const c of [g, b]) { const k = c.createLinearGradient(x * 32, 0, x * 32 + 32, 0), m = c === g ? `rgb(${206 + v},${104 + v * .7},${62 + v * .5})` : '#fff', d = c === g ? '#8a3a1c' : '#111'; k.addColorStop(0, d); k.addColorStop(.5, m); k.addColorStop(1, d); c.fillStyle = k; c.beginPath(); c.roundRect(x * 32 + 1, y * 64, 30, 60, [0, 0, 14, 14]); c.fill(); } } });
  const tones = [0xfff6e6, 0xf7cf7a, 0x8fd0c8, 0xf2a488, 0xfff6e6, 0xa9cfe6, 0xf6e2c0];
  const walls = [], bands = [[], [], [], []], caps = [], trim = [], glowL = [], vines = [], blooms = [], posters = [], boxes = [], awns = [[], [], []], shutters = [], frames = [], doors = [], blocks = {};
  const box = new THREE.BoxGeometry(1, 1, 1);
  for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) {
    if (grid[idx(c, r)] !== WALL) continue;
    const key = Math.floor((c + 1) / 5) + '_' + Math.floor((r + 2) / 5), b = blocks[key] ||= { h: 4.6 + Math.floor(R() * 4) * .9, t: pick(tones), i: Math.floor(R() * 4) }; b.s = [0x2f6fa8, 0x2f9a86, 0xc9573a, 0x7d9a3e][b.i];
    const x = mid(c), z = mid(r); walls.push({ x, y: b.h / 2, z, sx: 2, sy: b.h, sz: 2, color: b.t }); caps.push({ x, y: b.h + .1, z, sx: 2.24, sy: .22, sz: 2.24, color: 0xc9683d });
    for (const [i, j, ry] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) {
      if (!inG(c + i, r + j) || grid[idx(c + i, r + j)] === WALL) continue;
      const at = (d, y) => ({ x: x + i * (1 + d), y, z: z + j * (1 + d), ry });
      bands[b.i].push({ ...at(.015, .5), sx: 2, sy: 1, sz: .05 }); trim.push({ ...at(.03, 1.04), sx: 2.02, sy: .1, sz: .1, color: 0xe9dfc8 }, { ...at(.03, .06), sx: 2.02, sy: .14, sz: .1, color: 0xa99c80 }, { ...at(.05, b.h - .14), sx: 2.04, sy: .16, sz: .16, color: 0xf6eedb }, { ...at(.03, b.h - .3), sx: 2.02, sy: .08, sz: .1, color: 0xe4d8bd });
      { const T = j ? [1, 0] : [0, 1]; for (const s of [-1, 1]) if (inG(c + T[0] * s, r + T[1] * s) && grid[idx(c + T[0] * s, r + T[1] * s)] !== WALL) for (let n = 0; n * .42 < b.h - 1.6; n++) { const l = n % 2 ? .34 : .52, a = at(.02, 1.32 + n * .42); trim.push({ ...a, x: a.x + T[0] * s * (1 - l / 2 + .02), z: a.z + T[1] * s * (1 - l / 2 + .02), sx: l, sy: .38, sz: .09, color: n % 3 ? 0xe6dac0 : 0xd6c7a6 }); } }
      const k = R();
      if (k < .5) { frames.push({ ...at(.02, 3.1), sx: 1.3, sy: 1.5, sz: .08, color: 0xfffaf0 }); shutters.push({ ...at(.05, 3.1), sx: 1.08, sy: 1.28, sz: .08, color: b.s }); trim.push({ ...at(.1, 2.3), sx: 1.5, sy: .1, sz: .26, color: 0xf6eedb }); if (R() < .4) pick(awns).push({ ...at(.42, 4.05), sx: 1.7, sy: .05, sz: .95, rx: .45 }); else if (R() < .55) { boxes.push({ ...at(.2, 2.45), sx: 1.2, sy: .22, sz: .26, color: 0xb5613a }); const a = at(.22, 2.62), T = j ? [1, 0] : [0, 1]; for (let n = 0; n < 16; n++) { const d = (R() - .5) * 1.1; (n % 3 ? blooms : vines).push({ x: a.x + T[0] * d + (R() - .5) * .1, y: a.y + R() * .16, z: a.z + T[1] * d + (R() - .5) * .1, ry: R() * 6, rx: R(), sx: .8, sy: .8, sz: .8, color: n % 3 ? pick([0xff4f7a, 0xffc23a, 0xffffff, 0xff7a3a]) : 0x4f9a3a }); } } }
      else if (k < .62 && grid[idx(c + i, r + j)] === 0) { frames.push({ ...at(.02, 1.2), sx: 1.4, sy: 2.4, sz: .08, color: 0xfffaf0 }); doors.push({ ...at(.05, 1.12), sx: 1.12, sy: 2.24, sz: .08, color: b.s }); }
      else if (k < .74) { const T = j ? [1, 0] : [0, 1], a = at(.06, 0), col = pick([[0xd6336c, 0xf06595], [0xff7a3a, 0xffa94d], [0xb04fd0, 0xda77f2]]); for (let n = 0; n < 72; n++) { const d = (R() + R() - 1) * 1.05, q = R() ** 1.6 * 2.3 * (1 - Math.abs(d) * .4), f = R() < .5; (f ? blooms : vines).push({ x: a.x + T[0] * d + i * R() * .16, y: b.h - .1 - q, z: a.z + T[1] * d + j * R() * .16, rx: R() * 3, ry: R() * 6, sx: 1 + R() * .6, sy: 1 + R() * .6, sz: 1, color: f ? pick(col) : pick([0x3f8f3a, 0x5aa83f, 0x2f7a3c]) }); } }
      else if (k < .84) { trim.push({ ...at(.16, 3.3), sx: .05, sy: .05, sz: .34, color: 0x26363c }, { ...at(.3, 3.2), sx: .26, sy: .05, sz: .26, color: 0x26363c }, { ...at(.3, 2.84), sx: .2, sy: .04, sz: .2, color: 0x26363c }); glowL.push({ ...at(.3, 3.02), sx: .16, sy: .32, sz: .16 }); }
      else if (k < .92) posters.push({ ...at(.012, 1.95), sx: .86, sy: 1.2, sz: .02 });
    }
  }
  const std = o => new THREE.MeshStandardMaterial({ roughness: .85, ...o });
  instanced(box, worldMat({ ...plaster, bumpScale: 2.2 }, 8.5, .3), walls, scene); instanced(box, worldMat({ ...roofT, bumpScale: 2, roughness: .8 }, 1), caps.map(q => ({ ...q, color: 0xffffff })), scene);
  bands.forEach((l, i) => instanced(box, worldMat({ ...tileArt[i], bumpScale: 1.2, roughness: .3 }, 1, .16), l, scene)); instanced(box, worldMat({ bumpMap: plaster.bumpMap, bumpScale: 1.5 }, 2, .24), trim, scene); instanced(box, std({}), frames, scene);
  const slat = relief(128, 256, (g, b, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); b.fillStyle = '#ddd'; b.fillRect(0, 0, w, h); for (const X of [0, 64]) for (let y = 14; y < h - 14; y += 12) { const k = g.createLinearGradient(0, y, 0, y + 12); k.addColorStop(0, '#fff'); k.addColorStop(.7, '#b8b8b8'); k.addColorStop(1, '#4a4a4a'); g.fillStyle = k; g.fillRect(X + 9, y, 46, 12); const q = b.createLinearGradient(0, y, 0, y + 12); q.addColorStop(0, '#fff'); q.addColorStop(1, '#000'); b.fillStyle = q; b.fillRect(X + 9, y, 46, 12); } g.fillStyle = '#333'; g.fillRect(63, 0, 2, h); for (let i = 0; i < 150; i++) { g.fillStyle = `rgba(${R() < .5 ? '255,250,235' : '60,40,20'},${R() * .35})`; g.fillRect(R() * w, R() * h, 1 + R() * 4, 4 + R() * 16); } });
  const doorT = relief(256, 512, (g, b, w, h) => { g.fillStyle = '#eee'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(50,30,10,${R() * .16})`; g.fillRect(R() * w, R() * h, 1.5, 20 + R() * 90); } b.fillStyle = '#ccc'; b.fillRect(0, 0, w, h); for (const x of [18, 138]) for (const [y, l] of [[24, 130], [178, 130], [332, 156]]) { g.fillStyle = 'rgba(0,0,0,.42)'; g.fillRect(x, y, 100, l); g.fillStyle = '#d8d8d8'; g.fillRect(x + 7, y + 7, 90, l - 10); g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(x + 18, y + 18, 66, 4); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 3; g.strokeRect(x + 18, y + 18, 66, l - 34); b.fillStyle = '#333'; b.fillRect(x, y, 100, l); b.fillStyle = '#eee'; b.fillRect(x + 14, y + 14, 74, l - 28); } g.fillStyle = '#222'; g.fillRect(126, 0, 4, h); g.fillStyle = '#f6d36a'; g.beginPath(); g.arc(144, 286, 9, 0, 7); g.arc(112, 286, 9, 0, 7); g.fill(); });
  instanced(box, std({ ...slat, bumpScale: 1.6, roughness: .6 }), shutters, scene); instanced(box, std({ ...doorT, bumpScale: 1.6, roughness: .55 }), doors, scene);
  awns.forEach((l, i) => instanced(box, std({ map: canvasTex(256, 64, (g, w, h) => { for (let x = 0; x < 8; x++) { g.fillStyle = x % 2 ? '#fff8ea' : ['#e8662a', '#1f9a94', '#d9a51e'][i]; g.fillRect(x * 32, 0, 32, h); } lum(g, 700, .12, w, h); }) }), l, scene));
  const leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute([0, -.085, 0, .06, 0, .02, 0, .085, 0, 0, -.085, 0, 0, .085, 0, -.06, 0, .02], 3)); leaf.computeVertexNormals(); instanced(leaf, std({ side: THREE.DoubleSide }), vines, scene); instanced(leaf, std({ side: THREE.DoubleSide, emissive: 0x401018, emissiveIntensity: .25 }), blooms, scene); instanced(box, std({ bumpMap: plaster.bumpMap }), boxes, scene);
  instanced(box, new THREE.MeshBasicMaterial({ color: 0xffdf9a }), glowL, scene, false);
  instanced(box, std({ map: canvasTex(256, 360, (g, w, h) => { g.fillStyle = '#f6ead0'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff7a1a'; g.beginPath(); g.arc(128, 128, 78, 0, 7); g.fill(); g.fillStyle = '#0f6f78'; for (let y = 0; y < 4; y++) { g.beginPath(); g.moveTo(0, h); for (let x = 0; x <= w; x += 4) g.lineTo(x, 156 + y * 28 + 9 * Math.sin(x / w * 18.85 + y * 1.6)); g.lineTo(w, h); g.globalAlpha = .45; g.fill(); } g.globalAlpha = 1; g.fillStyle = '#fff6df'; g.font = '800 40px sans-serif'; g.textAlign = 'center'; g.fillText('FESTA', 128, 292); g.fillText('DO MAR', 128, 334); lum(g, 1600, .16, w, h); g.strokeStyle = 'rgba(80,50,20,.35)'; g.strokeRect(0, 120, w, 0); g.strokeRect(128, 0, 0, h); }) }), posters, scene);

  // caixas de carga
  const wood = relief(512, 288, (g, b, w, h) => { g.fillStyle = '#3d2410'; g.fillRect(0, 0, w, h); b.fillStyle = '#000'; b.fillRect(0, 0, w, h); const plank = (x, y, l, t, rot = 0, up = 150) => { const v = R() * 34; for (const c of [g, b]) { c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = c === g ? `rgb(${182 + v},${128 + v},${76 + v * .8})` : `rgb(${up},${up},${up})`; c.fillRect(0, 0, l, t); } for (let i = 0; i < 26; i++) { const Y = R() * t; g.strokeStyle = `rgba(80,42,12,${R() * .5})`; g.lineWidth = .7 + R() * 1.5; g.beginPath(); for (let X = 0; X <= l; X += 12) g.lineTo(X, Math.max(1, Math.min(t - 1, Y + Math.sin(X * .02 + i) * 2.5))); g.stroke(); } g.fillStyle = 'rgba(255,230,180,.35)'; g.fillRect(0, 0, l, 2); g.fillStyle = 'rgba(30,12,0,.45)'; g.fillRect(0, t - 3, l, 3); for (const X of [9, l - 14]) { g.fillStyle = '#41454a'; g.beginPath(); g.arc(X, t / 2, 3.5, 0, 7); g.fill(); g.fillStyle = 'rgba(120,60,20,.4)'; g.fillRect(X - 1, t / 2 + 3, 3, 10); } g.restore(); b.restore(); }; for (let i = 0; i < 6; i++) plank(2, i * 48 + 1, w - 4, 45, 0, 120); g.save(); b.save(); for (const c of [g, b]) { c.beginPath(); c.rect(36, 34, w - 72, h - 68); c.clip(); } plank(40, h - 76, 520, 36, -.42, 190); g.restore(); b.restore(); plank(0, 0, w, 36, 0, 235); plank(0, h - 36, w, 36, 0, 235); plank(36, 0, h, 36, Math.PI / 2, 250); plank(w, 0, h, 36, Math.PI / 2, 250); g.fillStyle = 'rgba(35,55,62,.8)'; g.font = '800 40px sans-serif'; g.fillText('P. SALGADO', 68, 92); g.beginPath(); g.ellipse(390, 208, 40, 17, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(425, 208); g.lineTo(456, 188); g.lineTo(456, 228); g.fill(); lum(g, 2600, .16, w, h); });
  const metal = relief(512, 512, (g, b, w, h) => { for (let x = 0; x < w; x += 64) for (const c of [g, b]) { const k = c.createLinearGradient(x, 0, x + 64, 0), q = c === g ? ['#c4c4c4', '#fff', '#fff', '#8f8f8f', '#7c7c7c'] : ['#555', '#fff', '#fff', '#444', '#222']; [0, .16, .5, .66, 1].forEach((t, i) => k.addColorStop(t, q[i])); c.fillStyle = k; c.fillRect(x, 0, 64, h); } for (const y of [0, h - 34]) for (const c of [g, b]) { c.fillStyle = c === g ? '#d2d2d2' : '#fff'; c.fillRect(0, y, w, 34); } for (let i = 0; i < 60; i++) { const x = R() * w, y = R() < .6 ? h - 34 - R() * 60 : R() * h, r = 3 + R() * 15; const k = g.createRadialGradient(x, y, 0, x, y, r); k.addColorStop(0, 'rgba(110,50,18,.95)'); k.addColorStop(.6, 'rgba(150,76,30,.6)'); k.addColorStop(1, 'rgba(150,76,30,0)'); g.fillStyle = k; g.fillRect(x - r, y - r, r * 2, r * 2); const l = 20 + R() * 70, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, 'rgba(120,60,24,.5)'); q.addColorStop(1, 'rgba(120,60,24,0)'); g.fillStyle = q; g.fillRect(x - 2, y, 4 + R() * 4, l); } g.fillStyle = 'rgba(255,250,235,.9)'; g.font = '800 64px sans-serif'; g.fillText('MZ 0274', 120, 150); g.font = '700 28px sans-serif'; g.fillText('CARGA SECA', 122, 188); lum(g, 4500, .14, w, h); });
  const low = [], tall = [], pots = [];
  for (let r = 0; r < GH; r++) for (let c = 0; c < GW; c++) { const h = grid[idx(c, r)]; if (!h || h === WALL) continue;
    const q = { x: mid(c), y: h / 2, z: mid(r), sx: 1.98, sy: h, sz: 1.98 };
    if (PLANTERS.some(p => p[0] === c && p[1] === r)) pots.push({ ...q, color: 0xe9ddc6 }); else if (h > 2) tall.push({ ...q, color: pick([0x1f8a88, 0xe0682c, 0x2f6ea3]) }); else low.push(q); }
  instanced(box, std({ ...wood, bumpScale: 2.4 }), low, scene); instanced(box, std({ ...metal, bumpScale: 3, metalness: .2, roughness: .55 }), tall, scene); instanced(box, worldMat({ ...tileArt[1], bumpScale: 1.2, roughness: .4 }, 1), pots, scene);

  // palmeiras: nos canteiros e em volta da ilha
  const trunks = [], leaves = [];
  const palm = (x, y, z, h) => { trunks.push({ x, y: y + h / 2, z, sx: 1, sy: h, sz: 1, rz: (R() - .5) * .1 }); const n = 9; for (let i = 0; i < n; i++) leaves.push({ x, y: y + h, z, ry: i / n * 6.283 + R() * .3, rx: .1 + R() * .3, sx: 1, sy: 1, sz: 1 + R() * .3, color: pick([0x3f8f3a, 0x5aa83f, 0x2f7a3c]) }); };
  PLANTERS.forEach(([c, r]) => palm(mid(c), 1, mid(r), 4.2 + R() * 1.6));
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.283; palm(W / 2 + Math.cos(a) * (W / 2 + 5 + R() * 4), 0, D / 2 + Math.sin(a) * (D / 2 + 9 + R() * 4), 8 + R() * 5); }
  const lg = new THREE.BufferGeometry(), v = [], ix = []; for (let i = 0; i <= 5; i++) { const t = i / 5, w = .34 * Math.sin(Math.PI * (t * .85 + .12)), y = .55 * Math.sin(t * 2.4) - t * t * .9; v.push(-w, y - w * .5, t * 2.6, 0, y, t * 2.6, w, y - w * .5, t * 2.6); if (i) { const b = i * 3; ix.push(b - 3, b - 2, b, b, b - 2, b + 1, b - 2, b - 1, b + 1, b + 1, b - 1, b + 2); } }
  lg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); lg.setIndex(ix); lg.computeVertexNormals();
  instanced(new THREE.CylinderGeometry(.12, .2, 1, 7), std(relief(64, 256, (g, b, w, h) => { for (let y = 0; y < h; y += 16) for (const c of [g, b]) { const k = c.createLinearGradient(0, y, 0, y + 16); k.addColorStop(0, c === g ? '#b98f62' : '#fff'); k.addColorStop(1, c === g ? '#654526' : '#111'); c.fillStyle = k; c.fillRect(0, y, w, 16); } lum(g, 500, .3, w, h); }, 1, 1.5)), trunks, scene); instanced(lg, std({ side: THREE.DoubleSide }), leaves, scene);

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
  sign('A', '#d95f2b', 13, 4.1, 12.32, 0); sign('B', '#2f7fb0', 67 - 12, 4.1, 12.32, 0); sign('A', '#d95f2b', 6.12, 3.9, 47, Math.PI / 2, 1.3); sign('B', '#2f7fb0', 73.88, 3.9, 47, -Math.PI / 2, 1.3);

  // barreiras da fase de compra
  const gates = new THREE.Group(), gm = side => new THREE.MeshBasicMaterial({ color: side ? 0xff7a1a : 0x19c9bd, transparent: true, opacity: .32, side: THREE.DoubleSide, depthWrite: false });
  [[ATK_LINE, 1], [DEF_LINE, 0]].forEach(([r, s]) => { const m = gm(s); for (let c = 0; c < GW; c++) if (grid[idx(c, r)] < WALL && grid[idx(c, r - 1)] < WALL) { const p = new THREE.Mesh(new THREE.PlaneGeometry(2, 3.4), m); p.position.set(mid(c), 1.7, r * CELL); gates.add(p); } });
  scene.add(gates);
  return { gates };
}
