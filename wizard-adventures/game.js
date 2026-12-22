{
const $ = id => document.getElementById(id), T = THREE, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Tasot. v = valumisnopeus, w = ruudun leveys, gap = pystyväli, stop = pysähdyksen todennäköisyys,
   crack/spring = erikoisruutujen osuus, sway = sivuttaisliike. scroll = vierivä rata, facade = talon ikkunalaudat, panes = putoavat ikkunat. lo/hi/win = kuvan varjot, valot ja ikkunat. */
const LEVELS = [
  { music: 'music-1.mp3', name: 'Morning rain',   v: 1.25, w: 1.2,  gap: 4.0, stop: .6,  crack: 0,   spring: .05, sway: 0,   lo: '#59606e', hi: '#eef0f6', win: '#fff1d8', night: 0 },
  { music: 'music-1.mp3', name: 'Misty forest',v: 1.45, w: 1.17, gap: 4.1, stop: .55, crack: 0,   spring: .12, sway: 0,   scroll: 1, orbs: 6, bg: 'forest', lo: '#4d6677', hi: '#dff0f5', win: '#ffe6b8', night: .15 },
  { music: 'music-2.mp3', name: 'Sixteen windows', facade: 1, orbs: 0, bg: 'house',v: 1.6,  w: 1.14, gap: 4.2, stop: .5,  crack: .25, spring: .1,  sway: 0,   lo: '#5d5570', hi: '#f7dfe6', win: '#ffd9a0', night: .3 },
  { music: 'music-3.mp3', name: 'Rainy street', facade: 1, scroll: 1, orbs: 6, bg: 'row', v: 1.9, w: 1.1, gap: 4.3, stop: .42, crack: 0, spring: 0, sway: 0, lo: '#43366e', hi: '#d2b6ea', win: '#ff9ccb', night: 0 },
  { music: 'music-2.mp3', name: 'Aurora windows', panes: 1, scroll: 1, orbs: 6, bg: 'aurora', v: 1.05, w: 1.7, gap: 4.9, stop: .4, crack: 0, spring: 0, sway: 0, lo: '#3d5470', hi: '#c9d6f2', win: '#ffd08a', night: 0 },
  { name: 'Thunderstorm',    v: 2.1,  w: 1.08,  gap: 4.3, stop: .4,  crack: .32, spring: .15, sway: .8,  lo: '#28405a', hi: '#a9c4dc', win: '#ffe2a0', night: 1, storm: 1 }
];
const levelAt = i => i < LEVELS.length ? LEVELS[i] : { ...LEVELS[i % LEVELS.length], v: 2.1 + (i - 5) * .12, w: 1.08, crack: .34, sway: .8 };

const limit = () => Math.max(60, 180 - 10 * G.lvl); // aikaraja sekunteina: 3 min, sitten 10 s vähemmän joka tasolla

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
FACES.hold = [face('#e3ccff', '#9c5cf0'), '#f0e2ff'];
for (const k in FACES) { const [m, top] = FACES[k], s = lam(m), t = new T.MeshLambertMaterial({ color: top, emissive: top, emissiveIntensity: .25 }); MATS[k] = [s, s, t, s, s, s]; if (k === 'hold') { s.emissive.set('#5a22b0'); s.emissiveIntensity = .45; } }
const boxG = new T.BoxGeometry(1, 1, 1);
const trailMat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(64, 128, (g, w, h) => {
  for (let x = 0; x < w; x += 4) { const q = g.createLinearGradient(0, h, 0, rnd(0, h * .7)); q.addColorStop(0, `rgba(240,244,255,${rnd(.05, .6)})`); q.addColorStop(1, 'rgba(240,244,255,0)'); g.fillStyle = q; g.fillRect(x, 0, 4, h); }
}) });
const trailG = new T.PlaneGeometry(1, 1).translate(0, .5, 0);
const shadow = new T.Mesh(new T.CircleGeometry(.5, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#0a0d16', transparent: true, opacity: .4, depthWrite: false }));
world.add(shadow);

/* Kristallipallot: neljä tasossa, vierivällä radalla kuusi, halkaisija noin puolet ruudusta. Pallo istuu aina ruudun päällä ja valuu sen mukana. */
const NO = 6, orbs = [], ballG = new T.SphereGeometry(.3, 26, 20), baseG = new T.CylinderGeometry(.13, .21, .13, 20);
const ballM = new T.MeshPhongMaterial({ shininess: 160, specular: '#ffffff', color: '#e4e0f2', emissive: '#4a2a80', emissiveIntensity: .3, map: canvasTex(128, 64, (g, w, h) => { // valkoinen kristalli, vaaleita särmiä
  g.fillStyle = '#f4f2fb'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 34; i++) { const x = rnd(0, w), y = rnd(0, h); g.fillStyle = ['rgba(255,255,255,.9)', 'rgba(150,140,190,.5)', 'rgba(222,232,250,.7)'][i % 3]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-18, 18), y + rnd(-14, 14)); g.lineTo(x + rnd(-18, 18), y + rnd(-14, 14)); g.fill(); }
}) });
const baseM = new T.MeshLambertMaterial({ color: '#f7b52c' }), shineM = new T.MeshBasicMaterial({ color: '#ffffff' });
const auraM = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 9, 32, 32, 32); q.addColorStop(0, 'rgba(150,60,255,1)'); q.addColorStop(.45, 'rgba(150,60,255,.55)'); q.addColorStop(1, 'rgba(150,60,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }) });
for (let i = 0; i < NO; i++) {
  const m = new T.Group(), ball = new T.Mesh(ballG, ballM), base = new T.Mesh(baseG, baseM), shine = new T.Mesh(ballG, shineM), aura = new T.Mesh(new T.PlaneGeometry(1.9, 1.9), auraM);
  base.position.y = -.33; shine.scale.set(.2, .26, .1); shine.position.set(-.11, .13, .24); aura.position.z = -.3; m.add(aura, ball, base, shine); world.add(m); orbs.push({ m, ball, x: 0, y: 0, got: false });
}
const total = () => cfg().orbs ?? 4, found = () => orbs.filter(o => o.got).length, ready = () => !cfg().facade; // pallot antavat vain lisäpisteitä, maali on aina auki
const SPOTS = [.5, .9, 1.25, 1.8, 2.3, 2.8]; // vierivän radan pallojen paikat näytön leveyksinä
function placeOrbs(keep) { // yksi pallo kuhunkin neljännekseen (tai radan paikkaan), näkyvissä olevan ruudun päälle
  const c = cfg();
  orbs.forEach((o, i) => {
    o.t = null; o.show = 0; o.win = -1; if (!keep) o.got = o.lost = false; o.on = i < total(); if (!o.on || o.got || o.lost) return;
    if (c.scroll) { const x = (SPOTS[i] - .5) * G.W; if (x < right.goal - .8 && x > G.cam - G.W / 2) hang(o, G.lanes.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)); }
    else hang(o, G.lanes[Math.floor((i + .5) * G.lanes.length / total())]);
  });
}
function hang(o, L) { const aim = rnd(-.05, .32) * G.H; o.t = L.list.filter(t => !t.orb).sort((a, b) => Math.abs(a.y - aim) - Math.abs(b.y - aim))[0]; o.t.orb = o; dress(o.t); seat(o); }
const seat = o => { o.x = xOf(o.t); o.y = topOf(o.t) + .39; };

/* Tila */
const G = { W: 30, H: 17, state: 'menu', lvl: 0, lives: 3, score: 0, time: 0, t: 0, cam: 0, camV: 0, roll: false, ext: 0, tiles: [], lanes: [] };
const P = { x: 0, y: 0, vx: 0, vy: 0, on: null, dizzy: 0, from: 0, face: 1, coy: 0, buf: 0, air: 1, z: .2 };
const In = { l: 0, r: 0, j: 0 };
let left, right, deco = [], best = 0;
try { best = +localStorage.getItem('wizard-adventures.best') || 0; } catch (e) {}

