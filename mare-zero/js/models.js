// Modelos em primitivas: armas e agentes.
const matC = {}; const M = (c, o = {}) => matC[c + JSON.stringify(o)] ||= new THREE.MeshStandardMaterial({ color: c, roughness: .6, ...o });
const UBOX = new THREE.BoxGeometry(1, 1, 1);
function part(g, geo, mat, x, y, z, sx = 1, sy = 1, sz = 1, rx = 0, ry = 0, rz = 0) { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.set(rx, ry, rz); g.add(m); return m; }
const TUBE = new THREE.CylinderGeometry(1, 1, 1, 12); TUBE.rotateX(Math.PI / 2);
/** Arma apontando para -Z, com o punho na origem. */
function makeGun(id) {
  const g = new THREE.Group(), dk = M(0x1d3a3d, { metalness: .4, roughness: .4 }), md = M(0x4d7276, { metalness: .4, roughness: .4 }), cr = M(0xf0e6cf), or = M(0xff7a1a), wd = M(0xa8683a), gd = M(0xf2c215, { metalness: .5, roughness: .3 });
  const b = (m, x, y, z, sx, sy, sz, rx) => part(g, UBOX, m, x, y, z, sx, sy, sz, rx), t = (m, x, y, z, r, l) => part(g, TUBE, m, x, y, z, r, r, l);
  const grip = m => b(m, 0, -.07, .02, .036, .13, .055, .25); let end = -.3;
  if (id === 'faca') { b(wd, 0, 0, .02, .03, .045, .13); b(gd, 0, 0, -.05, .036, .06, .015); const s = new THREE.Shape(); s.moveTo(0, -.03); s.lineTo(.3, -.03); s.quadraticCurveTo(.4, -.01, .43, .04); s.lineTo(0, .03); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: .006, bevelEnabled: false }), M(0xdfeaea, { metalness: .8, roughness: .2 })); m.rotation.y = Math.PI / 2; m.position.set(-.003, 0, -.055); g.add(m); end = -.4; }
  else if (id === 'pingo') { grip(cr); b(dk, 0, .015, -.08, .034, .045, .22); b(or, 0, -.012, -.08, .03, .014, .18); t(md, 0, .02, -.2, .011, .05); end = -.23; }
  else if (id === 'trovoada') { grip(wd); b(md, 0, .02, -.03, .04, .06, .12); t(gd, 0, .018, -.09, .036, .075); t(md, 0, .035, -.22, .016, .24); b(dk, 0, .06, -.32, .008, .018, .02); end = -.35; }
  else if (id === 'arpeu') { grip(wd); b(wd, 0, -.025, .19, .042, .09, .26, -.12); b(md, 0, .015, -.08, .048, .075, .24); t(dk, -.013, .03, -.42, .014, .5); t(dk, .013, .03, -.42, .014, .5); b(wd, 0, -.012, -.36, .052, .04, .2); end = -.68; }
  else if (id === 'siri') { grip(dk); b(or, 0, .02, -.1, .05, .08, .3); b(dk, 0, -.11, -.14, .032, .18, .05, -.15); t(dk, 0, .022, -.3, .016, .14); b(dk, 0, .075, -.08, .02, .03, .06); b(dk, 0, .01, .13, .03, .05, .14); end = -.38; }
  else if (id === 'ventosul') { grip(wd); b(wd, 0, -.02, .19, .042, .095, .26, -.1); b(dk, 0, .02, -.1, .045, .065, .3); b(wd, 0, .005, -.36, .046, .045, .26); t(md, 0, .025, -.62, .013, .34); b(dk, 0, -.06, -.13, .034, .08, .08); t(dk, 0, .085, -.08, .023, .19); t(M(0x73e0ff, { emissive: 0x2288aa }), 0, .085, -.178, .019, .005); end = -.8; }
  else if (id === 'rajada') { grip(dk); b(dk, 0, 0, .18, .04, .08, .2, -.05); b(cr, 0, .02, -.1, .05, .085, .34); b(dk, 0, -.1, -.13, .034, .17, .07, .22); b(M(0x1f9a94), 0, .016, -.36, .046, .06, .2); t(dk, 0, .022, -.53, .014, .18); b(dk, 0, .08, -.05, .034, .012, .18); part(g, new THREE.TorusGeometry(.024, .005, 6, 14), dk, 0, .112, -.09); end = -.63; }
  else if (id === 'albatroz') { grip(dk); b(cr, 0, -.015, .2, .044, .11, .3, -.06); b(M(0x2f7fb0), 0, .012, -.12, .05, .08, .4); t(dk, 0, .025, -.68, .016, .74); t(md, 0, .025, -1.05, .026, .1); t(dk, 0, .1, -.08, .03, .3); t(dk, 0, .1, -.25, .04, .08); b(dk, 0, -.06, -.14, .034, .08, .1); b(gd, .045, .02, .02, .05, .015, .015); end = -1.1; }
  g.userData.end = end; return g;
}

