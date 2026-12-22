{
const $ = id => document.getElementById(id), T = THREE, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Tasot. v = valumisnopeus, w = ruudun leveys, gap = pystyväli, stop = pysähdyksen todennäköisyys,
   crack/spring = erikoisruutujen osuus, sway = sivuttaisliike. lo/hi/win = kuvan varjot, valot ja ikkunat. */
const LEVELS = [
  { name: 'Morning rain',   v: 1.25, w: 1.2,  gap: 4.0, stop: .6,  crack: 0,   spring: .05, sway: 0,   lo: '#59606e', hi: '#eef0f6', win: '#fff1d8', night: 0 },
  { name: 'Cloud ferry',v: 1.45, w: 1.17, gap: 4.1, stop: .55, crack: 0,   spring: .12, sway: 0,   lo: '#4d6677', hi: '#dff0f5', win: '#ffe6b8', night: .15 },
  { name: 'Brittle glass',v: 1.6,  w: 1.14, gap: 4.2, stop: .5,  crack: .25, spring: .1,  sway: 0,   lo: '#5d5570', hi: '#f7dfe6', win: '#ffd9a0', night: .3 },
  { name: 'Crosswind',  v: 1.7,  w: 1.12, gap: 4.2, stop: .45, crack: .15, spring: .12, sway: .9,  lo: '#3d5470', hi: '#c9d6f2', win: '#ffd08a', night: .6 },
  { name: 'Neon night',     v: 1.9,  w: 1.1,  gap: 4.3, stop: .42, crack: .28, spring: .14, sway: .5,  lo: '#43366e', hi: '#d2b6ea', win: '#ff9ccb', night: .9 },
  { name: 'Thunderstorm',    v: 2.1,  w: 1.08,  gap: 4.3, stop: .4,  crack: .32, spring: .15, sway: .8,  lo: '#28405a', hi: '#a9c4dc', win: '#ffe2a0', night: 1, storm: 1 }
];
const levelAt = i => i < LEVELS.length ? LEVELS[i] : { ...LEVELS[i % LEVELS.length], v: 2.1 + (i - 5) * .12, w: 1.08, crack: .34, sway: .8 };

/* Näyttämö */
let renderer;
try { renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('txt').textContent = 'This game needs WebGL. Try another browser or turn on hardware acceleration.'; $('go').hidden = true; throw e; }
const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 1, 200), bg = City.backdrop(renderer), U = bg.u;
scene.add(bg.mesh);
const hemi = new T.HemisphereLight('#ffffff', '#6a7590', .75), sun = new T.DirectionalLight('#ffffff', .6);
sun.position.set(-5, 9, 10); scene.add(hemi, sun);
const world = new T.Group(); scene.add(world);
const SIZE = .82, hero = Hero.create(); world.add(hero.root);

/* Ruutujen pinnat piirretään kerran */
function canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 4; return t; }
const face = (a, b, extra) => canvasTex(128, 128, (g, w, h) => {
  const q = g.createLinearGradient(0, 0, w * .5, h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 26; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.12)'; const z = [8, 16, 24][Math.random() * 3 | 0]; g.fillRect((Math.random() * 16 | 0) * 8, (Math.random() * 16 | 0) * 8, z, z); }
  if (extra) extra(g, w, h);
  g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.moveTo(14, 70); g.lineTo(70, 14); g.lineTo(96, 14); g.lineTo(14, 96); g.fill();
});
const cracks = (g, w) => { g.strokeStyle = '#e0246e'; g.lineWidth = 4; for (let i = 0; i < 8; i++) { let x = w / 2, y = 56, a = i / 8 * 6.28 + .3; g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) { a += rnd(-.5, .5); x += Math.cos(a) * 20; y += Math.sin(a) * 20; g.lineTo(x, y); } g.stroke(); } };
const lam = (map, o) => new T.MeshLambertMaterial({ map, ...o });
const FACES = { white: [face('#ffffff', '#c3cad8'), '#ffffff'], grey: [face('#a4afc0', '#66728a'), '#e4ebf6'], black: [face('#2c3444', '#10141d'), '#cbd6ea'],
  crack: [face('#fff2f6', '#e8b9ca', cracks), '#ffb0cb'], spring: [face('#2fd0c4', '#0e7f8c', g => { g.fillStyle = '#eafffb'; for (const y of [34, 66]) { g.beginPath(); g.moveTo(64, y - 8); g.lineTo(98, y + 22); g.lineTo(98, y + 36); g.lineTo(64, y + 8); g.lineTo(30, y + 36); g.lineTo(30, y + 22); g.fill(); } }), '#a6fff2'] };