/* Pikselihiukkaset (roiskeet) ja ikkunassa valuvat pikselipisarat */
const NP = 260, puffs = Array.from({ length: NP }, () => ({ l: 0 })), dummy = new T.Object3D(), tint = new T.Color(); let pi = 0;
const puffM = new T.InstancedMesh(boxG, new T.MeshBasicMaterial(), NP), ND = 120, drips = [];
const dripM = new T.InstancedMesh(boxG, new T.MeshBasicMaterial(), ND), dripT = new T.InstancedMesh(trailG, trailMat, ND);
for (const m of [puffM, dripM, dripT]) { m.frustumCulled = false; world.add(m); }
for (let i = 0; i < NP; i++) puffM.setColorAt(i, tint.set('#ffffff')); // värit käyttöön jo ennen ensimmäistä piirtoa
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
  if (t.pane) { Object.assign(t, { w: 40 * PK, h: .2, dx: rnd(-.3, .3), used: false, hold: 0, broke: 0, dip: 0, ph: 0, a: 0 }); t.trail.visible = true; t.trail.scale.set(t.w * .7, rnd(3.4, 5), 1); return; }
  const c = cfg(), r = t.orb ? 1 : Math.random(); // pallon alla on aina tavallinen ruutu
  t.kind = r < c.crack ? 'crack' : r < c.crack + c.spring ? 'spring' : ['white', 'grey', 'black', 'white'][Math.random() * 4 | 0];
  t.w = c.w * rnd(.88, 1.12); t.h = t.w; t.dx = rnd(-.35, .35); t.used = false; t.hold = 0; t.broke = 0; t.dip = 0; t.ph = rnd(0, 6.28);
  t.mesh.material = MATS[t.kind]; t.mesh.scale.set(t.w, t.h, t.w * .8); t.mesh.visible = t.trail.visible = true;
  t.trail.scale.set(t.w * .92, rnd(1.4, 3.4), 1);
}
const FALLING = ['#ffffff', '#ffffff', '#0d1118', '#aebccd', '#0d1118'];
const len = () => cfg().scroll ? 1.5 + .5 * G.ext : 1; // radan pituus näytön leveyksinä
function build(keep, oldW) {
  for (const t of G.tiles) world.remove(t.mesh, t.trail);
  for (const d of deco) world.remove(d);
  deco = []; G.tiles = []; G.lanes = [];
  const { W, H } = G, c = cfg(), lw = W > 22 ? 3.4 : 2.5, ry = H * (W / H < .8 ? .07 : -.1);
  for (const w of wins) world.remove(w.g, w.sill); wins.length = 0;
  Object.assign(Q, { f: 1, k: 1, run: 7.2, jump: 14.6 }); dripM.visible = dripT.visible = !c.panes && (!c.facade || !!c.scroll); if (c.panes) paneSetup();
  if (keep) G.cam *= W / (oldW || W); else { G.cam = 0; G.ext = 0; G.roll = false; } G.camV = 0; cloud.on = false;
  bg.use(c.bg || 'city');
  if (c.facade) facade(keep); else {
  U.fit.value.set(1, 1, 0, 0);
  left = { x0: -W / 2 - 2, x1: -W / 2 + lw, y: ry }; const e = W * (len() - .5);
  right = { x0: e - lw, x1: e + 2, goal: e - lw, y: ry + (G.lvl % 3) * H * .07 * (c.scroll ? 0 : 1) };
  roof(left); roof(right);
  addLanes(left.x1, right.x0);
  placeOrbs(keep); }
  drips.length = 0;
  for (let i = 0; i < ND; i++) { drips.push({ x: rnd(0, W + 4), y: rnd(-H * .65, H * .65), z: rnd(-5, -1.6), s: [.1, .14, .2, .28][Math.random() * 4 | 0], len: rnd(.6, 3), v: 0, goal: 0, wait: rnd(0, 3), base: rnd(.35, 1.1) }); dripM.setColorAt(i, tint.set([...FALLING, RAINBOW[i % 5]][Math.random() * 6 | 0])); }
  dripM.instanceColor.needsUpdate = true;
}
function addLanes(a, b, born = 1) {
  const c = cfg(), H = G.H, n = Math.max(c.scroll ? 1 : 3, Math.round((b - a) / (c.panes ? 3.1 : 2.55))), st = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const L = { x: a + st * (i + .5), base: c.v * rnd(.82, 1.18), list: [] }; if (L.x < G.cam - G.W / 2 - 3) continue; G.lanes.push(L);
    const k = Math.ceil((H + 5) / c.gap) + 1, off = rnd(0, c.gap);
    for (let j = 0; j < k; j++) {
      const pane = c.panes ? fallingWindow() : null, t = { pane, mesh: pane ? pane.g : new T.Mesh(boxG, MATS.white), trail: new T.Mesh(trailG, trailMat), L, y: -H / 2 - 1 + off + j * c.gap, v: L.base, goal: L.base, wait: rnd(0, 3), halt: false, born };
      world.add(t.mesh, t.trail); dress(t); L.list.push(t); G.tiles.push(t);
    }
  }
}
/* Höyry: pehmeitä pilviä, jotka nousevat ja haihtuvat */
const steamT = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.85)'); q.addColorStop(.5, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
const steam = Array.from({ length: 70 }, () => { const m = new T.Sprite(new T.SpriteMaterial({ map: steamT, transparent: true, depthWrite: false })); m.visible = false; world.add(m); return { m, l: 0 }; }); let si = 0;
function puff(x, y, col, size, life, up) { const p = steam[si = (si + 1) % steam.length]; Object.assign(p, { x, y, l: life, max: life, size, vx: rnd(-.5, .5), up: up * rnd(.7, 1.3), ph: rnd(0, 6.28), a: rnd(.45, .85) }); p.m.material.color.set(col); p.m.material.rotation = p.ph; }

/* Tiilitalo: ikkunat aukeavat, kun velho laskeutuu ikkunalaudalle. Mitat ovat valokuvan pikseleitä (2000 x 1125).
   Taso päättyy, kun kokonainen rivi tai 16 ikkunaa on auki, tai kun löytyy ikkuna, johon feenikstaika on piilotettu. */