const GEO = { torso: new THREE.CylinderGeometry(.235, .17, .56, 10), hip: new THREE.CylinderGeometry(.175, .165, .2, 10), leg: new THREE.CylinderGeometry(.09, .07, .42, 8), arm: new THREE.CylinderGeometry(.062, .05, .3, 8), head: new THREE.SphereGeometry(.15, 18, 14), ball: new THREE.SphereGeometry(1, 14, 10), cone: new THREE.ConeGeometry(1, 1, 12), tor: new THREE.TorusGeometry(1, .28, 8, 18), half: new THREE.SphereGeometry(1, 16, 10, 0, 6.3, 0, 1.75) };
/** Agente em pé, de frente para -Z. side: 0 aliado, 1 inimigo. */
function makeAgent(id, side) {
  const A = AGENTS[id], g = new THREE.Group(), up = new THREE.Group(), tint = side ? 0xff2f63 : 0x1fd6c6, main = M(A.color), dark = M(0x26363c), skin = M(A.skin), hair = M(A.hair), team = M(tint, { emissive: tint, emissiveIntensity: .7 }), eye = M(0x15100e), wh = M(0xffffff);
  g.add(up); const legs = [];
  for (const s of [-1, 1]) { const h = new THREE.Group(); h.position.set(s * .1, .86, 0); part(h, GEO.leg, id === 'farol' ? M(0xe8dcc0) : dark, 0, -.2, 0); const k = new THREE.Group(); k.position.y = -.41; h.add(k); part(k, GEO.leg, id === 'jaca' ? skin : dark, 0, -.18, 0, .85, .95, .85); part(k, UBOX, M(id === 'coral' ? 0xf2c215 : 0xf3efe4), 0, -.4, -.04, .13, .09, .25); h.userData.k = k; g.add(h); legs.push(h); }
  up.position.y = .86; part(up, GEO.hip, dark, 0, .03, 0); part(up, GEO.torso, main, 0, .35, 0, 1, 1, .72); part(up, UBOX, M(0x3a4a50), 0, .36, -.02, .34, .32, .36); part(up, UBOX, team, 0, .47, -.205, .18, .035, .01); part(up, UBOX, team, 0, .4, .165, .2, .2, .01); part(up, UBOX, M(0xf2c215), 0, .1, -.13, .09, .06, .07);
  part(up, GEO.arm, skin, 0, .67, 0, .9, .3, .9);
  const head = new THREE.Group(); head.position.y = .82; up.add(head); part(head, GEO.head, skin, 0, 0, 0, .9, 1.08, .95); for (const s of [-1, 1]) { part(head, GEO.ball, wh, s * .052, .02, -.127, .027, .02, .012); part(head, GEO.ball, eye, s * .05, .02, -.138, .013, .015, .006); part(head, UBOX, hair, s * .053, .055, -.135, .055, .012, .015, 0, 0, s * -.15); part(head, GEO.ball, skin, s * .135, 0, 0, .025, .04, .03); } part(head, GEO.ball, skin, 0, -.018, -.146, .018, .025, .022); part(head, UBOX, M(0x6e2b2b), 0, -.072, -.133, .05, .009, .01);
  if (A.kit === 'bandana') { part(head, GEO.half, hair, 0, .03, .015, .15, .15, .155, .25); part(head, GEO.tor, main, 0, .065, 0, .128, .135, .07, 1.5); for (let i = 0; i < 5; i++) part(head, GEO.ball, hair, Math.sin(i) * .03, .02 - i * .075, .15 + i * .012, .055, .06, .055); part(head, UBOX, wh, 0, -.02, -.143, .1, .008, .004); }
  if (A.kit === 'hood') { part(head, GEO.half, main, 0, .02, .03, .185, .2, .185, .42); part(head, GEO.tor, main, 0, -.13, .01, .13, .13, .16, 1.57); part(head, GEO.ball, hair, .05, .1, -.105, .085, .045, .05, 0, 0, -.4); part(head, GEO.ball, hair, -.07, .09, -.105, .05, .045, .045); part(up, GEO.cone, main, 0, .0, .02, .26, .5, .2); }
  if (A.kit === 'cap') { part(head, GEO.tor, M(0x1d3a5c), 0, .075, 0, .125, .13, .12, 1.57); part(head, TUBE, wh, 0, .13, 0, .165, .165, .06, 1.57); part(head, UBOX, M(0x111820), 0, .065, -.17, .2, .015, .09, .2); part(head, GEO.ball, main, 0, .095, -.155, .025, .025, .015); part(head, GEO.ball, wh, 0, -.1, -.09, .11, .085, .075); part(head, GEO.ball, wh, 0, -.05, -.14, .06, .016, .015); }
  if (A.kit === 'bun') { part(head, GEO.half, hair, 0, .02, .02, .152, .16, .16, .35); part(head, GEO.ball, hair, 0, .19, .06, .075, .07, .075); for (const s of [-1, 1]) { part(head, GEO.tor, eye, s * .055, .1, -.12, .035, .035, .03); part(head, GEO.ball, M(0x7fe9ff, { emissive: 0x2288aa }), s * .055, .1, -.122, .03, .03, .012); } part(up, UBOX, wh, 0, .38, .22, .24, .3, .1); part(up, UBOX, M(0xe0342f), 0, .38, .275, .05, .16, .01); part(up, UBOX, M(0xe0342f), 0, .38, .275, .16, .05, .01); }
  // braços segurando a arma
  const arms = new THREE.Group(); arms.position.set(0, .5, 0); up.add(arms);
  const seg = (a, b, m, r) => { const v = b.clone().sub(a), q = part(arms, GEO.arm, m, 0, 0, 0, r, v.length() / .3, r); q.position.copy(a).addScaledVector(v, .5); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), v.normalize()); }, V = (x, y, z) => new THREE.Vector3(x, y, z);
  seg(V(.25, .05, 0), V(.29, -.17, -.1), main, 1.1); seg(V(.29, -.17, -.1), V(.12, -.06, -.33), skin, .95); seg(V(-.25, .05, 0), V(-.24, -.17, -.2), main, 1.1); seg(V(-.24, -.17, -.2), V(.06, -.05, -.52), skin, .95);
  const hold = new THREE.Group(); hold.position.set(.11, .03, -.34); arms.add(hold);
  g.traverse(o => { if (o.isMesh) o.castShadow = false; });
  g.userData = { up, head, arms, legs, hold, gun: null }; return g;
}
function poseAgent(m, e, dt) {
  const u = m.userData; u.ph = (u.ph || 0) + e.speed * dt * 2.3; const a = Math.min(1, e.speed / 4), c = e.crouchK;
  u.legs.forEach((l, i) => { const s = Math.sin(u.ph + i * Math.PI); l.rotation.x = s * .75 * a - c * 1.1; l.userData.k.rotation.x = Math.max(0, -Math.cos(u.ph + i * Math.PI)) * a + c * 1.7; l.position.y = .86 - c * .42; });
  u.up.position.y = .86 - c * .46 + Math.abs(Math.sin(u.ph)) * .03 * a; u.up.rotation.x = -.08 * a; u.arms.rotation.x = e.pitch; u.head.rotation.x = e.pitch * .6;
  if (u.gun !== e.cur) { u.hold.clear(); u.hold.add(makeGun(e.cur)); u.gun = e.cur; }
}