const MATS = {};
for (const k in FACES) { const [m, top] = FACES[k], s = lam(m), t = new T.MeshLambertMaterial({ color: top, emissive: top, emissiveIntensity: .25 }); MATS[k] = [s, s, t, s, s, s]; }
const boxG = new T.BoxGeometry(1, 1, 1);
const trailMat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(64, 128, (g, w, h) => {
  for (let x = 0; x < w; x += 4) { const q = g.createLinearGradient(0, h, 0, rnd(0, h * .7)); q.addColorStop(0, `rgba(240,244,255,${rnd(.05, .6)})`); q.addColorStop(1, 'rgba(240,244,255,0)'); g.fillStyle = q; g.fillRect(x, 0, 4, h); }
}) });
const trailG = new T.PlaneGeometry(1, 1).translate(0, .5, 0);
const shadow = new T.Mesh(new T.CircleGeometry(.5, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#0a0d16', transparent: true, opacity: .4, depthWrite: false }));
world.add(shadow);

/* Kristallipallot: neljä joka tasolla, halkaisija noin puolet ruudusta. Ovi aukeaa, kun kaikki on kerätty. */
const NO = 4, orbs = [], ballG = new T.SphereGeometry(.3, 26, 20), baseG = new T.CylinderGeometry(.13, .21, .13, 20);
const ballM = new T.MeshPhongMaterial({ shininess: 140, specular: '#ffffff', emissive: '#5a1fa8', emissiveIntensity: .55, map: canvasTex(128, 64, (g, w, h) => { g.fillStyle = '#a45cf0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = rnd(0, w), y = rnd(8, h - 8), r = rnd(5, 17), q = g.createRadialGradient(x, y, 0, x, y, r), c = ['255,190,250', '120,70,220', '235,215,255'][i % 3]; q.addColorStop(0, `rgba(${c},.8)`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); } }) });
const baseM = new T.MeshLambertMaterial({ color: '#f7b52c' }), shineM = new T.MeshBasicMaterial({ color: '#ffffff' });
const auraM = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 8, 32, 32, 32); q.addColorStop(0, 'rgba(225,180,255,.8)'); q.addColorStop(1, 'rgba(225,180,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }) });
for (let i = 0; i < NO; i++) {
  const m = new T.Group(), ball = new T.Mesh(ballG, ballM), base = new T.Mesh(baseG, baseM), shine = new T.Mesh(ballG, shineM), aura = new T.Mesh(new T.PlaneGeometry(1.5, 1.5), auraM);
  base.position.y = -.33; shine.scale.set(.2, .26, .1); shine.position.set(-.11, .13, .24); aura.position.z = -.3; m.add(aura, ball, base, shine); world.add(m); orbs.push({ m, ball, x: 0, y: 0, got: false });
}
const found = () => orbs.filter(o => o.got).length;
function placeOrbs(keep) { // yksi pallo kuhunkin neljännekseen, korkeus vaihtelee
  const a = left.x1 + .7, w = (right.x0 - .7 - a) / NO, up = Math.random() < .5;
  orbs.forEach((o, i) => { o.x = a + w * (i + rnd(.3, .7)); o.y = left.y + ((i % 2 === 0) === up ? rnd(2, 3.6) : rnd(-2.2, .4)); if (!keep) o.got = false; });
}

/* Tila */
const G = { W: 30, H: 17, state: 'menu', lvl: 0, lives: 3, score: 0, time: 0, t: 0, prog: 0, tiles: [], lanes: [] };
const P = { x: 0, y: 0, vx: 0, vy: 0, on: null, face: 1, coy: 0, buf: 0, air: 1, z: .2 };
const In = { l: 0, r: 0, j: 0 };
let left, right, portal, deco = [], best = 0;
try { best = +localStorage.getItem('wizard-adventures.best') || 0; } catch (e) {}

/* Pikselihiukkaset (roiskeet) ja ikkunassa valuvat pikselipisarat */
const NP = 260, puffs = Array.from({ length: NP }, () => ({ l: 0 })), dummy = new T.Object3D(), tint = new T.Color(); let pi = 0;
const puffM = new T.InstancedMesh(boxG, new T.MeshBasicMaterial(), NP), ND = 120, drips = [];
const dripM = new T.InstancedMesh(boxG, new T.MeshBasicMaterial(), ND), dripT = new T.InstancedMesh(trailG, trailMat, ND);
for (const m of [puffM, dripM, dripT]) { m.frustumCulled = false; world.add(m); }
function burst(x, y, n, cols, pow = 5) { for (let i = 0; i < n; i++) { const p = puffs[pi = (pi + 1) % NP], a = rnd(0, 6.28), s = rnd(.2, 1) * pow; Object.assign(p, { x, y, z: rnd(.2, 1), vx: Math.cos(a) * s, vy: Math.sin(a) * s + pow * .35, l: rnd(.4, .95), s: rnd(.07, .2) }); puffM.setColorAt(pi, tint.set(cols[Math.random() * cols.length | 0])); } puffM.instanceColor.needsUpdate = true; }
const RAINBOW = ['#35c8ff', '#4b7bff', '#c04bff', '#ff4fae', '#4ff0b8', '#ffffff'], WET = ['#ffffff', '#d5e4f5', '#9fb6cf'];

/* Pisaran rytmi: valuu, hidastaa, jää kiinni lasiin ja lähtee taas liikkeelle. */
function rhythm(o, base, stop, dt) {
  o.wait -= dt;
  if (o.wait <= 0) { const halt = !o.halt && Math.random() < stop; o.halt = halt; o.goal = halt ? 0 : base * rnd(.7, 1.35); o.wait = halt ? rnd(.7, 2.2) : rnd(1.1, 3.2); }
  o.v += (o.goal - o.v) * (1 - Math.exp(-(o.halt ? 5 : 2.2) * dt));
}

const cfg = () => levelAt(G.lvl);
function dress(t) { // arvo ruudulle tyyppi ja lisukkeet
  const c = cfg(), r = Math.random();
  t.kind = r < c.crack ? 'crack' : r < c.crack + c.spring ? 'spring' : ['white', 'grey', 'black', 'white'][Math.random() * 4 | 0];
  t.w = c.w * rnd(.88, 1.12); t.h = t.w; t.dx = rnd(-.35, .35); t.used = false; t.broke = 0; t.dip = 0; t.ph = rnd(0, 6.28);
  t.mesh.material = MATS[t.kind]; t.mesh.scale.set(t.w, t.h, t.w * .8); t.mesh.visible = t.trail.visible = true;
  t.trail.scale.set(t.w * .92, rnd(1.4, 3.4), 1);
}
function build(keep) {
  for (const t of G.tiles) world.remove(t.mesh, t.trail);
  for (const d of deco) world.remove(d);
  deco = []; G.tiles = []; G.lanes = [];
  const { W, H } = G, c = cfg(), lw = W > 22 ? 3.4 : 2.5, ry = H * (W / H < .8 ? .07 : -.1);
  left = { x0: -W / 2 - 2, x1: -W / 2 + lw, y: ry }; right = { x0: W / 2 - lw, x1: W / 2 + 2, y: ry + (G.lvl % 3) * H * .07 };
  roof(left); roof(right);
  portal = door(); portal.position.set(W / 2 - lw / 2 + .15, right.y, -.6); world.add(portal); deco.push(portal);
  const gapW = right.x0 - left.x1, n = Math.max(3, Math.round(gapW / 2.55)), st = gapW / n;
  for (let i = 0; i < n; i++) {
    const L = { x: left.x1 + st * (i + .5), base: c.v * rnd(.82, 1.18), list: [] }; G.lanes.push(L);
    const k = Math.ceil((H + 5) / c.gap) + 1, off = rnd(0, c.gap);
    for (let j = 0; j < k; j++) {
      const t = { mesh: new T.Mesh(boxG, MATS.white), trail: new T.Mesh(trailG, trailMat), L, y: -H / 2 - 1 + off + j * c.gap, v: L.base, goal: L.base, wait: rnd(0, 3), halt: false };
      world.add(t.mesh, t.trail); dress(t); L.list.push(t); G.tiles.push(t);
    }
  }
  placeOrbs(keep);
  drips.length = 0;
  for (let i = 0; i < ND; i++) { drips.push({ x: rnd(-W / 2 - 2, W / 2 + 2), y: rnd(-H * .65, H * .65), z: rnd(-5, -1.6), s: [.1, .14, .2, .28][Math.random() * 4 | 0], len: rnd(.6, 3), v: 0, goal: 0, wait: rnd(0, 3), base: rnd(.35, 1.1) }); dripM.setColorAt(i, tint.set(['#ffffff', '#ffffff', '#0d1118', '#aebccd', '#0d1118', RAINBOW[i % 5]][Math.random() * 6 | 0])); }
  dripM.instanceColor.needsUpdate = true;
}
const wall = canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = '#2a3140'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) for (let x = -(y / 16 % 2) * 16; x < w; x += 32) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${rnd(.02, .09)})`; g.fillRect(x + 1, y + 1, 30, 14); }
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { const x = 30 + c * 112, y = 46 + r * 122, lit = (r + c) % 3 !== 1; g.fillStyle = '#10141d'; g.fillRect(x - 6, y - 6, 88, 80); const q = g.createLinearGradient(0, y, 0, y + 68); q.addColorStop(0, lit ? '#ffe9b0' : '#4a5b74'); q.addColorStop(1, lit ? '#f0a24e' : '#263247'); g.fillStyle = q; g.fillRect(x, y, 76, 68); g.fillStyle = '#10141d'; g.fillRect(x + 35, y, 6, 68); g.fillRect(x, y + 30, 76, 5); g.fillStyle = '#4b566a'; g.fillRect(x - 10, y + 74, 96, 9); }
});
const wallM = new T.MeshLambertMaterial({ map: wall }), capM = new T.MeshLambertMaterial({ color: '#8592a8' }), capD = new T.MeshLambertMaterial({ color: '#4a5569' });
function roof(r) {
  const w = r.x1 - r.x0, cx = (r.x0 + r.x1) / 2, h = 16, add = (m, sx, sy, sz, x, y, z) => { const b = new T.Mesh(boxG, m); b.scale.set(sx, sy, sz); b.position.set(x, y, z); world.add(b); deco.push(b); };
  add(wallM, w - .3, h, 2.6, cx + (r === left ? -.15 : .15), r.y - h / 2 - .3, -.3); add(capM, w, .34, 3.2, cx, r.y - .17, -.2); add(capD, w - .14, .2, 2.95, cx, r.y - .44, -.25);
}
// Maali: velhon kotiovi, josta loistaa lämmin valo
const arch = (w, h) => { const s = new T.Shape(), r = w / 2; s.moveTo(-r, 0); s.lineTo(-r, h - r); s.absarc(0, h - r, r, Math.PI, 0, true); s.lineTo(r, 0); return s; };
const solid = (s, d) => new T.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 20 });
const frameS = arch(1.9, 2.75); frameS.holes.push(arch(1.44, 2.5));
const doorG = { frame: solid(frameS, .5), light: new T.ShapeGeometry(arch(1.46, 2.52), 20), leaf: solid(arch(1.42, 2.48), .09).translate(.71, 0, 0), beam: new T.ShapeGeometry(arch(3.4, 3.7), 24) };
const doorM = { stone: new T.MeshLambertMaterial({ color: '#a3aec2' }), wood: new T.MeshLambertMaterial({ color: '#a34a2c' }), iron: new T.MeshLambertMaterial({ color: '#2a2f3c' }), gold: new T.MeshBasicMaterial({ color: '#ffd75a' }),
  light: new T.MeshBasicMaterial({ map: canvasTex(8, 128, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#ffb648'); q.addColorStop(1, '#fff6d2'); g.fillStyle = q; g.fillRect(0, 0, w, h); }) }),
  beam: new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(128, 128, (g, w, h) => { const q = g.createRadialGradient(64, 74, 8, 64, 74, 62); q.addColorStop(0, 'rgba(255,205,110,.75)'); q.addColorStop(1, 'rgba(255,205,110,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); }) }) };
for (const [k, w, h] of [['light', 1.46, 2.52], ['beam', 3.4, 3.7]]) { const p = doorG[k].attributes.position, u = doorG[k].attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / w + .5, p.getY(i) / h); }
function door() {
  const g = new T.Group(), add = (geo, m, x, y, z, to = g) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); to.add(o); return o; };
  add(doorG.beam, doorM.beam, 0, -.3, -.3); add(doorG.frame, doorM.stone, 0, 0, -.25); add(doorG.light, doorM.light, 0, 0, -.2);
  const leaf = g.leaf = new T.Group(); leaf.position.set(-.71, 0, .12); g.add(leaf); add(doorG.leaf, doorM.wood, 0, 0, 0, leaf);
  for (const y of [.5, 1.6]) add(boxG, doorM.iron, .6, y, .09, leaf).scale.set(1.15, .12, .05);
  add(new T.SphereGeometry(.08, 14, 10), doorM.gold, 1.2, 1.08, .14, leaf);
  return g;
}

/* Koko: maailma on aina ruudun levyinen, joten matka on vasemmasta reunasta oikeaan. */
function resize() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return;
  const a = w / h, W = clamp(17 * a, 15, 36), H = W / a, big = Math.abs(W - G.W) > .5 || Math.abs(H - G.H) > .5;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w > 1500 ? 1.5 : 2)); renderer.setSize(w, h, false);
  U.res.value.set(w, h); G.W = W; G.H = H; cam.aspect = a; cam.position.z = H / 2 / Math.tan(15 * Math.PI / 180); cam.updateProjectionMatrix();
  if (big || !left) { build(!!left); if (G.state !== 'menu' || !P.on) spawn(); }
}
function spawn() { Object.assign(P, { x: (Math.max(left.x0, -G.W / 2) + left.x1) / 2, y: left.y, vx: 0, vy: 0, on: left, face: 1, air: 1, buf: 0 }); hero.root.scale.setScalar(SIZE); hero.root.visible = true; G.prog = 0; }

/* Yhden askeleen simulointi */
const RUN = 7.2, JUMP = 14.6, GRAV = 29;
const topOf = t => t.y - t.dip, xOf = t => t.L.x + t.dx + Math.sin(G.t * .8 + t.ph) * cfg().sway * .7;
function step(dt) {
  G.t += dt; const c = cfg(), H = G.H; let gust = 1;
  if (c.storm) gust = 1 + .5 * Math.max(0, Math.sin(G.t * .5));
  for (const L of G.lanes) {
    L.list.sort((a, b) => a.y - b.y);
    L.list.forEach((t, i) => {
      rhythm(t, L.base * gust, c.stop, dt);
      const under = L.list[i - 1]; let v = t.v; if (under && t.y - under.y < 3.1) v = Math.min(v, under.v * .9);
      t.y -= v * dt; t.dip += ((P.on === t ? .12 : 0) - t.dip) * 12 * dt;
      if (t.broke > 0 && t.broke < 9) { t.broke -= dt; if (t.broke <= 0) { t.broke = 9; t.mesh.visible = t.trail.visible = false; burst(xOf(t), t.y - t.h / 2, 22, ['#fff2f6', '#ff5c98', '#e8b9ca'], 5); Sound.crack(); if (P.on === t) P.on = null; } }
    });
    const f = L.list[0]; if (f.y < -H / 2 - 2.2) { if (P.on === f) P.on = null; f.y = Math.max(L.list[L.list.length - 1].y + c.gap * rnd(.92, 1.1), H / 2 + 2.4); dress(f); f.v = L.base; }
  }
  if (G.state !== 'play') return;
  G.time += dt;
  const ax = In.r - In.l, k = P.on ? 14 : 8; P.vx += (ax * RUN - P.vx) * (1 - Math.exp(-k * dt)); if (ax) P.face = ax;
  P.buf -= dt; P.coy = P.on ? .11 : P.coy - dt;
  if (P.on && P.on.L) { const nx = xOf(P.on); P.x += nx - (P.on.px ?? nx); }
  for (const t of G.tiles) t.px = xOf(t);
  if (P.buf > 0) {
    if (P.coy > 0) { P.vy = JUMP; P.on = null; P.coy = P.buf = 0; Sound.jump(); burst(P.x, P.y, 6, WET, 2.5); }
    else if (P.air > 0) { P.vy = JUMP * .88; P.air = 0; P.buf = 0; hero.flap(); Sound.flap(); burst(P.x, P.y + .6, 10, RAINBOW, 3); }
  }
  if (!In.j && P.vy > 6 && !P.boost) P.vy -= 40 * dt; // lyhyt painallus = matala hyppy
  const py = P.y; P.x += P.vx * dt;
  if (P.on) {
    const o = P.on; P.y = o.L ? topOf(o) : o.y; P.vy = 0;
    const [a, b] = o.L ? [xOf(o) - o.w / 2, xOf(o) + o.w / 2] : [o.x0, o.x1]; if (P.x < a - .3 || P.x > b + .3) P.on = null;
  } else {
    P.vy = Math.max(-17, P.vy - GRAV * dt); if (P.vy < 0) P.boost = 0; P.y += P.vy * dt;
    for (const r of [left, right]) if (P.x > r.x0 - .3 && P.x < r.x1 + .3) {
      if (P.vy <= 0 && py >= r.y - .02 && P.y <= r.y) { touch(r, r.y); break; }
      if (P.y < r.y - .05 && py < r.y) { P.x = r === left ? r.x1 + .3 : r.x0 - .3; P.vx = 0; }
    }
    if (!P.on) for (const t of G.tiles) { if (t.broke === 9) continue; const y = topOf(t); if (P.vy <= 0 && py >= y - .06 && P.y <= y && Math.abs(P.x - xOf(t)) < t.w / 2 + .3) { touch(t, y); break; } }
  }
  P.x = clamp(P.x, -G.W / 2 + .5, G.W / 2 - .5); if (P.y > H / 2 - 1.2) { P.y = H / 2 - 1.2; P.vy = Math.min(P.vy, 0); }
  const a = left.x1, b = right.x0; G.prog = Math.max(G.prog, clamp((P.x - a) / (b - a), 0, 1));
  for (const o of orbs) if (!o.got && Math.abs(P.x - o.x) < .8 && Math.abs(P.y + .85 - o.y) < 1.2) {
    o.got = true; G.score += 100; Sound.orb(found()); burst(o.x, o.y, 22, ['#c98bff', '#ffd6ff', '#ffffff', '#f7b52c'], 5); hud(); if (found() === NO) { say('The door is open!', 1.5); Sound.door(); }
  }
  if (P.on === right && found() === NO) win();
  else if (P.y < -H / 2 - 1.6) die();
}
function touch(o, y) {
  P.y = y; P.on = o; P.air = 1; hero.landed(); burst(P.x, y, 7, WET, 2.4);
  if (!o.L) { P.vy = 0; if (o === right && found() < NO) say(NO - found() === 1 ? '1 crystal ball to go' : `${NO - found()} crystal balls to go`, 1.6); return; }
  if (!o.used) { o.used = true; G.score += 10; }
  if (o.kind === 'spring') { P.on = null; P.vy = 19.5; P.boost = 1; o.dip = .4; Sound.spring(); burst(P.x, y, 16, RAINBOW, 5); return; }
  P.vy = 0; Sound.land(); if (o.kind === 'crack' && !o.broke) o.broke = 1.1;
}

/* Pelin kulku */
let wait = 0, next = null, sayT = 0;
const later = (s, f) => { wait = s; next = f; };
function say(s, d = 1.7) { $('say').firstElementChild.innerHTML = s; $('say').classList.add('on'); sayT = d; }
function die() {
  G.lives--; hud(); Sound.fall(); burst(P.x, -G.H / 2 + .2, 34, WET.concat('#ffc21f'), 9); hero.root.visible = false; G.state = 'dead';
  later(1, () => { if (G.lives > 0) { spawn(); G.state = 'play'; } else { G.state = 'over'; Sound.over(); save(); card('Washed away', `You reached level ${G.lvl + 1} with ${G.score} points. Your best is ${best}.`, 'Retry level', true); } });
}
function win() {
  const bonus = Math.max(0, Math.round(300 - G.time * 6)); G.score += 200 + bonus; G.state = 'win'; G.prog = 1.1; P.vx = 0; hud(); save(); Sound.win();
  burst(portal.position.x, portal.position.y + 1.4, 60, ['#ffd75a', '#fff6d2', '#ffb648', '#ffffff'], 8); say('Made it!', 1.3);
  later(2, () => { G.lvl++; if (G.lvl === LEVELS.length) { G.state = 'done'; card('The rain has stopped', `The wizard crossed the whole city with ${G.score} points. Your best is ${best}. You can keep going into endless rain.`, 'Keep going', true); } else begin(); });
}
function begin() { build(); spawn(); G.time = 0; G.state = 'play'; hud(); say(title()); document.activeElement?.blur?.(); }
function save() { if (G.score > best) { best = G.score; try { localStorage.setItem('wizard-adventures.best', best); } catch (e) {} } }
/* Pistelaskuri ZX Spectrumin 8x8-merkeillä ja väreillä */
const ZX = { 0: '003C464A52623C00', 1: '0018280808083E00', 2: '003C42023C407E00', 3: '003C420C02423C00', 4: '00081828487E0800', 5: '007E407C02423C00', 6: '003C407C42423C00', 7: '007E020408101000', 8: '003C423C42423C00', 9: '003C42423E023C00',
  S: '003C403C02423C00', C: '003C424040423C00', O: '003C424242423C00', R: '007C42427C444200', E: '007E407C40407E00', H: '0042427E42424200', I: '003E080808083E00' };
let shown = 0;
function zx() {
  const c = $('score'), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 108, 22);
  const put = (s, x, y, ink) => { g.fillStyle = ink; [...s].forEach((ch, i) => { const b = ZX[ch]; if (b) for (let r = 0; r < 8; r++) { const v = parseInt(b.substr(r * 2, 2), 16); for (let k = 0; k < 8; k++) if (v >> 7 - k & 1) g.fillRect(x + i * 8 + k, y + r, 1, 1); } }); };
  const n = v => String(Math.min(999999, v | 0)).padStart(6, '0');
  put('SCORE', 6, 2, '#00ffff'); put(n(shown), 54, 2, shown < G.score ? '#ffff00' : '#ffffff'); put('HI', 30, 12, '#ff00ff'); put(n(Math.max(best, shown)), 54, 12, '#00ff00');
  c.setAttribute('aria-label', `Score ${G.score}, best ${Math.max(best, G.score)}`);
}
const title = () => `<b>${G.lvl + 1}</b> ${cfg().name}`;
function hud() {
  $('lvl').innerHTML = title(); zx();
  $('lives').innerHTML = [0, 1, 2].map(i => `<i class="${i < G.lives ? '' : 'off'}"></i>`).join(''); $('lives').setAttribute('aria-label', `${G.lives} lives`);
  $('orbs').innerHTML = orbs.map((o, i) => `<i class="${i < found() ? 'got' : ''}"></i>`).join(''); $('orbs').setAttribute('aria-label', `${found()} of ${NO} crystal balls`);
  $('touch').classList.toggle('on', G.state === 'play' || G.state === 'dead' || G.state === 'win');
}
const KEYS = () => document.body.classList.contains('touch') ? 'Move with the arrows on the left and jump on the right. Tap jump again in the air to use your magic wings.' : 'Move with the arrow keys or A and D. Jump with space, and press it again in the air to use your magic wings. P pauses.';
function card(h, p, go, alt) { $('ttl').textContent = h; $('txt').textContent = p; $('go').textContent = go; $('alt').hidden = !alt; $('keys').textContent = KEYS(); $('keys').hidden = G.state === 'over' || G.state === 'done'; $('panel').hidden = false; $('hud').hidden = G.state === 'menu'; hud(); $('go').focus({ preventScroll: true }); }
function pause() { if (G.state !== 'play') return; G.state = 'pause'; Sound.sleep(true); card('Paused', 'The rain is waiting for you.', 'Continue', true); }
function press(again) {
  Sound.start(); Sound.sleep(false); $('panel').hidden = $('hud').hidden = false; $('panel').hidden = true; In.l = In.r = In.j = 0;
  if (G.state === 'pause' && !again) { G.state = 'play'; hud(); document.activeElement?.blur?.(); return; }
  if (again) Object.assign(G, { lvl: 0, score: 0, lives: 3 }); else if (G.state === 'over') Object.assign(G, { lives: 3, score: 0 }); else if (G.state === 'done') G.lives = 3;
  begin();
}
$('go').onclick = () => press(false); $('alt').onclick = () => press(true); $('pause').onclick = pause;
const icon = () => $('mute').innerHTML = `<svg viewBox="0 0 20 20"><path d="M2 7h4l5-4v14l-5-4H2z"/><path d="${Sound.on ? 'M13 6q4 4 0 8M15.5 3.5q7 6.5 0 13' : 'M13 7l6 6M19 7l-6 6'}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
$('mute').onclick = e => { Sound.toggle(); icon(); e.currentTarget.blur(); }; icon();

/* Ohjaus */
const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', Space: 'j' };
const jump = () => { In.j = 1; P.buf = .13; };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const k = MAP[e.code];
  if (e.code === 'KeyM' && !e.repeat) $('mute').click();
  if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) { if (G.state === 'pause') press(false); else pause(); return; }
  if (!k || G.state !== 'play' && G.state !== 'dead' && G.state !== 'win') return; e.preventDefault(); if (e.repeat) return; k === 'j' ? jump() : In[k] = 1;
});
addEventListener('keyup', e => { const k = MAP[e.code]; if (k) In[k] = 0; });
addEventListener('blur', () => { In.l = In.r = In.j = 0; }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') document.body.classList.add('touch'); });
const pad = $('pad'), [pl, pr] = pad.children, steer = e => { const b = pad.getBoundingClientRect(), r = e.clientX > b.left + b.width / 2; In.l = +!r; In.r = +r; pl.classList.toggle('on', !r); pr.classList.toggle('on', r); }, let0 = () => { In.l = In.r = 0; pl.classList.remove('on'); pr.classList.remove('on'); };
pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); steer(e); }); pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) steer(e); });
const jb = $('jump'); jb.addEventListener('pointerdown', e => { jb.setPointerCapture(e.pointerId); jump(); jb.classList.add('on'); });
for (const n of ['pointerup', 'pointercancel']) { pad.addEventListener(n, let0); jb.addEventListener(n, () => { In.j = 0; jb.classList.remove('on'); }); }
addEventListener('contextmenu', e => e.preventDefault());