const HOUSES = {
  house: { w: 2000, h: 1125, x: [448, 590, 687, 784, 882, 980, 1078, 1176, 1274, 1372, 1528], y: [[222, 291], [345, 417], [472, 543], [595, 667], [720, 793], [846, 920]], off: 1, half: 20, sill: 29, street: 1094, start: 330, arch: [17, 17, 6, 6, 6, 6], stone: '#b5a48d' },
  row: { w: 1344, h: 756, x: [42, 107, 173, 236, 300, 395, 460, 526, 592, 658, 724, 790, 856, 922, 1027, 1110, 1175, 1241, 1307], y: [[146, 195], [230, 281], [315, 366], [398, 449], [482, 532], [567, 618]], off: 0, half: 14, sill: 20, street: 738, start: 74, arch: [12, 12, 5, 5, 5, 11], stone: '#ecd3ac' }
};
const NEED = 16, ROW = 11; let HS = HOUSES.house;
const wins = [], Q = { f: 1, k: 1, run: 7.2, jump: 14.6 }; let opened = [], magic = -1;
const sillM = new T.MeshLambertMaterial({ color: '#b5a48d' }), frameM = new T.MeshBasicMaterial({ color: '#191317' }), paneM = new T.MeshBasicMaterial({ side: T.DoubleSide });
const roomM = ['#ffdf94', '#ffc873', '#ffe9b8', '#ffb98a'].map(col => new T.MeshBasicMaterial({ map: canvasTex(64, 112, (g, w, h) => {
  const q = g.createRadialGradient(32, 34, 3, 32, 44, 74); q.addColorStop(0, '#fffbe6'); q.addColorStop(.3, col); q.addColorStop(1, '#a8541f'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  g.fillStyle = '#5b2a1c'; g.fillRect(31, 0, 2, 22); g.beginPath(); g.moveTo(22, 33); g.lineTo(42, 33); g.lineTo(37, 21); g.lineTo(27, 21); g.fill();
  for (const s of [0, 1]) { g.fillStyle = 'rgba(176,44,58,.92)'; g.beginPath(); const x = s ? w : 0, d = s ? -1 : 1; g.moveTo(x, 0); g.lineTo(x + d * 20, 0); g.quadraticCurveTo(x + d * 15, 60, x + d * 8, h); g.lineTo(x, h); g.fill(); }
}) }));
const warmM = new T.SpriteMaterial({ map: steamT, color: '#ffc46a', transparent: true, opacity: .5, depthWrite: false });
const img = {}; // valokuvan sijoitus maailmaan
const wx = px => img.x + (px / HS.w - .5) * img.w, wy = py => img.y + (.5 - py / HS.h) * img.h;
function pane(x0, x1, y0, y1, rise, hinge, cx) { // kaari ylhäällä; UV valokuvasta, jotta ikkunaruutu näyttää samalta avautuessaan
  const s = new T.Shape(), h = HS.half, top = x => y0 + rise * Math.pow(Math.abs(x) / h, 2.4), n = 8; s.moveTo(x0, y1); for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; s.lineTo(x, top(x)); } s.lineTo(x1, y1);
  const g = new T.ShapeGeometry(s), p = g.attributes.position, u = g.attributes.uv, k = img.h / HS.h;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); if (cx === undefined) u.setXY(i, (x + h) / (2 * h), (y1 - y) / (y1 - y0)); else u.setXY(i, (cx + x * k - img.x) / img.w + .5, 1 - y / HS.h); p.setXYZ(i, (x - hinge) * k, (y1 - y) * k, 0); }
  g.index.array.reverse(); return g;
}
/* Putoavat ikkunat: samat ikkunat kuin edellisen tason talossa, irrallaan taivaalla. PK = maailman yksikköä kuvan pikseliä kohti. */
const PK = .043, KINDS = [{ cx: 173, y0: 315, y1: 366, rise: 5, stone: [[-22, 309], [-13, 304], [13, 304], [22, 309], [22, 321], [-22, 321]] }, { cx: 236, y0: 230, y1: 281, rise: 12, stone: [[-22, 246], [-21, 233], [-15, 223], [-5, 218], [-4, 214], [4, 214], [5, 218], [15, 223], [21, 233], [22, 246]] }];
const lintelM = new T.MeshLambertMaterial({ color: '#d9bd94' }), skyPaneM = new T.MeshBasicMaterial({ side: T.DoubleSide }), sillL = new T.MeshLambertMaterial({ color: '#f3dcb6', emissive: '#6b5232', emissiveIntensity: .35 });
function paneSetup() { HS = HOUSES.row; Object.assign(img, { w: HS.w * PK, h: HS.h * PK, x: 0, y: 0 }); skyPaneM.map = bg.sets.row.city; }
function kindGeo(K) { // muodot lasketaan kerran ja jaetaan kaikille ikkunoille
  const h = HS.half, s = new T.Shape(K.stone.map(([x, y]) => new T.Vector2(x * PK, (K.y1 - y) * PK))), front = new T.ShapeGeometry(s), p = front.attributes.position, u = front.attributes.uv, cx = wx(K.cx);
  for (let i = 0; i < p.count; i++) u.setXY(i, (K.cx + p.getX(i) / PK) / HS.w, 1 - (K.y1 - p.getY(i) / PK) / HS.h);
  return { front, solid: new T.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false }), whole: pane(-h, h, K.y0, K.y1, K.rise, 0), l: pane(-h, 0, K.y0, K.y1, K.rise, -h, cx), r: pane(0, h, K.y0, K.y1, K.rise, h, cx) };
}
function fallingWindow() {
  const K = pick(KINDS), G3 = K.geo || (K.geo = kindGeo(K)), g = new T.Group(), h = HS.half * PK, add = (geo, m, x, y, z) => { const o = new T.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  add(G3.solid, lintelM, 0, 0, -.62); add(G3.front, skyPaneM, 0, 0, -.11);
  const body = add(boxG, frameM, 0, (K.y1 - K.y0 - K.rise) * PK / 2, -.42); body.scale.set(2 * h + .12, (K.y1 - K.y0 - K.rise) * PK, .4);
  add(G3.whole, frameM, 0, 0, -.2).scale.set(1.12, 1.03, 1);
  const glow = new T.Sprite(warmM); glow.scale.set(6 * h, 7.5 * h, 1); glow.position.set(0, 1.8 * h, -.7); g.add(glow);
  const room = add(G3.whole, pick(roomM), 0, 0, -.1); room.scale.set(.94, .97, 1);
  const l = add(G3.l, skyPaneM, -h, 0, -.06), r = add(G3.r, skyPaneM, h, 0, -.06), sill = add(boxG, sillL, 0, -.1, -.08); sill.scale.set(40 * PK, .2, .95);
  for (const x of [-1, 1]) add(boxG, lintelM, x * 14 * PK, -.27, -.1).scale.set(.16, .16, .6);
  return { g, l, r, room, glow };
}
function openPane(t) { // velho laskeutui laudalle: ikkuna pysähtyy ja aukeaa, ja sisältä voi löytyä pallo
  t.used = true; G.score += 25; Sound.window(++panesOpen); burst(xOf(t), topOf(t) + .9, 12, ['#ffd06a', '#fff0c0', '#ff9a4a'], 3); const o = t.orb;
  if (o) { o.show = 1.3; collect(o); } hud();
}
let panesOpen = 0;
const span = () => cfg().facade && cfg().scroll ? Math.max(G.W, img.w) : G.W; // vierivän radan "näyttö": talossa vähintään yksi kuvan leveys
function facade(keep) {
  const { W, H } = G, c = cfg(), tall = W / H < .8; HS = HOUSES[c.bg]; img.h = tall ? H * .87 : H; img.w = img.h * 16 / 9; img.y = (H - img.h) / 2; img.x = c.scroll ? (img.w - W) / 2 : 0;
  const f = img.h / 17; Object.assign(Q, { f, k: .6 * f, run: 4.7 * f, jump: 11.4 * f });
  left = { x0: -1e6, x1: 1e6, y: wy(HS.street) }; right = { x0: 1e9, x1: 1e9, goal: 1e9, base: 1e9, y: 0, g: new T.Group() };
  if (!keep) opened = []; paneM.map = bg.sets[c.bg].city; sillM.color.set(HS.stone);
  for (const o of orbs) { o.t = null; o.show = 0; o.on = false; if (!keep) { o.got = o.lost = false; o.win = -1; } }
  if (c.scroll) addWindows(-W / 2, -W / 2 + len() * span()); else addWindows(-img.w / 2, img.w / 2);
  if (!keep) magic = pick(wins).id;
  if (c.scroll) { orbs.forEach(o => { o.on = true; }); if (!keep) for (let i = 0; i < 3; i++) hide(orbs[i], wins.filter(w => (w.cx + W / 2) / (1.5 * span()) * 3 >= i && (w.cx + W / 2) / (1.5 * span()) * 3 < i + 1)); }
}
const pick = a => a[Math.random() * a.length | 0];
function hide(o, list) { o.win = pick(list.filter(w => w.id !== magic && !orbs.some(q => q.win === w.id) && !opened.includes(w.id))).id; }
function addWindows(a, b) { // ikkunat välille [a, b); joka toinen kuvan toisto on peilikuva, kuten taustassa
  const n = HS.x.length, f = Q.f;
  for (let t = 0; t * img.w + img.x - img.w / 2 < b; t++) for (let i = 0; i < n; i++) {
    const px = (t % 2 ? HS.w - HS.x[n - 1 - i] - HS.off : HS.x[i] + HS.off) + t * HS.w, cx = wx(px); if (cx < a || cx >= b) continue;
    HS.y.forEach(([, y1], r) => {
      const hw = HS.sill * img.h / HS.h, w = { r, cx, id: r + 6 * (t * n + i), x0: cx - hw, x1: cx + hw, y: wy(y1), a: 0, g: new T.Group(), sill: new T.Mesh(boxG, sillM) };
      w.sill.scale.set(2 * hw, .13 * f, .5 * f); w.sill.position.set(cx, w.y - .065 * f, .12 * f); w.g.position.set(cx, w.y, 0); world.add(w.g, w.sill); wins.push(w);
      if (opened.includes(w.id)) { dressWindow(w); w.a = 1; }
    });
  }
}
function dressWindow(w) {
  const [a, b] = HS.y[w.r], h = HS.half, rise = HS.arch[w.r], k = img.h / HS.h, add = (geo, m, x, z) => { const o = new T.Mesh(geo, m); o.position.set(x * k, 0, z); w.g.add(o); return o; };
  const glow = new T.Sprite(warmM); glow.scale.set(6 * h * k, 7.5 * h * k, 1); glow.position.set(0, 1.8 * h * k, .02); w.g.add(glow);
  add(pane(-h, h, a, b, rise, 0), frameM, 0, .03).scale.set(1.08, 1.03, 1);
  add(pane(-h, h, a, b, rise, 0), roomM[w.id % 4], 0, .04).scale.set(.94, .97, 1);
  w.l = add(pane(-h, 0, a, b, rise, -h, w.cx), paneM, -h, .06); w.rr = add(pane(0, h, a, b, rise, h, w.cx), paneM, h, .06);
}
/* Vihjeet viidennellä tasolla: pallon ikkunassa välähtää violetti ja feeniksin ikkunassa harvemmin kultainen kajo */
const hints = Array.from({ length: NO + 1 }, (_, i) => { const m = new T.Sprite(new T.SpriteMaterial({ map: steamT, color: i < NO ? '#9a3cff' : '#ffb52e', transparent: true, depthWrite: false })); m.visible = false; world.add(m); return m; });
function drawHints() {
  const on = cfg().facade && cfg().scroll && G.state !== 'win';
  hints.forEach((m, i) => {
    if (cfg().panes) { const t = i < NO && orbs[i].t, q = (G.t + i * 1.7) % 3.6; m.visible = !!t && !t.used && q < 1.5; if (m.visible) { m.material.opacity = Math.sin(q / 1.5 * Math.PI) * .95; m.position.set(xOf(t), topOf(t) + 1.05, .1); m.scale.set(2.5, 3.1, 1); } return; }
    const id = i < NO ? (orbs[i].got ? -1 : orbs[i].win) : magic, w = on && !opened.includes(id) && wins.find(w => w.id === id); m.visible = !!w; if (!w) return;
    const p = i < NO ? 4.2 : 9, s = Math.max(0, Math.sin(((G.t + i * 1.7) % p) / 1.3 * Math.PI)) * +(((G.t + i * 1.7) % p) < 1.3), k = HS.half * img.h / HS.h;
    m.material.opacity = s * .95; m.position.set(w.cx, w.y + 1.7 * k, .3); m.scale.set(4.2 * k, 5.2 * k, 1);
  });
}
const rowOf = r => opened.filter(i => i % 6 === r).length, bestRow = () => Math.max(...HS.y.map((_, r) => rowOf(r)));
function openWindow(w) {
  if (opened.includes(w.id)) return false; opened.push(w.id); dressWindow(w); G.score += 25; Sound.window(opened.length);
  burst(w.cx, w.y + .5 * Q.f, 14, ['#ffd06a', '#fff0c0', '#ff9a4a'], 3 * Q.f); hud();
  const o = cfg().scroll && orbs.find(o => o.on && !o.got && o.win === w.id);
  if (o) { o.got = true; o.show = 1.3; o.x = w.cx; o.y = w.y + .3 * Q.f; G.score += 100; Sound.orb(found()); burst(w.cx, w.y + .6 * Q.f, 22, ['#ffffff', '#e6dcff', '#a45cff'], 4 * Q.f); if (found() < total()) { extend(); say('Crystal ball! The street grows', 1.5); } hud(); }
  if (w.id === magic) fly(); else if (o && found() === total()) win('balls'); else if (rowOf(w.r) === ROW) win('row'); else if (!cfg().scroll && opened.length >= NEED) win('all');
  return true;
}
/* Feeniks lentää itse kuvan oikeaan reunaan */
const phoenix = Phoenix.create(); world.add(phoenix.root); let flyT = 0, fx = 0, fy = 0;
function fly() { G.state = 'fly'; flyT = 0; fx = P.x; fy = P.y + .7 * Q.f; hud(); say('Phoenix magic!', 2.2); Sound.phoenix(); burst(fx, fy, 70, ['#ffc531', '#ff7a1c', '#e8372c', '#fff0a8'], 9 * Q.f); U.flash.value = .5; hero.root.visible = false; phoenix.root.visible = true; }
function flying(dt) {
  flyT += dt; const go = clamp((flyT - .8) / 1.2, 0, 1), top = G.H / 2 - 2.6 * Q.f;
  fx += go * 6.2 * Q.f * dt; fy += (Math.min(top, P.y + 1.6 * Q.f + flyT * .5 * Q.f) - fy) * (1 - Math.exp(-1.8 * dt));
  if (!cfg().scroll) follow(dt, fx); const y = fy + Math.sin(flyT * 2.6) * .35 * Q.f;
  phoenix.root.position.set(fx, y, 1.6 * Q.f); phoenix.root.rotation.set(.62, -.5, .1); phoenix.root.scale.setScalar(Q.f * 1.05 * Math.min(1, .15 + flyT * 1.7)); phoenix.update(dt, .1 + Math.cos(flyT * 2.6) * .12);
  if (Math.random() < dt * 45) burst(fx - rnd(.3, 2) * Q.f, y + rnd(-.3, .3) * Q.f, 1, ['#ffc531', '#ff7a1c', '#e8372c', '#ff5fa0'], 1.5 * Q.f);
  if (fx > Math.min(cfg().scroll ? 1e9 : img.w / 2, G.cam + G.W / 2) + 2.6 * Q.f && go === 1) { phoenix.root.visible = false; win('phoenix'); }
}
function follow(dt, x) { const m = Math.max(0, (img.w - G.W) / 2); G.cam += (clamp(x, -m, m) - G.cam) * (1 - Math.exp(-5 * dt)); }

/* Vierivä rata: jokainen pallo pidentää rataa puolella näytöllä. Maali liukuu kauemmas ja väliin syntyy uusia ruutuja. */
function extend() {
  if (cfg().facade) { // uusi puolikas korttelia ja sinne seuraava piilotettu pallo
    const a = -G.W / 2 + len() * span(), n = wins.length; G.ext++; addWindows(a, a + span() / 2); const o = orbs.find(o => o.win === -1); if (o) hide(o, wins.slice(n)); return;
  }
  const a = right.goal; G.ext++; right.goal += G.W / 2; addLanes(a, right.goal, 0);
  orbs.forEach((o, i) => { const x = (SPOTS[i] - .5) * G.W; if (o.on && !o.got && !o.lost && !o.t && x < right.goal - .8 && x > G.cam) hang(o, G.lanes.reduce((p, q) => Math.abs(q.x - x) < Math.abs(p.x - x) ? q : p)); });
}
function scroll(dt) {
  const c = cfg(), d = right.goal - right.x0; if (d > 0) { const m = Math.min(d, G.W * .7 * dt); right.x0 += m; right.x1 += m; }
  right.g.position.x = right.x0 - right.base; if (!c.scroll) return;
  const half = G.W / 2, s = (P.x - G.cam) / half; if (s > 0) G.roll = true;
  // Rauhallinen perusvauhti, hieman nopeampi oikeassa reunassa; pysähtyy, kun velho on jäämässä vasempaan reunaan.
  const goal = G.roll ? Q.f * (1.1 + Math.max(0, s - .15) * 4.2) * clamp((s + .68) / .3, 0, 1) : 0;
  G.camV += (goal - G.camV) * (1 - Math.exp(-3 * dt)); G.cam = Math.min(G.cam + G.camV * dt, len() * span() - G.W);
  if (c.facade) { if (s < -.6 && In.l) G.cam = Math.max(0, G.cam - Q.run * dt); return; } // talossa voi palata etsimään taaksepäin
  const edge = G.cam - half - 3; // taakse jääneet ruudut pois
  G.lanes = G.lanes.filter(L => { if (L.x > edge) return true; for (const t of L.list) { world.remove(t.mesh, t.trail); if (t.orb) { t.orb.lost = true; t.orb.t = null; } if (P.on === t) P.on = null; } G.tiles = G.tiles.filter(t => t.L !== L); return false; });
}
/* Pilvi, jolta velho jatkaa vierivällä radalla pudottuaan */
const cloud = { on: false, x0: 0, x1: 0, y: 0, g: new T.Group() };
{ const m = new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#8f86b8', emissiveIntensity: .35 }); [[-.9, 0, .42], [-.35, .08, .56], [.35, .04, .6], [.95, -.02, .4], [0, -.2, .55]].forEach(([x, y, s]) => { const b = new T.Mesh(ballG, m); b.scale.setScalar(s / .3); b.scale.y *= .7; b.position.set(x, y - .42, 0); cloud.g.add(b); }); cloud.g.visible = false; world.add(cloud.g); }
const wallTex = base => canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 16) for (let x = -(y / 16 % 2) * 16; x < w; x += 32) { g.fillStyle = `rgba(${Math.random() < .5 ? '255,255,255' : '0,0,0'},${rnd(.02, .09)})`; g.fillRect(x + 1, y + 1, 30, 14); }
  for (let r = 0; r < 4; r++) for (let c = 0; c < 2; c++) { const x = 30 + c * 112, y = 46 + r * 122, lit = (r + c) % 3 !== 1; g.fillStyle = '#10141d'; g.fillRect(x - 6, y - 6, 88, 80); const q = g.createLinearGradient(0, y, 0, y + 68); q.addColorStop(0, lit ? '#ffe9b0' : '#4a5b74'); q.addColorStop(1, lit ? '#f0a24e' : '#263247'); g.fillStyle = q; g.fillRect(x, y, 76, 68); g.fillStyle = '#10141d'; g.fillRect(x + 35, y, 6, 68); g.fillRect(x, y + 30, 76, 5); g.fillStyle = '#4b566a'; g.fillRect(x - 10, y + 74, 96, 9); }
});
const BRICK = [new T.MeshLambertMaterial({ map: wallTex('#b8503f') }), new T.MeshLambertMaterial({ color: '#f0d8b0' }), new T.MeshLambertMaterial({ color: '#b08f66' })];
const wallM = new T.MeshLambertMaterial({ map: wallTex('#2a3140') }), capM = new T.MeshLambertMaterial({ color: '#8592a8' }), capD = new T.MeshLambertMaterial({ color: '#4a5569' });
const rock = canvasTex(256, 512, (g, w, h) => {
  g.fillStyle = '#3c4a4b'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 150; i++) { const x = rnd(-20, w), y = rnd(0, h), a = rnd(26, 70), b = rnd(16, 40), v = rnd(-12, 22) | 0; g.fillStyle = `rgb(${66 + v},${80 + v},${82 + v})`; g.beginPath(); g.moveTo(x, y + b * .3); g.lineTo(x + a * .3, y); g.lineTo(x + a, y + b * .2); g.lineTo(x + a * .9, y + b); g.lineTo(x + a * .15, y + b * .9); g.fill(); g.strokeStyle = '#263133'; g.lineWidth = 3; g.stroke(); }
  for (let x = 0; x < w; x += 7) { g.fillStyle = `hsl(${rnd(95, 150)},${rnd(22, 36)}%,${rnd(24, 38)}%)`; g.fillRect(x, 0, 8, rnd(16, 90)); }
});
const STONE = [new T.MeshLambertMaterial({ map: rock }), new T.MeshLambertMaterial({ color: '#6f9a6a' }), new T.MeshLambertMaterial({ color: '#3f6348' })];
function roof(r) {
  const [mw, mc, md] = cfg().bg === 'forest' ? STONE : cfg().panes ? BRICK : [wallM, capM, capD], g = new T.Group(); r.g = g; r.base = r.x0; world.add(g); deco.push(g);
  const w = r.x1 - r.x0, cx = (r.x0 + r.x1) / 2, h = Math.max(16, G.H / 2 + r.y + 3), add = (m, sx, sy, sz, x, y, z) => { const b = new T.Mesh(boxG, m); b.scale.set(sx, sy, sz); b.position.set(x, y, z); g.add(b); };
  add(mw, w - .3, h, 2.6, cx + (r === left ? -.15 : .15), r.y - h / 2 - .3, -.3); add(mc, w, .34, 3.2, cx, r.y - .17, -.2); add(md, w - .14, .2, 2.95, cx, r.y - .44, -.25);
}
/* Koko: maailma on aina ruudun levyinen, joten matka on vasemmasta reunasta oikeaan. */
function resize() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return;
  const a = w / h, W = clamp(17 * a, 15, 36), H = W / a, was = G.W, big = Math.abs(W - G.W) > .5 || Math.abs(H - G.H) > .5;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w > 1500 ? 1.5 : 2)); renderer.setSize(w, h, false);
  U.res.value.set(w, h); G.W = W; G.H = H; cam.aspect = a; cam.position.z = H / 2 / Math.tan(15 * Math.PI / 180); cam.updateProjectionMatrix();
  if (big || !left) { build(!!left, was); if (G.state !== 'menu' || !P.on) spawn(); }
}
function spawn() {
  phoenix.root.visible = false;
  let on = left, x = (Math.max(left.x0, -G.W / 2) + left.x1) / 2;
  if (cfg().facade && cfg().scroll) x = Math.max(wx(HS.start), G.cam - G.W * .3);
  else if (cfg().facade) { x = wx(HS.start); G.cam = -Math.max(0, (img.w - G.W) / 2); }
  else if (G.cam > 1) { on = cloud; x = G.cam - G.W * .12; Object.assign(cloud, { on: true, x0: x - 1.2, x1: x + 1.2, y: G.H * .12 }); cloud.g.position.set(x, cloud.y, .1); }
  Object.assign(P, { x, y: on.y, vx: 0, vy: 0, on, face: 1, air: 1, buf: 0, boost: 0, dizzy: 0, from: 0 }); hero.root.scale.setScalar(SIZE * Q.k); hero.root.visible = true;
}

/* Yhden askeleen simulointi */
const GRAV = 29;
const topOf = t => t.y - t.dip, xOf = t => t.L.x + t.dx + Math.sin(G.t * .8 + t.ph) * cfg().sway * .7;
function step(dt) {
  G.t += dt; const c = cfg(), H = G.H; let gust = 1;
  if (c.storm) gust = 1 + .5 * Math.max(0, Math.sin(G.t * .5));
  for (const L of G.lanes) {
    L.list.sort((a, b) => a.y - b.y);
    L.list.forEach((t, i) => {
      if (t.born < 1) t.born = Math.min(1, t.born + dt * 1.6);
      if (t.pane) { if (P.on === t) t.hold = .5; if (t.used) t.a = Math.min(1, t.a + dt * 2.6); } // ikkuna pysyy paikallaan niin kauan kuin velho seisoo laudalla
      if (t.hold > 0) { t.hold -= dt; t.v = 0; t.ph -= dt * .8; if (t.hold <= 0 && !t.pane) t.mesh.material = MATS[t.kind]; } // pallon ruutu odottaa 3 s
      else rhythm(t, L.base * gust, c.stop, dt);
      const under = L.list[i - 1]; let v = t.v; if (under && t.y - under.y < (c.panes ? 4 : 3.1)) v = Math.min(v, under.ev * .9);
      t.ev = v; // todellinen vauhti: pysähtynyt ruutu pysäyttää myös yläpuolelleen jonoon jääneet
      t.y -= v * dt; t.dip += ((P.on === t ? .12 : 0) - t.dip) * 12 * dt;
      if (t.broke > 0 && t.broke < 9) { t.broke -= dt; if (t.broke <= 0) { t.broke = 9; t.mesh.visible = t.trail.visible = false; burst(xOf(t), t.y - t.h / 2, 22, ['#fff2f6', '#ff5c98', '#e8b9ca'], 5); Sound.crack(); if (P.on === t) P.on = null; } }
    });
    const f = L.list[0], top = L.list[L.list.length - 1];
    // Pudonnut ikkuna palaa ylös vasta, kun jonossa on tilaa. Sen pallo siirtyy ikkunaan, joka on tulossa näkyviin seuraavana.
    if (c.panes && f.orb && f.y < -H / 2 - .4) { const n = L.list.find(t => t.y > H / 2 && !t.used && !t.orb); if (n) { n.orb = f.orb; n.orb.t = n; f.orb = null; } }
    if (f.y < -H / 2 - 2.2 && !(c.panes && top !== f && top.y > H / 2 + c.gap)) { if (P.on === f) P.on = null; f.y = Math.max(L.list[L.list.length - 1].y + c.gap * rnd(.92, 1.1), H / 2 + 2.4); dress(f); f.v = L.base; }
  }
  for (const w of wins) if (w.l && w.a < 1) w.a = Math.min(1, w.a + dt * 2.6);
  if (G.state === 'fly') flying(dt);
  if (G.state !== 'play') return;
  G.time += dt; scroll(dt);
  if (Math.ceil(limit() - G.time) !== secs) { zx(); if (secs <= 10 && secs > 0) Sound.tick(); }
  if (G.time >= limit()) { die('time'); return; }
  P.dizzy = Math.max(0, P.dizzy - dt);
  const flip = P.dizzy > 0 && !P.on ? -1 : 1, ax = (In.r - In.l) * flip, k = P.on ? 14 : 8; // pökertynyt velho hyppää päinvastaiseen suuntaan
  P.vx += (ax * Q.run - P.vx) * (1 - Math.exp(-k * dt)); if (ax) P.face = ax;
  P.buf -= dt; P.coy = P.on ? .11 : P.coy - dt;
  if (P.on && P.on.L) { const nx = xOf(P.on); P.x += nx - (P.on.px ?? nx); }
  for (const t of G.tiles) t.px = xOf(t);
  if (P.buf > 0) {
    if (P.coy > 0) { P.vy = Q.jump; P.on = null; if (P.dizzy > 0) P.vx = -P.vx; P.coy = P.buf = 0; Sound.jump(); burst(P.x, P.y, 6, WET, 2.5); }
    else if (P.air > 0) { P.vy = Q.jump * .88; P.air = 0; P.buf = 0; hero.flap(); Sound.flap(); burst(P.x, P.y + .6, 10, RAINBOW, 3); }
  }
  if (!In.j && P.vy > 6 * Q.f && !P.boost) P.vy -= 40 * Q.f * dt; // lyhyt painallus = matala hyppy
  const py = P.y; P.x += P.vx * dt;
  if (!P.on && cloud.on) { cloud.on = false; for (let i = 0; i < 12; i++) puff(cloud.g.position.x + rnd(-1.1, 1.1), cloud.y - .3, '#ffffff', rnd(.7, 1.3), rnd(.6, 1.1), .6); }
  if (P.on) {
    const o = P.on; P.y = o.L ? topOf(o) : o.y; P.vy = 0;
    const [a, b] = o.L ? [xOf(o) - o.w / 2, xOf(o) + o.w / 2] : [o.x0, o.x1]; if (P.x < a - .3 * Q.k || P.x > b + .3 * Q.k) P.on = null;
  } else {
    P.vy = Math.max(-17 * Q.f, P.vy - GRAV * Q.f * dt); if (P.vy < 0) P.boost = 0; P.y += P.vy * dt;
    for (const r of [left, right]) if (P.x > r.x0 - .3 && P.x < r.x1 + .3) {
      if (P.vy <= 0 && py >= r.y - .02 && P.y <= r.y) { touch(r, r.y); break; }
      if (P.y < r.y - .05 && py < r.y) { P.x = r === left ? r.x1 + .3 : r.x0 - .3; P.vx = 0; }
    }
    if (!P.on) for (const w of wins) if (P.vy <= 0 && py >= w.y - .02 && P.y <= w.y && P.x > w.x0 - .25 * Q.k && P.x < w.x1 + .25 * Q.k) { touch(w, w.y); break; }
    if (!P.on) for (const t of G.tiles) { if (t.broke === 9) continue; const y = topOf(t); if (P.vy <= 0 && py >= y - .06 && P.y <= y && Math.abs(P.x - xOf(t)) < t.w / 2 + .3) { touch(t, y); break; } }
  }
  if (c.facade) { const m = img.w / 2 - .5; if (c.scroll) P.x = clamp(P.x, G.cam - G.W / 2 + .5, G.cam + G.W / 2 - .5); else { P.x = clamp(P.x, -m, m); follow(dt, P.x); } if (P.y > H / 2 - 1.4 * Q.k) { P.y = H / 2 - 1.4 * Q.k; P.vy = Math.min(P.vy, 0); } return; }
  P.x = clamp(P.x, G.cam - G.W / 2 + .5, G.cam + G.W / 2 - .5); if (P.y > H / 2 - 1.2) { P.y = H / 2 - 1.2; P.vy = Math.min(P.vy, 0); }
  for (const o of orbs) if (o.t) seat(o);
  if (!c.panes) for (const o of orbs) if (o.t && Math.abs(P.x - o.x) < .8 && Math.abs(P.y + .85 - o.y) < 1.2) collect(o);
  if (P.on === right && ready() && P.x > right.x0 + .35) win();
  else if (P.y < -H / 2 - 1.6) die();
}
function collect(o) {
  const t = o.t; o.got = true; t.orb = null; o.t = null; if (!t.pane) { t.hold = 3; t.mesh.material = MATS.hold; } G.score += 100; Sound.orb(found()); burst(o.x, o.y, 22, ['#ffffff', '#e6dcff', '#a45cff', '#f7b52c'], 5); hud();
  if (cfg().scroll) { extend(); if (found() === total()) Sound.ready(); say(found() === total() ? 'Full trail unlocked!' : 'The trail grows!', 1.3); }
  else if (found() === total()) { G.score += 300; hud(); say('All crystal balls! +300', 1.7); Sound.ready(); }
}
function touch(o, y) {
  P.y = y; P.on = o; P.air = 1; hero.landed(); burst(P.x, y, 7, WET, 2.4);
  if (cfg().facade && !o.sill) { // katu: seuraus riippuu kerroksesta, josta velho putosi
    const n = P.from; P.from = 0; P.vy = 0; if (n > 2) die('fall'); else if (n > 0) { P.dizzy = 10; Sound.dizzy(); say('Dizzy! Jumps go the wrong way', 2); } return;
  }
  if (o.sill) { P.from = 6 - o.r; P.vy = 0; if (!openWindow(o)) Sound.land(); return; }
  if (!o.L) { P.vy = 0; return; }
  if (o.pane) { P.vy = 0; if (o.used) Sound.land(); else openPane(o); return; }
  if (!o.used) { o.used = true; G.score += 10; }
  if (o.kind === 'spring') { P.on = null; P.vy = 19.5; P.boost = 1; o.dip = .4; Sound.spring(); burst(P.x, y, 16, RAINBOW, 5); return; }
  P.vy = 0; Sound.land(); if (o.kind === 'crack' && !o.broke) o.broke = 1.1;
}