/* Piirto */
const lerpC = (u, hex, k) => u.value.lerp(tint.set(hex), k); let first = true, bolt = 6;
function draw(dt) {
  const c = cfg(), k = first ? 1 : 1 - Math.exp(-1.6 * dt); first = false;
  lerpC(U.lo, c.lo, k); lerpC(U.hi, c.hi, k); lerpC(U.win, c.win, k); U.night.value += (c.night - U.night.value) * k;
  U.t.value += dt * (calm ? .35 : 1);
  const open = G.state === 'win' ? 2 : found() === NO ? 1.15 + Math.sin(G.t * .9) * .06 : .04; portal.leaf.rotation.y += (-open - portal.leaf.rotation.y) * (1 - Math.exp(-6 * dt)); // kiinni, kunnes kristallipallot on kerätty
  U.flash.value *= Math.exp(-7 * dt); if (c.storm && G.state === 'play' && (bolt -= dt) < 0) { bolt = rnd(5, 11); U.flash.value = calm ? .12 : .5; Sound.thunder(); }
  const cx = calm ? 0 : P.x / G.W; U.shift.value += (cx - U.shift.value) * (1 - Math.exp(-2 * dt)); cam.position.x = U.shift.value * .9; cam.position.y = .7; cam.lookAt(U.shift.value * .25, 0, 0);
  hemi.intensity = .62 - .12 * U.night.value; sun.intensity = .5 - .08 * U.night.value;

  for (const t of G.tiles) { const x = xOf(t), y = topOf(t), sh = t.broke > 0 && t.broke < 9 ? rnd(-.05, .05) : 0; t.mesh.position.set(x + sh, y - t.h / 2, -.1); t.trail.position.set(x, y - .1, -.8); }
  orbs.forEach((o, i) => { o.m.visible = !o.got; o.m.position.set(o.x, o.y + Math.sin(G.t * 1.8 + i * 1.6) * .1, .95); o.ball.rotation.y = G.t * .7 + i; });
  const M = G.H * .62; let moving = G.state !== 'pause';
  drips.forEach((d, i) => {
    if (moving) { rhythm(d, d.base, .7, dt); d.y -= d.v * dt; if (d.y < -M) { d.y = M; d.x = rnd(-G.W / 2 - 2, G.W / 2 + 2); } }
    dummy.rotation.set(0, 0, 0); dummy.position.set(d.x, d.y, d.z); dummy.scale.set(d.s, d.s, .05); dummy.updateMatrix(); dripM.setMatrixAt(i, dummy.matrix);
    dummy.position.y += d.s / 2; dummy.scale.set(d.s * .9, d.len, 1); dummy.updateMatrix(); dripT.setMatrixAt(i, dummy.matrix);
  });
  dripM.instanceMatrix.needsUpdate = dripT.instanceMatrix.needsUpdate = true;
  puffs.forEach((p, i) => { if (p.l > 0 && moving) { p.l -= dt; p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } const s = p.l > 0 ? p.s * Math.min(1, p.l * 3) : 0; dummy.position.set(p.x || 0, p.y || 0, p.z || 0); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(s || 1e-5); dummy.updateMatrix(); puffM.setMatrixAt(i, dummy.matrix); });
  puffM.instanceMatrix.needsUpdate = true;

  if (moving) hero.update(dt, { vx: P.vx, vy: P.on ? 0 : P.vy, ground: !!P.on, face: P.face, cheer: G.state === 'win' || G.state === 'done', menu: G.state === 'menu' });
  P.z += ((P.on || P.vy < 0 ? .25 : 1.35) - P.z) * (1 - Math.exp(-14 * dt)); // nousussa hahmo kaartaa ruutujen editse
  if (G.state === 'win') { const q = clamp((2 - wait - .9) / .8, 0, 1); hero.root.scale.setScalar(SIZE * (1 - q)); P.x += (portal.position.x - P.x) * (1 - Math.exp(-6 * dt)); hero.root.position.set(P.x, P.y, P.z - q * .8); }
  else hero.root.position.set(P.x, P.y, P.z);
  shadow.visible = !!P.on && hero.root.visible; shadow.position.set(P.x, P.y + .015, P.z);
  renderer.render(scene, cam);
}
let last = 0, acc = 0;
function tick(dt) {
  if (G.state !== 'pause') { acc += dt; while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; } }
  if (next && G.state !== 'pause' && (wait -= dt) <= 0) { const f = next; next = null; f(); }
  if (shown !== G.score) { shown = shown > G.score ? G.score : Math.min(G.score, shown + 5); zx(); }
  if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on');
}
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; tick(dt); draw(dt); }

addEventListener('resize', resize); resize(); spawn();
card('Wizard Adventures', $('txt').textContent, 'Play', false); if (best) $('keys').textContent += ` Your best: ${best}.`;
window.claude?.hot?.snapshot?.(() => ({ lvl: G.lvl, score: G.score, lives: G.lives, on: G.state !== 'menu' }));
const wake = d => { if (d && d.on && d.lives > 0) { G.lvl = d.lvl; G.score = d.score; G.lives = d.lives; build(); spawn(); G.state = 'pause'; card('Paused', 'The game was updated. Carry on from the same level.', 'Continue', true); } };
window.claude?.hot?.ready ? window.claude.hot.ready(wake) : wake(window.claude?.hot?.data);
window.wizardGame = { G, P, In, tick, draw, jump, cam, xOf, topOf, press, LEVELS, orbs, get right() { return right; } };
requestAnimationFrame(loop);
}