/* Pelin kulku */
const END = 3; let hint = '', wait = 0, next = null, sayT = 0;
const later = (s, f) => { wait = s; next = f; };
function say(s, d = 1.7) { $('say').firstElementChild.innerHTML = s; $('say').classList.add('on'); $('say').classList.toggle('hint', s.length > 30); sayT = d; }
function die(why) {
  G.lives--; hud(); Sound.fall(); burst(P.x, Math.max(P.y, -G.H / 2 + .2), 34, WET.concat('#ffc21f'), 9); P.dizzy = 0; if (why === 'time') say("Time's up!", 1.6); hero.root.visible = false; G.state = 'dead';
  later(1, () => { if (G.lives > 0) { if (why === 'time') begin(); else { spawn(); G.state = 'play'; hud(); } } else { G.state = 'over'; Sound.over(); save(); card(why === 'time' ? "Time's up" : why === 'fall' ? 'A long way down' : 'Washed away', `You reached level ${G.lvl + 1} with ${G.score} points. Your best is ${best}.`, 'Retry level', true); } });
}
function win(how) {
  // Läpäisytapa tai radan pituus antaa bonuksen, ja jokainen jäljellä oleva sekunti kaksi pistettä.
  const bonus = (how ? { row: 800, all: 600, phoenix: 1000, balls: 1200 }[how] : cfg().scroll ? Math.round(len() * 400) : 0) + 2 * Math.floor(Math.max(0, limit() - G.time)); G.score += 200 + bonus; G.state = 'win'; P.vx = 0; hud(); save(); Sound.win();
  if (how !== 'phoenix') Sound.steam();
  say(how ? { row: 'Full row!', all: 'Sixteen windows!', phoenix: 'Phoenix flight!', balls: 'All six crystal balls!' }[how] : cfg().scroll ? `Trail bonus ${Math.round(len() * 400)}` : 'Made it!', 1.9);
  hint = ''; later(END, () => { G.lvl++; if (G.lvl === LEVELS.length) { G.state = 'done'; card('The rain has stopped', `The wizard crossed the whole city with ${G.score} points. Your best is ${best}. You can keep going into endless rain.`, 'Keep going', true); } else begin(); });
}
function begin() { build(); Sound.music(cfg().music || ''); Sound.rain(cfg().bg !== 'house' && !cfg().panes); U.flash.value = .7; spawn(); G.time = 0; P.dizzy = 0; G.state = 'play'; hud(); say(title()); hint = cfg().facade && cfg().scroll ? 'Find 6 crystal balls, open 11 windows on one row, or wake the phoenix.' : cfg().facade ? 'Open 16 windows or one full row. One of them hides magic. Mind the fall!' : cfg().panes ? 'Land on a sill to stop the window. Some hide crystal balls.' : ''; document.activeElement?.blur?.(); }
function save() { if (G.score > best) { best = G.score; try { localStorage.setItem('wizard-adventures.best', best); } catch (e) {} } }
/* Pistelaskuri ZX Spectrumin 8x8-merkeillä ja väreillä */
const ZX = { 0: '003C464A52623C00', 1: '0018280808083E00', 2: '003C42023C407E00', 3: '003C420C02423C00', 4: '00081828487E0800', 5: '007E407C02423C00', 6: '003C407C42423C00', 7: '007E020408101000', 8: '003C423C42423C00', 9: '003C42423E023C00',
  S: '003C403C02423C00', C: '003C424040423C00', O: '003C424242423C00', R: '007C42427C444200', E: '007E407C40407E00', H: '0042427E42424200', I: '003E080808083E00', T: '00FE101010101000', M: '0042665A42424200', ':': '0000001000001000' };
let shown = 0, secs = 0;
function zx() {
  const c = $('score'), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 108, 32);
  const put = (s, x, y, ink) => { g.fillStyle = ink; [...s].forEach((ch, i) => { const b = ZX[ch]; if (b) for (let r = 0; r < 8; r++) { const v = parseInt(b.substr(r * 2, 2), 16); for (let k = 0; k < 8; k++) if (v >> 7 - k & 1) g.fillRect(x + i * 8 + k, y + r, 1, 1); } }); };
  const n = v => String(Math.min(999999, v | 0)).padStart(6, '0');
  put('SCORE', 6, 2, '#00ffff'); put(n(shown), 54, 2, shown < G.score ? '#ffff00' : '#ffffff'); put('HI', 30, 12, '#ff00ff'); put(n(Math.max(best, shown)), 54, 12, '#00ff00');
  const t = Math.max(0, Math.ceil(limit() - G.time)), low = t <= 20; put('TIME', 14, 22, '#ffff00'); put(`${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`, 54, 22, low ? (t % 2 ? '#ff0000' : '#ffffff') : '#ffffff'); secs = t;
  c.setAttribute('aria-label', `Score ${G.score}, best ${Math.max(best, G.score)}`);
}
const title = () => `<b>${G.lvl + 1}</b> ${cfg().name}`;
function hud() {
  $('lvl').innerHTML = title(); zx();
  $('lives').innerHTML = [0, 1, 2].map(i => `<i class="${i < G.lives ? '' : 'off'}"></i>`).join(''); $('lives').setAttribute('aria-label', `${G.lives} lives`);
  $('orbs').classList.toggle('win', !!cfg().facade);
  if (cfg().facade && cfg().scroll) { $('orbs').innerHTML = orbs.map((o, i) => `<i class="${i < found() ? 'got' : ''}"></i>`).join('') + `<em><u>${bestRow()}</u>/${ROW} <s>row</s></em>`; $('orbs').setAttribute('aria-label', `${found()} of 6 crystal balls, best row ${bestRow()} of ${ROW}`); }
  else if (cfg().facade) { $('orbs').innerHTML = `<span><u>${opened.length}</u>/${NEED} <s>windows</s></span><span><u>${bestRow()}</u>/11 <s>row</s></span>`; $('orbs').setAttribute('aria-label', `${opened.length} of ${NEED} windows open, best row ${bestRow()} of 11`); }
  else { $('orbs').innerHTML = orbs.slice(0, total()).map((o, i) => `<i class="${i < found() ? 'got' : ''}"></i>`).join(''); $('orbs').setAttribute('aria-label', `${found()} of ${total()} crystal balls`); }
  $('touch').classList.toggle('on', G.state === 'play' || G.state === 'dead' || G.state === 'win');
}
const KEYS = () => document.body.classList.contains('touch') ? 'Move with the arrows on the left and jump on the right. Tap jump again in the air to use your magic wings.' : 'Move with the arrow keys or A and D. Jump with space, and press it again in the air to use your magic wings. P pauses.';
function card(h, p, go, alt) { $('ttl').textContent = h; $('txt').textContent = p; $('go').textContent = go; $('alt').hidden = !alt; $('keys').textContent = KEYS(); $('keys').hidden = G.state === 'over' || G.state === 'done'; $('panel').hidden = false; $('hud').hidden = G.state === 'menu'; hud(); $('go').focus({ preventScroll: true }); }
function pause() { if (G.state !== 'play') return; G.state = 'pause'; Sound.sleep(true); card('Paused', 'The rain is waiting for you.', 'Continue', true); }
function press(again) {
  Title.hide();
  Sound.start(); Sound.sleep(false); $('panel').hidden = $('hud').hidden = false; $('panel').hidden = true; In.l = In.r = In.j = 0;
  if (G.state === 'pause' && !again) { G.state = 'play'; hud(); document.activeElement?.blur?.(); return; }
  next = null;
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
const lerpC = (u, hex, k) => u.value.lerp(tint.set(hex), k); let first = true, bolt = 6, puffT = 0;
function draw(dt) {
  const c = cfg(), k = first ? 1 : 1 - Math.exp(-1.6 * dt); first = false;
  lerpC(U.lo, c.lo, k); lerpC(U.hi, c.hi, k); lerpC(U.win, c.win, k); U.night.value += (c.night - U.night.value) * k;
  U.t.value += dt * (calm ? .35 : 1);
  U.flash.value *= Math.exp(-7 * dt); if (c.storm && G.state === 'play' && (bolt -= dt) < 0) { bolt = rnd(5, 11); U.flash.value = calm ? .12 : .5; Sound.thunder(); }
  const cx = calm ? 0 : (P.x - G.cam) / G.W; U.shift.value += (cx - U.shift.value) * (1 - Math.exp(-2 * dt)); cam.position.x = G.cam + U.shift.value * .9; U.scroll.value = G.cam / G.W * .36; cam.position.y = .7; if (cfg().facade) { cam.position.set(G.cam, 0, cam.position.z); cam.rotation.set(0, 0, 0); U.fit.value.set(G.W / img.w, G.H / img.h, (G.cam - img.x) / img.w, img.y / img.h); } else cam.lookAt(G.cam + U.shift.value * .25, 0, 0);
  hemi.intensity = .62 - .12 * U.night.value; sun.intensity = .5 - .08 * U.night.value;

  for (const t of G.tiles) if (t.pane) { const x = xOf(t), y = topOf(t), e = 1 - Math.pow(1 - t.a, 3), p = t.pane; t.mesh.position.set(x, y, 0); t.trail.position.set(x, y, -1); t.mesh.scale.setScalar(t.born + .001); p.l.rotation.y = -e * 2; p.r.rotation.y = e * 2; p.room.visible = p.glow.visible = t.a > 0; }
  for (const t of G.tiles) if (!t.pane) { const x = xOf(t), y = topOf(t), sh = t.broke > 0 && t.broke < 9 ? rnd(-.05, .05) : 0; t.mesh.position.set(x + sh, y - t.h / 2, -.1); t.trail.position.set(x, y - .1, -.8); if (t.born < 1) t.mesh.scale.set(t.w * t.born + .01, t.h * t.born + .01, t.w * .8); else if (t.mesh.scale.x !== t.w) t.mesh.scale.set(t.w, t.h, t.w * .8); }
  orbs.forEach((o, i) => { if (o.show > 0) { o.show -= dt; o.y += dt * 1.1 * Q.f; } o.m.visible = !!o.t && !o.t.pane || o.show > 0; o.m.scale.setScalar(o.show > 0 ? Q.f * .9 * Math.min(1, o.show * 3) : 1); if (o.t) seat(o); o.m.position.set(o.x, o.y, o.show > 0 ? .9 : .15); o.ball.rotation.y = G.t * .7 + i; });
  for (const w of wins) if (w.l) { const e = 1 - Math.pow(1 - w.a, 3); w.l.rotation.y = -e * 2; w.rr.rotation.y = e * 2; }
  drawHints();
  cloud.g.visible = cloud.on;
  const M = G.H * .62, DW = G.W + 4; let moving = G.state !== 'pause';
  drips.forEach((d, i) => {
    if (moving) { rhythm(d, d.base, .7, dt); d.y -= d.v * dt; if (d.y < -M) { d.y = M; d.x = rnd(0, DW); } }
    dummy.rotation.set(0, 0, 0); dummy.position.set(((d.x - G.cam * .55) % DW + DW) % DW - DW / 2 + G.cam, d.y, d.z); dummy.scale.set(d.s, d.s, .05); dummy.updateMatrix(); dripM.setMatrixAt(i, dummy.matrix);
    dummy.position.y += d.s / 2; dummy.scale.set(d.s * .9, d.len, 1); dummy.updateMatrix(); dripT.setMatrixAt(i, dummy.matrix);
  });
  dripM.instanceMatrix.needsUpdate = dripT.instanceMatrix.needsUpdate = true;
  puffs.forEach((p, i) => { if (p.l > 0 && moving) { p.l -= dt; p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } const s = p.l > 0 ? p.s * Math.min(1, p.l * 3) : 0; dummy.position.set(p.x || 0, p.y || 0, p.z || 0); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(s || 1e-5); dummy.updateMatrix(); puffM.setMatrixAt(i, dummy.matrix); });
  puffM.instanceMatrix.needsUpdate = true;

  if (moving) hero.update(dt, { vx: P.vx * 7.2 / Q.run, vy: P.on ? 0 : P.vy * 14.6 / Q.jump, ground: !!P.on, face: P.face, cheer: G.state === 'win' || G.state === 'done', menu: G.state === 'menu', dizzy: G.state === 'play' ? P.dizzy : 0 });
  P.z += ((P.on || P.vy < 0 ? .25 : 1.35) - P.z) * (1 - Math.exp(-14 * dt)); // nousussa hahmo kaartaa ruutujen editse
  // Tason lopussa velho hajoaa pikseleiksi ja kohoaa höyrynä ilmaan; jo ennen sitä katto höyryää merkkinä maalista.
  const q = G.state === 'win' ? clamp((END - wait - .55) / 1.35, 0, 1) : 0; hero.fade(q);
  if (moving) {
    puffT -= dt;
    if (puffT < 0) {
      if (G.state === 'win' && hero.root.visible && wait > .9 && wait < END - .3) { puffT = .03; puff(P.x + rnd(-.45, .45), P.y + rnd(.1, 1.2) + q * 1.4, ['#ffffff', '#efe6ff', '#cfa8ff'][Math.random() * 3 | 0], rnd(.8, 1.7), rnd(1, 1.8), 2.6); }
      else if (G.state === 'play' && ready()) { puffT = .16; puff(rnd(right.x0 + .3, right.x1 - 2.2), right.y + .1, ['#ffffff', '#cfa8ff'][Math.random() * 2 | 0], rnd(.6, 1.1), rnd(1, 1.7), 1.2); }
      else puffT = .05;
    }
  }
  for (const p of steam) { p.m.visible = p.l > 0; if (p.l <= 0) continue; if (moving) { p.l -= dt; p.y += p.up * dt; p.x += (p.vx + Math.sin(p.ph + p.l * 3) * .5) * dt; } const k = clamp(p.l / p.max, 0, 1); p.m.position.set(p.x, p.y, 1.2); p.m.scale.setScalar(p.size * (1.9 - k)); p.m.material.opacity = p.a * Math.min(1, (1 - k) * 6) * k; }
  if (q > 0) { hero.root.scale.set(SIZE * Q.k * (1 - q * .3), SIZE * Q.k * (1 + q * .7), SIZE * Q.k * (1 - q * .3)); hero.root.position.set(P.x + Math.sin(q * 7) * .12 * q, P.y + q * q * 1.9, P.z); }
  else hero.root.position.set(P.x, P.y, P.z);
  shadow.visible = !!P.on && hero.root.visible && q < .05; shadow.position.set(P.x, P.y + .015, P.z); shadow.scale.setScalar(Q.k);
  renderer.render(scene, cam);
}
let last = 0, acc = 0;
function tick(dt) {
  if (G.state !== 'pause') { acc += dt; while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; } }
  if (next && G.state !== 'pause' && (wait -= dt) <= 0) { const f = next; next = null; f(); }
  if (shown !== G.score) { shown = shown > G.score ? G.score : Math.min(G.score, shown + 5); zx(); }
  if (sayT > 0 && (sayT -= dt) <= 0) { $('say').classList.remove('on'); if (hint && G.state === 'play') { say(hint, 4); hint = ''; } }
}
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; tick(dt); draw(dt); }

addEventListener('resize', resize); resize(); spawn();
Title.show(() => { // ensimmäinen painallus antaa selaimelle luvan soittaa ääntä
  Sound.start(); Sound.sleep(false); Sound.music(cfg().music || '');
  card('How to play', $('txt').textContent, 'Play', false); if (best) $('keys').textContent += ` Your best: ${best}.`;
});
window.claude?.hot?.snapshot?.(() => ({ lvl: G.lvl, score: G.score, lives: G.lives, on: G.state !== 'menu' }));
const wake = d => { if (d && d.on && d.lives > 0) { Title.hide(); G.lvl = d.lvl; G.score = d.score; G.lives = d.lives; build(); spawn(); G.state = 'pause'; card('Paused', 'The game was updated. Carry on from the same level.', 'Continue', true); } };
window.claude?.hot?.ready ? window.claude.hot.ready(wake) : wake(window.claude?.hot?.data);
window.wizardGame = { phx: phoenix.root, G, P, In, tick, draw, jump, cam, xOf, topOf, press, LEVELS, orbs, wins, Q, wx, wy, get opened() { return opened; }, get magic() { return magic; }, set magic(v) { magic = v; }, get right() { return right; } };
requestAnimationFrame(loop);
}
