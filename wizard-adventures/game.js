{
const $ = id => document.getElementById(id), T = THREE, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* Tasot. v = valumisnopeus, w = ruudun leveys, gap = pystyväli, stop = pysähdyksen todennäköisyys,
   crack/spring = erikoisruutujen osuus, sway = sivuttaisliike. scroll = vierivä rata, facade = talon ikkunalaudat, panes = putoavat ikkunat. lo/hi/win = kuvan varjot, valot ja ikkunat. */
const M1 = 'music-1.mp3', M2 = 'music-2.mp3', M3 = 'music-3.mp3';
// Revontulien värit: horisontti, zeniitti ja neljä verhoa
const BLUE = ['#dbf2ff', '#66adf2', '#5999fa', '#bdf7ff', '#427aeb', '#9edbff'], SUNSET = ['#ffe3b8', '#e8799a', '#ff9d6b', '#fff0c4', '#b45cc0', '#ffc09a'], NORTH = ['#17324f', '#0b1233', '#2fd49a', '#8dffc9', '#2a6fd0', '#7a5cf0'], VIOLET = ['#efe4ff', '#9a86ee', '#7d5cf0', '#f6d8ff', '#5f8df5', '#d3b4ff'], WATER = ['#0f6f9e', '#1fb5b8', '#0e5fae', '#5ff0dc', '#1590c8', '#36d6c8'], EMBER = ['#5a2440', '#1c1034', '#ff7a3c', '#ffcf6b', '#c42f63', '#ff9a5c'];
const LEVELS = [
  { music: 'music-1.mp3', name: 'Morning rain',   v: 1.25, w: 1.2,  gap: 4.0, stop: .6,  crack: 0,   spring: .05, sway: 0,   lo: '#59606e', hi: '#eef0f6', win: '#fff1d8', night: 0 },
  { music: 'music-1.mp3', name: 'Misty forest',v: 1.45, w: 1.17, gap: 4.1, stop: .55, crack: 0,   spring: .12, sway: 0,   scroll: 1, orbs: 6, bg: 'forest', lo: '#4d6677', hi: '#dff0f5', win: '#ffe6b8', night: .15 },
  { music: 'music-2.mp3', name: 'Sixteen windows', facade: 1, orbs: 0, gems: 3, bg: 'house',v: 1.6,  w: 1.14, gap: 4.2, stop: .5,  crack: .25, spring: .1,  sway: 0,   lo: '#5d5570', hi: '#f7dfe6', win: '#ffd9a0', night: .3 },
  { music: 'music-3.mp3', name: 'Rainy street', facade: 1, scroll: 1, orbs: 6, bg: 'row', v: 1.9, w: 1.1, gap: 4.3, stop: .42, crack: 0, spring: 0, sway: 0, lo: '#43366e', hi: '#d2b6ea', win: '#ff9ccb', night: 0 },
  { music: 'music-2.mp3', name: 'Aurora windows', panes: 1, scroll: 1, orbs: 6, bg: 'aurora', v: 1.05, w: 1.7, gap: 4.9, stop: .4, crack: 0, spring: 0, sway: 0, lo: '#3d5470', hi: '#c9d6f2', win: '#ffd08a', night: 0 },
  { music: M1, name: 'Stone river', river: 1, orbs: 0, balls: 2, bg: 'river', pal: WATER, fish: 30, step: [1.5, 3], v: 1, w: 1, gap: 4, stop: 0, crack: 0, spring: 0, sway: 0, night: 0, tip: 'Crystal balls move if you wait 3 seconds on a stone. Every tenth fish is magic.' },
  // river = joki, jonka kivillä hypitään: fish = kalojen määrä, rocks = taivaalta putoavat lohkareet, sink = kivi vajoaa jalkojen alla (yks/s), step = kivien välit.
  // Tasot 10–24. up = kuljettimet nousevat, mix = joka toinen kaista nousee, ghost = vilkkuvat ruudut, hex = pökerryttävät ruudut ja ikkunat, bounce = kaikki ruudut pomputtavat,
  // phx = feeniks, wind = tuuli, shut = ikkunat sulkeutuvat (s), need = ikkunoiden määrä, dim/light = pimeys, still/freeze = mikä pysäyttää ruudut, tip = tason sääntö pelaajalle.
  { music: M3, name: 'Rockfall rapids', river: 1, scroll: 1, orbs: 0, balls: 2, bg: 'river', pal: WATER, dim: '#ffe9d2', fish: 60, rocks: 6, step: [2, 4.4], v: 1, w: 1, gap: 4, stop: 0, crack: 0, spring: 0, sway: 0, night: 0, tip: 'Each fish makes the river longer. Dodge the falling rocks!' },
  { music: M2, name: 'Sinking stones', river: 1, scroll: 1, orbs: 0, balls: 2, bg: 'pixel', pal: WATER, fish: 60, sink: .6, step: [1.8, 4], v: 1, w: 1, gap: 4, stop: 0, crack: 0, spring: 0, sway: 0, night: 0, tip: 'These stones sink under your feet. Keep moving!' },
  // climb = kiipeäminen: talon katolta blokkeja, tikkaita ja pomppublokkeja pitkin ylös taivaalle.
  { music: M2, name: 'Sky ladders', facade: 1, climb: 1, orbs: 0, bg: 'house', v: .8, w: 1, gap: 3.3, stop: .5, crack: .1, spring: .06, sway: 0, lo: '#5d5570', hi: '#f7dfe6', win: '#ffd9a0', night: .3, tip: 'Climb the house, then the sky. Hold jump on a ladder to climb it.' },
  { music: M3, name: 'Rubber rain', bounce: 1, scroll: 1, orbs: 6, v: 1.4, w: 1.35, gap: 4.4, stop: .5, crack: 0, spring: 0, sway: .3, lo: '#4a1f6b', hi: '#ffb3e6', win: '#8ff5ff', night: .5, tip: 'Every tile bounces. Hold jump to fly higher.' },
  { music: M2, name: 'Window lifts', panes: 1, mix: 1, phx: 1, scroll: 1, orbs: 6, bg: 'aurora', pal: SUNSET, v: 1.2, w: 1.7, gap: 4.9, stop: .3, crack: 0, spring: 0, sway: 0, night: 0, tip: 'Some windows rise, some fall. A golden glint hides the phoenix.' },
  { music: M3, name: 'Spellbound storm', hex: .17, wind: 4.5, v: 1.9, w: 1.15, gap: 4.1, stop: .4, crack: .15, spring: .12, sway: .4, lo: '#2b2350', hi: '#b9b4e8', win: '#d6a8ff', night: 1, storm: 1, tip: 'Violet spirals make you dizzy. Mind the wind.' },
  { music: M1, name: 'Standstill', still: 1, scroll: 1, orbs: 6, v: 3.4, w: 1.15, gap: 4.1, stop: .1, crack: 0, spring: .1, sway: 0, lo: '#3c4a78', hi: '#e6f0ff', win: '#cfe4ff', night: .4, tip: 'Time moves only when you move.' },
  { music: M2, name: 'Northern lights', panes: .5, scroll: 1, orbs: 6, bg: 'aurora', pal: NORTH, v: 1.5, w: 1.25, gap: 4.3, stop: .4, crack: 0, spring: .15, sway: 0, night: .6, light: .85, tip: 'Tiles and windows share the sky. Windows wait for you, tiles do not.' },
  { music: M1, name: 'Brittle woods', freeze: 'flap', scroll: 1, orbs: 6, bg: 'forest', v: 2.3, w: 1.25, gap: 3.9, stop: .3, crack: .8, spring: .08, sway: 0, night: .1, lo: '#4d6677', hi: '#dff0f5', win: '#ffe6b8', dim: '#ffcf9a', tip: 'Tiles crumble. Your wings stop time for a moment.' },
  { music: M3, name: 'Hexed street', facade: 1, scroll: 1, orbs: 6, bg: 'row', hex: .16, v: 1, w: 1, gap: 4, stop: 0, crack: 0, spring: 0, sway: 0, night: .5, dim: '#a58be0', light: .85, tip: 'Some windows are hexed. Find 6 balls, 11 on a row, or the phoenix.' },
  { music: M2, name: 'Drafty windows', panes: 1, need: 12, wind: 5.5, bg: 'aurora', pal: VIOLET, v: 1.3, w: 1.7, gap: 4.7, stop: .3, crack: 0, spring: 0, sway: .35, night: 0, tip: 'Open 12 windows in the wind, or cross to the far side.' },
  { music: M1, name: 'Freeze frame', freeze: 'land', bg: 'house', v: 5, w: 1.2, gap: 4, stop: .05, crack: .12, spring: .1, sway: 0, night: .3, dim: '#6f7fae', tip: 'A downpour! Each landing freezes it for a heartbeat.' },
  { music: M3, name: 'Paternoster', mix: 1, phx: 1, scroll: 1, orbs: 6, lo: '#1f4a4a', hi: '#d8ffe9', win: '#fff3a8', night: .2, v: 2, w: 1.2, gap: 4, stop: .3, crack: .1, spring: .15, sway: 0, tip: 'Every other lane goes up. The burning tile calls the phoenix.' },
  { music: M2, name: 'Lights out', facade: 1, orbs: 0, gems: 3, bg: 'row', shut: 15, need: 12, hex: .1, v: 1, w: 1, gap: 4, stop: 0, crack: 0, spring: 0, sway: 0, night: 1, dim: '#38407a', light: .5, tip: 'Keep 12 windows lit at once, or fill 11 on one row.' },
  { music: M3, name: 'Pinball sky', bounce: 1, scroll: 1, orbs: 6, up: 1, ghost: .3, bg: 'aurora', pal: SUNSET, v: 1.5, w: 1.4, gap: 4.1, stop: .4, crack: 0, spring: 0, sway: .5, night: 0, tip: 'Everything bounces, rises and blinks.' },
  { music: M2, name: 'Phoenix nest', panes: 1, phx: 1, hex: .2, wind: 4, scroll: 1, orbs: 6, bg: 'aurora', pal: EMBER, v: 1.8, w: 1.7, gap: 4.8, stop: .25, crack: 0, spring: 0, sway: .3, night: .7, light: .85, tip: 'Hexed windows, hot wind, and a phoenix somewhere.' },
  { music: M1, name: 'Blackout', storm: 1, scroll: 1, orbs: 6, v: 1.8, w: 1.25, gap: 3.9, stop: .45, crack: .12, spring: .1, hex: .06, sway: 0, lo: '#101828', hi: '#7f95b8', win: '#ffd070', night: 1, dim: '#4a5268', light: .16, tip: 'Only your staff and the lightning give light.' },
  { music: M3, name: 'The last crossing', panes: .35, mix: 1, phx: 1, ghost: .15, hex: .08, wind: 3, scroll: 1, orbs: 6, bg: 'aurora', pal: NORTH, v: 2, w: 1.25, gap: 4.1, stop: .3, crack: .12, spring: .15, sway: .2, night: .6, light: .9, tip: 'Everything you have learned, all at once.' }
];
let beyond = {}; // tason 24 jälkeen tasot 7–24 kiertävät yhä nopeampina
/* Luvut ja hohdot: jokaisen tason kristallipalloilla on oma värinsä [sisä, ulko]. Tasolta pääsee eteenpäin vasta yhden pallon jälkeen ja luvusta seuraavaan, kun kaikki luvun hohdot on kerätty. */
const CHAPTERS = [{ a: 0, b: 24, name: 'Jumping adventure' }], // luku 2 (tasot 25–) on omassa tiedostossaan chapter2.html
  V = '#9b4dff', Y = '#ffd91f', GR = '#2fe05a', TQ = '#19e3e0', PI = '#ff4fb4', RE = '#ff3328', OR = '#ff8f1a', BL = '#2b49ff', WH = '#ffffff';
const GLOW = [[V], [Y], [GR], [TQ], [PI], [RE], [OR], [BL], [WH], [Y, RE], [PI, V], [TQ, BL], [WH, GR], [WH, RE], [GR, Y], [Y, BL], [RE, PI], [TQ, GR], [OR, V], [WH, BL], [PI, TQ], [RE, V], [Y, PI], [WH, V]].map(([a, b]) => [a, b || a]);
const glow = i => GLOW[i % GLOW.length], chapter = i => CHAPTERS.find(c => i >= c.a && i < c.b), owned = new Set();
const missing = i => { const c = chapter(i); return c ? Array.from({ length: c.b - c.a }, (_, k) => c.a + k).filter(k => !owned.has(k)) : []; };
const levelAt = i => i < LEVELS.length ? LEVELS[i] : beyond.i === i ? beyond.c : (beyond = { i, c: (l => ({ ...l, v: l.v * (1.15 + (i - LEVELS.length) * .015) }))(LEVELS[6 + (i - LEVELS.length) % 18]) }).c;

const limit = () => G.lvl < 12 ? 180 - 10 * G.lvl : Math.max(60, 120 - 5 * (G.lvl - 12)); // aikaraja: 3 min, sitten 10 s vähemmän joka tasolla; tasosta 13 alkaen 2 min ja 5 s vähemmän

/* Näyttämö */
let renderer;
try { renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('txt').textContent = 'This game needs WebGL. Try another browser or turn on hardware acceleration.'; $('go').hidden = true; throw e; }
const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 1, 200), bg = City.backdrop(renderer), U = bg.u;
scene.add(bg.mesh);
const hemi = new T.HemisphereLight('#ffffff', '#6a7590', .75), sun = new T.DirectionalLight('#ffffff', .6);
sun.position.set(-5, 9, 10); const lamp = new T.PointLight('#ffe0a0', 0, 9, 1.4); scene.add(hemi, sun, lamp);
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
FACES.dizzy = [face('#b77bff', '#5a1fb0', g => { g.strokeStyle = '#f6eaff'; g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); for (let i = 0; i < 70; i++) { const a = i * .23, q = 3 + i * .6; g.lineTo(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); } g.stroke(); }), '#d9b8ff'];
FACES.fire = [face('#ff9a2e', '#d42a1c', g => { for (const [col, k] of [['#ffd23e', 1], ['#fff6c8', .55]]) { g.fillStyle = col; g.beginPath(); g.moveTo(64, 108); g.bezierCurveTo(64 - 58 * k, 108, 64 - 40 * k, 62, 64 - 8 * k, 108 - 92 * k); g.bezierCurveTo(64 + 4 * k, 108 - 56 * k, 64 + 58 * k, 70, 64, 108); g.fill(); } }), '#ffd23e'];
FACES.ghost0 = FACES.ghost1 = [face('#d8fbff', '#58b8e8'), '#f0ffff'];
FACES.hold = [face('#ffffff', '#d3cfe2'), '#ffffff'];
for (const k in FACES) { const [m, top] = FACES[k], s = lam(m), t = new T.MeshLambertMaterial({ color: top, emissive: top, emissiveIntensity: .25 }); MATS[k] = [s, s, t, s, s, s]; if (k === 'hold') { s.emissive.set('#5a22b0'); s.emissiveIntensity = .5; } }
for (const k of ['ghost0', 'ghost1']) for (const m of new Set(MATS[k])) { m.transparent = true; m.emissive.set('#3aa0d8'); m.emissiveIntensity = .4; }
for (const m of new Set(MATS.fire)) { m.emissive.set('#c84a10'); m.emissiveIntensity = .55; }
// Vilkkuvat ruudut: kaksi ryhmää vuorotellen, 2,5 s näkyvissä ja 1,1 s poissa
const ghostT = k => (G.t + (k === 'ghost1' ? 1.8 : 0)) % 3.6, solid = t => t.broke !== 9 && !(t.kind && t.kind.startsWith('ghost') && ghostT(t.kind) > 2.5);
const boxG = new T.BoxGeometry(1, 1, 1);
const trailMat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, map: canvasTex(64, 128, (g, w, h) => {
  for (let x = 0; x < w; x += 4) { const q = g.createLinearGradient(0, h, 0, rnd(0, h * .7)); q.addColorStop(0, `rgba(240,244,255,${rnd(.05, .6)})`); q.addColorStop(1, 'rgba(240,244,255,0)'); g.fillStyle = q; g.fillRect(x, 0, 4, h); }
}) });
const trailG = new T.PlaneGeometry(1, 1).translate(0, .5, 0);
const shadow = new T.Mesh(new T.CircleGeometry(.5, 24).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#0a0d16', transparent: true, opacity: .4, depthWrite: false }));
world.add(shadow);

/* Kristallipallot: neljä tasossa, vierivällä radalla kuusi, halkaisija noin puolet ruudusta. Pallo istuu aina ruudun päällä ja valuu sen mukana. */
const NO = 6, orbs = [], ballG = new T.SphereGeometry(.3, 26, 20), baseG = new T.CylinderGeometry(.13, .21, .13, 20);
const ballM = new T.MeshPhongMaterial({ shininess: 160, specular: '#ffffff', color: '#e4e0f2', emissive: '#4a2a80', emissiveIntensity: .16, map: canvasTex(128, 64, (g, w, h) => { // valkoinen kristalli, vaaleita särmiä
  g.fillStyle = '#f4f2fb'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 34; i++) { const x = rnd(0, w), y = rnd(0, h); g.fillStyle = ['rgba(255,255,255,.9)', 'rgba(150,140,190,.5)', 'rgba(222,232,250,.7)'][i % 3]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-18, 18), y + rnd(-14, 14)); g.lineTo(x + rnd(-18, 18), y + rnd(-14, 14)); g.fill(); }
}) });
const baseM = new T.MeshLambertMaterial({ color: '#f7b52c' }), shineM = new T.MeshBasicMaterial({ color: '#ffffff' });
const auraM = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(64, 64, () => {}) });
let tone = [V, V]; function tintGlow() { // pallojen hohto, roiskeet ja pysähtyneen ruudun väri tason mukaan
  tone = glow(G.lvl); const [a, b] = tone, g = auraM.map.image.getContext('2d'), q = g.createRadialGradient(32, 32, 8, 32, 32, 32); q.addColorStop(0, a); q.addColorStop(.3, a + 'd0'); q.addColorStop(.52, b + '90'); q.addColorStop(1, b + '00'); g.clearRect(0, 0, 64, 64); g.fillStyle = q; g.fillRect(0, 0, 64, 64); auraM.map.needsUpdate = true;
  ballM.emissive.set(b); for (const m of new Set(MATS.hold)) m.emissive.set(b); hints.forEach((h, i) => { if (i < NO) h.material.color.set(a); }); const st = document.documentElement.style; st.setProperty('--g1', a); st.setProperty('--g2', b);
}
const SPARK = () => ['#ffffff', '#f2eefc', ...tone];
for (let i = 0; i < NO; i++) {
  const m = new T.Group(), ball = new T.Mesh(ballG, ballM), base = new T.Mesh(baseG, baseM), shine = new T.Mesh(ballG, shineM), aura = new T.Mesh(new T.PlaneGeometry(1.9, 1.9), auraM);
  base.position.y = -.33; shine.scale.set(.2, .26, .1); shine.position.set(-.11, .13, .24); aura.position.z = -.3; m.add(aura, ball, base, shine); world.add(m); orbs.push({ m, ball, x: 0, y: 0, got: false });
}
const total = () => cfg().orbs ?? 4, found = () => orbs.filter(o => o.got).length, ready = () => !cfg().facade || !!cfg().climb; 
const SPOTS = [.5, .9, 1.25, 1.8, 2.3, 2.8]; // vierivän radan pallojen paikat näytön leveyksinä
function placeOrbs(keep) { // yksi pallo kuhunkin neljännekseen (tai radan paikkaan), näkyvissä olevan ruudun päälle
  const c = cfg();
  orbs.forEach((o, i) => {
    o.t = o.st = null; o.show = 0; o.win = -1; if (!keep) o.got = o.lost = false; o.on = i < total(); if (!o.on || o.got || o.lost) return;
    if (c.scroll) { const x = (SPOTS[i] - .5) * G.W; if (x < right.goal - .8 && x > G.cam - G.W / 2) hang(o, G.lanes.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)); }
    else hang(o, G.lanes[Math.floor((i + .5) * G.lanes.length / total())]);
  });
  if (c.phx) { const m = G.lanes.filter(L => L.x > G.cam + G.W * .1).slice(0, 5), L = m[Math.random() * m.length | 0], t = L && L.list.find(t => !t.orb); if (t) { t.fire = true; dress(t); } }
}
function hang(o, L) { const aim = rnd(-.05, .32) * G.H; o.t = L.list.filter(t => !t.orb && !t.fire).sort((a, b) => Math.abs(topOf(a) - aim) - Math.abs(topOf(b) - aim))[0]; o.t.orb = o; dress(o.t); seat(o); }
const seat = o => { o.x = xOf(o.t); o.y = topOf(o.t) + .39 * (cfg().climb ? .8 * Q.f : 1); };

/* Tila */
const G = { W: 30, H: 17, state: 'menu', lvl: 0, lives: 3, score: 0, time: 0, t: 0, st: 0, flow: 1, freeze: 0, ln: 0, cam: 0, camY: 0, camV: 0, roll: false, ext: 0, tiles: [], lanes: [] };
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
  let q = r; const hit = p => (q -= p || 0) < 0;
  t.kind = t.fire ? 'fire' : hit(c.crack) ? 'crack' : hit(c.spring) ? 'spring' : hit(c.hex) ? 'dizzy' : hit(c.ghost) ? 'ghost' + (Math.random() * 2 | 0) : ['white', 'grey', 'black', 'white'][Math.random() * 4 | 0];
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
  const { W, H } = G, c = cfg(), lw = W > 22 ? 3.4 : 2.5, ry = H * (W / H < .8 && !c.river ? .07 : -.1);
  for (const w of wins) world.remove(w.g, w.sill); wins.length = 0;
  const fWas = Q.f; Object.assign(Q, { f: 1, k: 1, run: 7.2, jump: 14.6 }); clearRiver(keep); dripM.visible = dripT.visible = c.bg !== 'aurora' && !c.river && (!c.facade || !!c.scroll); G.freeze = 0; G.flow = 1; G.ln = 0;
  U.dim.value.set(c.dim || '#ffffff'); paneM.color.set(c.dim || '#ffffff'); (c.pal || BLUE).forEach((p, i) => U.pal.value[i].set(p)); panesOpen = 0; if (c.panes) paneSetup();
  if (keep) G.cam *= W / (oldW || W); else { G.cam = 0; G.ext = 0; G.roll = false; } G.camV = 0; cloud.on = false; const wasY = keep && c.climb ? G.camY / fWas : 0; G.camY = 0;
  bg.use(c.bg || 'city');
  if (c.facade) { facade(keep); if (c.climb) tower(keep, wasY); } else {
  view.h = Math.max(H, W * 9 / 16); view.w = view.h * 16 / 9; view.x = view.y = 0;
  left = { x0: -W / 2 - 2, x1: -W / 2 + lw, y: ry }; const e = W * (len() - .5);
  right = { x0: e - lw, x1: e + 2, goal: e - lw, y: ry + (G.lvl % 3) * H * .07 * (c.scroll || c.up || c.river ? 0 : 1) };
  roof(left); roof(right);
  if (c.river) { const z = c.bg === 'river' ? 1.42 : 1; view.h = H * z; view.w = view.h * 16 / 9; view.y = c.bg === 'river' ? -H * .017 : 0; for (const o of orbs) { o.t = null; o.show = 0; o.on = false; o.st = null; if (!keep) o.got = o.lost = false; } addStones(left.x1, right.goal); if (!keep) P.x = left.x1 - 1; stockBalls(c.balls + G.ext - found()); } else {
  addLanes(left.x1, right.x0);
  placeOrbs(keep); } }
  drips.length = 0;
  for (let i = 0; i < ND; i++) { drips.push({ x: rnd(0, W + 4), y: rnd(-H * .65, H * .65), z: rnd(-5, -1.6), s: [.1, .14, .2, .28][Math.random() * 4 | 0], len: rnd(.6, 3), v: 0, goal: 0, wait: rnd(0, 3), base: rnd(.35, 1.1) }); dripM.setColorAt(i, tint.set([...FALLING, RAINBOW[i % 5]][Math.random() * 6 | 0])); }
  dripM.instanceColor.needsUpdate = true;
}
function addLanes(a, b, born = 1) {
  const c = cfg(), H = G.H, n = Math.max(c.scroll ? 1 : 3, Math.round((b - a) / (c.panes ? 3.1 : 2.55))), st = (b - a) / n;
  for (let i = 0; i < n; i++) {
    const isPane = Math.random() < (c.panes || 0), L = { x: a + st * (i + .5), base: c.v * rnd(.82, 1.18), list: [], pane: isPane, up: !!c.up || !!c.mix && G.ln % 2 === 1, gap: isPane ? Math.max(4.7, c.gap) : c.gap }; G.ln++; if (L.x < G.cam - G.W / 2 - 3) continue; G.lanes.push(L);
    const k = Math.ceil((H + 5) / L.gap) + 1, off = rnd(0, L.gap);
    for (let j = 0; j < k; j++) {
      const pane = L.pane ? fallingWindow() : null, t = { pane, mesh: pane ? pane.g : new T.Mesh(boxG, MATS.white), trail: new T.Mesh(trailG, trailMat), L, y: -H / 2 - 1 + off + j * L.gap, v: L.base, goal: L.base, wait: rnd(0, 3), halt: false, born };
      world.add(t.mesh, t.trail); dress(t); L.list.push(t); G.tiles.push(t);
    }
  }
}
const steamT = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.85)'); q.addColorStop(.5, 'rgba(255,255,255,.35)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
const steamTex = () => steamT;
/* Joki: kivet ovat paikallaan, kalat hyppivät niiden välistä ja seitsemännellä tasolla taivaalta putoaa kuusi lohkaretta. */
const PX = .095, DRIFT = .8, stones = [], boulders = [], SPRAY = ['#ffffff', '#c9fbff', '#7fe6ee', '#3fb6dc'], pondY = () => -G.H * .43; // PX = kiven pikselin koko
const kinds = {}, stoneMats = (w, h, i) => kinds[w + '.' + h + '.' + i] || (kinds[w + '.' + h + '.' + i] = River.rock(w, h, i * 31 + w, true)), planeG = new T.PlaneGeometry(1, 1);
let fishN = 0, fishWait = 0, caught = 0, rockN = 0, rockAt = 0, rockWait = 0; const school = Array.from({ length: 5 }, () => { const f = River.fish(); f.on = false; f.glow = new T.Sprite(new T.SpriteMaterial({ map: steamTex(), color: '#ffcf3a', transparent: true, depthWrite: false })); f.glow.visible = false; world.add(f.root, f.glow); return f; });
const charm = new T.Sprite(new T.SpriteMaterial({ map: steamTex(), color: '#ffcf3a', transparent: true, opacity: .8, depthWrite: false })); charm.visible = false; world.add(charm);
function clearRiver(keep) {
  for (const s of stones) world.remove(s.m); for (const b of boulders) world.remove(b.m, b.sh); stones.length = boulders.length = 0; for (const f of school) f.on = f.root.visible = f.glow.visible = false;
  P.magic = P.leap = 0; charm.visible = false; if (keep) return; fishN = caught = rockN = 0; fishWait = 1.2; rockAt = G.W * -.2; rockWait = 2;
}
function addStones(a, b, born = 1) { // kiviä rannalta rannalle; väli mahtuu aina yhteen hyppyyn ja korkeusero on kohtuullinen
  const [g0, g1] = cfg().step, hi = right.y - .3, lo = Math.max(-G.H * (cfg().bg === 'river' ? .32 : .36), hi - 4.2), set = []; let x = a, y = stones.length ? stones[stones.length - 1].y : hi - .4;
  for (;;) { const gap = rnd(g0, g1), w = [20, 25, 30][Math.random() * 3 | 0]; if (x + gap + w * PX > b - 1.2) break; set.push({ gap, w }); x += gap + w * PX; }
  const extra = (b - x - (g0 + g1) / 2) / (set.length + 1); x = a;
  if (!born) { set.unshift({ gap: .3, w: 30, first: 1 }); y = right.y - .3; } // väistyvän rannan paikalle nousee heti iso kivi
  for (const { gap, w, first } of set) {
    const h = 15 + (Math.random() * 3 | 0) * 2, W = w * PX; x += first ? gap : Math.max(1.2, gap + extra - (born ? 0 : 3.1 / Math.max(1, set.length - 1))); if (!first) y = clamp(y + rnd(-2.1, 2.1), lo, hi); const mats = stoneMats(w, h, Math.random() * 4 | 0), m = new T.Mesh(planeG, mats[0]);
    m.scale.set(W, h * PX, 1); world.add(m); stones.push({ stone: 1, x0: x, x1: x + W, y, base: y, dip: 0, h: h * PX, m, mats, born: first ? .5 : born, used: false }); x += W;
  }
}
function leapFish() { // kala ponnistaa vedestä, lentää heittoparaabelin ja sukeltaa takaisin
  const f = school.find(f => !f.on); if (!f) return; const L = Math.max(left.x1 + 1.5, G.cam - G.W / 2 + 2), R = Math.min(G.cam + G.W / 2 - 2, right.x0 - 1), near = Math.random() < .6 ? P.x + rnd(2, 8) : rnd(L, R);
  const magic = ++fishN % 10 === 0, dir = Math.random() < .5 ? -1 : 1, y0 = pondY() + rnd(0, G.H * .1), top = clamp(P.y + rnd(.6, 3.4), y0 + 3.5, G.H * .3), vy = Math.sqrt(2 * 17 * (top - y0));
  const vx = dir * rnd(1.6, 3.8); Object.assign(f, { on: true, magic, x: Math.max(left.x1 + .6, clamp(near, L, R) - vx * vy / 17), y: y0, y0, vx, vy, s: rnd(.72, 1.02) * (magic ? 1.15 : 1), t: 0, roll: rnd(-.5, .5), spin: rnd(-1.3, 1.3), yaw: rnd(.25, .6) });
  f.m.color.set(magic ? '#ffd24a' : '#ffffff'); f.m.emissive.set(magic ? '#ff9a00' : '#ffffff'); f.m.emissiveIntensity = magic ? .45 : .1; splash(f.x, y0, 12);
}
let ripN = 0; function ripple(x, y, k) { U.rip.value[ripN = (ripN + 1) % 8].set((x - view.x) / view.w + .5, .5 - (y - view.y) / view.h, U.t.value, k); } // loiske lähettää renkaan taustan veteen
function splash(x, y, n) { ripple(x, y, clamp(.65 + n / 60, .8, 1.2)); burst(x, y + .1, n, SPRAY, 4.6); for (let i = 0; i < 3; i++) puff(x + rnd(-.4, .4), y, '#e6fdff', rnd(.5, .9), rnd(.35, .6), .7); if (Math.abs(x - G.cam) < G.W / 2) Sound.splash(n / 34); }
function drift(dt) { // kivi ajelehtii hitaasti vasemmalle velhon alla ja palaa itsestään paikalleen; väli seuraavaan ei kasva yli hypyn
  for (let i = 0; i < stones.length; i++) { const s = stones[i], a = stones[i - 1], b = stones[i + 1], w = s.x1 - s.x0; s.home ??= s.x0; let x = s.x0;
    if (P.on === s && G.state === 'play') { x = Math.max(x - DRIFT * dt, (a ? a.x1 : left.x1) + .3, (b ? b.x0 : right.x0) - 5 - w); x = Math.min(x, s.x0); P.x += x - s.x0; if (x < s.x0 && Math.random() < dt * 9) burst(s.x0 + .1, s.y - s.h * .75, 1, SPRAY, 1.2); }
    else if (x < s.home) x = Math.max(x, Math.min(x + DRIFT * .7 * dt, s.home, (b ? b.x0 : right.x0) - .3 - w));
    s.x0 = x; s.x1 = x + w; }
}
/* Kristallipallot kivillä: jos samalla kivellä viipyy yli HOLD sekuntia, näkyvät pallot katoavat ja ilmestyvät samalla hetkellä toisille kiville. */
const HOLD = 3; let holdT = 0, holdS = null;
const inView = s => s.x1 > G.cam - G.W / 2 + .4 && s.x0 < Math.max(G.cam + G.W / 2 - .4, P.x + 9), holder = s => orbs.some(o => o.st === s && !o.got);
const perch = o => { o.x = o.st === left ? left.x1 - 1 : (o.st.x0 + o.st.x1) / 2; o.y = o.st.y + .42; };
function setBall(o, s) { o.st = s; o.pop = 0; perch(o); }
function stockBalls(n) { // uudet pallot tasaisin välein kiville, joilla ei vielä ole palloa
  const free = stones.filter(s => !holder(s) && s !== P.on && s.x0 > P.x + 1.5), k = Math.min(n, Math.max(1, free.length >> 1)); for (let i = 0; i < k; i++) { const o = orbs.find(o => !o.got && !o.st); if (o) setBall(o, free[Math.min(free.length - 1, Math.floor((i + rnd(.35, .95)) * free.length / k))]); }
}
function moveBalls() {
  const go = orbs.filter(o => o.st && !o.got && inView(o.st)); if (!go.length) return; const old = go.map(o => o.st), taken = new Set([...old, ...orbs.filter(o => o.st && !o.got).map(o => o.st)]); let n = 0;
  for (const o of go) { let c = stones.filter(s => !taken.has(s) && s !== P.on && inView(s)); const ahead = c.filter(s => s.x0 > P.x); if (ahead.length && Math.random() < .75) c = ahead; if (!c.length) c = stones.filter(s => !taken.has(s) && s !== P.on && Math.abs(s.x0 - P.x) < 20); if (!c.length && P.x - left.x1 < 14 && !taken.has(left)) c = [left]; if (!c.length) continue; // kapealla näytöllä pallo voi siirtyä kuvan ulkopuolelle tai lähtörannalle
    const s = c[Math.random() * c.length | 0]; taken.add(s); n++; burst(o.x, o.y, 18, SPARK(), 3.4); for (let i = 0; i < 4; i++) puff(o.x + rnd(-.2, .2), o.y, tone[0], rnd(.6, 1), rnd(.6, 1), 1.2); setBall(o, s); burst(o.x, o.y, 14, SPARK(), 2.6); }
  if (n) Sound.charm();
}
function ballStep(dt) {
  if (P.on && P.on.stone) { if (P.on !== holdS) { holdS = P.on; holdT = 0; } else if ((holdT += dt) >= HOLD) { holdT = 0; moveBalls(); } } else if (P.on) { holdS = null; holdT = 0; }
  if (P.on === right && G.atGoal && !hasGem() && !orbs.some(o => o.st && !o.got && inView(o.st))) { const o = orbs.find(o => !o.got), s = stones.filter(s => inView(s)).pop() || stones[stones.length - 1]; if (o && s) { setBall(o, s); burst(o.x, o.y, 24, SPARK(), 4); Sound.charm(); } }
  for (const o of orbs) { if (!o.st || o.got) continue; o.pop = Math.min(1, o.pop + dt * 4); perch(o); if (Math.abs(P.x - o.x) < .85 && Math.abs(P.y + .85 - o.y) < 1.25) { o.got = true; o.st = null; o.show = 1.3; G.score += 100; Sound.orb(found()); burst(o.x, o.y, 26, SPARK(), 5); say('Crystal ball!', 1.3); hud(); } }
}
function riverStep(dt) {
  const c = cfg(); drift(dt); if (G.state === 'play') ballStep(dt);
  for (const s of stones) { if (s.born < 1) s.born = Math.min(1, s.born + dt * 1.8); if (c.sink && P.on === s) s.dip += c.sink * dt; else s.dip += ((P.on === s ? .14 : 0) - s.dip) * (1 - Math.exp(-(c.sink ? 1.5 : 9) * dt)); s.y = s.base - s.dip; }
  if (G.state === 'play' && fishN < c.fish && (fishWait -= dt) <= 0) { fishWait = rnd(.55, 1.5); leapFish(); }
  for (const f of school) { if (!f.on) continue; f.t += dt; f.vy -= 17 * dt; f.x += f.vx * dt; f.y += f.vy * dt; if (Math.random() < dt * 16) burst(f.x - f.vx * .12, f.y - .1, 1, SPRAY, .7);
    if (f.y < f.y0 && f.vy < 0) { f.on = false; splash(f.x, f.y0, 16); continue; }
    if (G.state === 'play' && Math.abs(f.x - P.x) < 1.05 && Math.abs(f.y - P.y - .8) < 1.25) {
      f.on = false; caught++; G.score += 100; Sound.orb(caught); burst(f.x, f.y, 20, f.magic ? ['#fff3b0', '#ffcf3a', '#ff9a1e'] : SPRAY, 5);
      if (f.magic) { P.magic = 1; Sound.charm(); say('Magic fish! Your next leap is huge', 1.8); } if (c.scroll && G.ext < 6) { extend(); if (!f.magic) say(G.ext === 6 ? 'Full river unlocked!' : 'The river grows!', 1.2); } hud();
    } }
  if (G.state === 'play' && c.rocks && rockN < c.rocks && (rockWait -= dt) <= 0 && P.x > rockAt) { // kuusi lohkaretta jakautuu koko jäljellä olevalle matkalle
    rockN++; rockWait = 2.2; rockAt = P.x + (right.goal - P.x) / (c.rocks - rockN + 1.4); const m = new T.Mesh(planeG, (kinds.b || (kinds.b = [1, 2, 3].map(i => River.rock(20, 18, i * 7, false)[0])))[rockN % 3]), sh = new T.Sprite(new T.SpriteMaterial({ map: steamT, color: '#1a1420', transparent: true, depthWrite: false }));
    m.scale.set(1.9, 1.71, 1); world.add(m, sh); boulders.push({ m, sh, x: clamp(P.x + P.vx * .75 + rnd(-.8, 1.6), G.cam - G.W / 2 + 1, right.x0 - .5), y: G.H / 2 + 4.5, vy: -5, t: 0 }); Sound.whistle();
  }
  for (let i = boulders.length; i--;) { const b = boulders[i]; b.t += dt; b.vy = Math.max(-13, b.vy - 9 * dt); b.y += b.vy * dt; if (Math.random() < dt * 22) burst(b.x + rnd(-.5, .5), Math.min(b.y + .8, G.H / 2 - .2), 1, ['#8f7f6c', '#c9b79c', '#5a4a3c'], .8);
    const s = stones.find(s => b.x > s.x0 - .5 && b.x < s.x1 + .5 && b.y - .7 < s.y && b.y > s.y - 1), hit = G.state === 'play' && Math.abs(b.x - P.x) < 1.15 && Math.abs(b.y - P.y - .85) < 1.45, wet = b.y < pondY() + 1;
    if (!s && !hit && !wet) continue; if (hit) { P.dizzy = 10; Sound.dizzy(); say('Bonk! Jumps go the wrong way', 1.8); } if (wet) splash(b.x, pondY() + .6, 26); else { burst(b.x, b.y, 24, ['#8f7f6c', '#c9b79c', '#5a4a3c', '#e0d2b8'], 6); Sound.thud(); } world.remove(b.m, b.sh); boulders.splice(i, 1); }
}
function drawRiver() {
  const fr = Math.floor(G.t * 2.4); stones.forEach((s, i) => { s.m.material = s.mats[(fr + i) % 2]; const k = 1 - (1 - s.born) ** 3; s.m.position.set((s.x0 + s.x1) / 2, s.y - s.h / 2 + .06 - (1 - k) * 2.5, -.3 - s.y * .02); s.m.visible = s.born > .02; });
  for (const f of school) { f.root.visible = f.on; f.glow.visible = f.on && f.magic; if (!f.on) continue;
    // Nokka seuraa lentorataa, pyrstö lyö kiivaimmin ponnistuksessa ja ruumis kaartuu laella ennen sukellusta.
    const a = Math.atan2(f.vy, Math.abs(f.vx)), d = Math.sign(f.vx), air = clamp(f.t / .5, 0, 1); f.u.ph.value = f.t * (30 - air * 12); f.u.amp.value = .16 - air * .07; f.u.arch.value = -.13 * Math.sin(clamp(f.t * 17 / (2 * Math.sqrt(2 * 17 * 5)), 0, 1) * Math.PI);
    f.root.position.set(f.x, f.y, .9); f.root.rotation.set(0, d > 0 ? 0 : Math.PI, 0); f.tilt.rotation.set(f.roll + f.spin * f.t, f.yaw, 0, 'ZYX'); f.tilt.rotation.z = a; f.root.scale.setScalar(f.s);
    f.glow.position.set(f.x, f.y, .4); f.glow.scale.setScalar(3.6 + Math.sin(G.t * 9) * .4); f.glow.material.opacity = .75; }
  for (const b of boulders) { b.m.position.set(b.x, b.y, 1.1); b.m.rotation.z = Math.floor(b.t * 7) * Math.PI / 4; const s = stones.find(s => b.x > s.x0 && b.x < s.x1), y = s ? s.y : pondY() + .6, k = clamp(1 - (b.y - y) / G.H, .1, 1); b.sh.position.set(b.x, y, .5); b.sh.scale.set(2.6 * k + .5, .7 * k + .15, 1); b.sh.material.opacity = .75 * k; }
  charm.visible = !!P.magic && G.state === 'play'; if (charm.visible) { charm.position.set(P.x, P.y + .5, -.05); charm.scale.setScalar(3 + Math.sin(G.t * 8) * .35); }
}
/* Höyry: pehmeitä pilviä, jotka nousevat ja haihtuvat */
const steam = Array.from({ length: 70 }, () => { const m = new T.Sprite(new T.SpriteMaterial({ map: steamT, transparent: true, depthWrite: false })); m.visible = false; world.add(m); return { m, l: 0 }; }); let si = 0;
function puff(x, y, col, size, life, up) { const p = steam[si = (si + 1) % steam.length]; Object.assign(p, { x, y, l: life, max: life, size, vx: rnd(-.5, .5), up: up * rnd(.7, 1.3), ph: rnd(0, 6.28), a: rnd(.45, .85) }); p.m.material.color.set(col); p.m.material.rotation = p.ph; }

/* Tiilitalo: ikkunat aukeavat, kun velho laskeutuu ikkunalaudalle. Mitat ovat valokuvan pikseleitä (2000 x 1125).
   Taso päättyy, kun kokonainen rivi tai 16 ikkunaa on auki, tai kun löytyy ikkuna, johon feenikstaika on piilotettu. */
const HOUSES = {
  house: { w: 2000, h: 1125, x: [448, 590, 687, 784, 882, 980, 1078, 1176, 1274, 1372, 1528], y: [[222, 291], [345, 417], [472, 543], [595, 667], [720, 793], [846, 920]], off: 1, half: 20, sill: 29, street: 1094, start: 330, arch: [17, 17, 6, 6, 6, 6], stone: '#b5a48d' },
  row: { w: 1344, h: 756, x: [42, 107, 173, 236, 300, 395, 460, 526, 592, 658, 724, 790, 856, 922, 1027, 1110, 1175, 1241, 1307], y: [[146, 195], [230, 281], [315, 366], [398, 449], [482, 532], [567, 618]], off: 0, half: 14, sill: 20, street: 738, start: 74, arch: [12, 12, 5, 5, 5, 11], stone: '#ecd3ac' }
};
const ROW = 11, need = () => cfg().need ?? (cfg().facade && !cfg().orbs ? 16 : Infinity); let HS = HOUSES.house;
const wins = [], Q = { f: 1, k: 1, run: 7.2, jump: 14.6 }; let opened = [], magic = -1;
const sillM = new T.MeshLambertMaterial({ color: '#b5a48d' }), frameM = new T.MeshBasicMaterial({ color: '#191317' }), paneM = new T.MeshBasicMaterial({ side: T.DoubleSide });
const roomM = ['#ffdf94', '#ffc873', '#ffe9b8', '#ffb98a'].map(col => new T.MeshBasicMaterial({ map: canvasTex(64, 112, (g, w, h) => {
  const q = g.createRadialGradient(32, 34, 3, 32, 44, 74); q.addColorStop(0, '#fffbe6'); q.addColorStop(.3, col); q.addColorStop(1, '#a8541f'); g.fillStyle = q; g.fillRect(0, 0, w, h);
  g.fillStyle = '#5b2a1c'; g.fillRect(31, 0, 2, 22); g.beginPath(); g.moveTo(22, 33); g.lineTo(42, 33); g.lineTo(37, 21); g.lineTo(27, 21); g.fill();
  for (const s of [0, 1]) { g.fillStyle = 'rgba(176,44,58,.92)'; g.beginPath(); const x = s ? w : 0, d = s ? -1 : 1; g.moveTo(x, 0); g.lineTo(x + d * 20, 0); g.quadraticCurveTo(x + d * 15, 60, x + d * 8, h); g.lineTo(x, h); g.fill(); }
}) }));
const warmM = new T.SpriteMaterial({ map: steamT, color: '#ffc46a', transparent: true, opacity: .5, depthWrite: false });
const img = {}, view = {}; // valokuvan sijoitus maailmaan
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
  if (t.fire) fly(); else if (o && G.pend) win(G.pend); else if (panesOpen >= need()) tryWin('all'); else if (!o && Math.random() < (cfg().hex || 0)) hexed();
}
let panesOpen = 0;
const span = () => cfg().facade && cfg().scroll ? Math.max(G.W, img.w) : G.W; // vierivän radan "näyttö": talossa vähintään yksi kuvan leveys
function facade(keep) {
  const { W, H } = G, c = cfg(), tall = W / H < .8; HS = HOUSES[c.bg]; img.h = tall ? H * .87 : H; img.w = img.h * 16 / 9; img.y = (H - img.h) / 2; img.x = c.scroll ? (img.w - W) / 2 : 0;
  Object.assign(view, img); const f = img.h / 17; Object.assign(Q, { f, k: .6 * f, run: 4.7 * f, jump: 11.4 * f });
  left = { x0: -1e6, x1: 1e6, y: wy(HS.street) }; right = { x0: 1e9, x1: 1e9, goal: 1e9, base: 1e9, y: 0, g: new T.Group() };
  if (!keep) opened = []; paneM.map = bg.sets[c.bg].city; sillM.color.set(HS.stone);
  for (const o of orbs) { o.t = o.st = null; o.show = 0; o.on = false; if (!keep) { o.got = o.lost = false; o.win = -1; } }
  if (c.scroll) addWindows(-W / 2, -W / 2 + len() * span()); else addWindows(-img.w / 2, img.w / 2);
  if (!keep) magic = c.climb ? -1 : pick(wins).id;
  if (c.gems) { if (!keep) for (let i = 0; i < c.gems; i++) hide(orbs[i], wins); for (let i = 0; i < c.gems; i++) orbs[i].on = true; }
  if (c.orbs) { orbs.forEach(o => { o.on = true; }); if (!keep) for (let i = 0; i < 3; i++) hide(orbs[i], wins.filter(w => (w.cx + W / 2) / (1.5 * span()) * 3 >= i && (w.cx + W / 2) / (1.5 * span()) * 3 < i + 1)); }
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
/* Portti: ilman tason palloa ei pääse eteenpäin. Maalin lähelle syntyy uusi pallo, jos näkyvissä ei ole yhtään. */
const hasGem = () => !chapter(G.lvl) || owned.has(G.lvl) || !!G.gift || found() > 0;
function tryWin(how) { if (hasGem()) { win(how); return; } G.pend = how; say('Now find a crystal ball!', 2); Sound.tick(); }
function arrive(how, dt) {
  if (hasGem()) { win(how); return; } if (!G.atGoal) { G.atGoal = true; G.resc = .3; }
  G.nag = (G.nag || 0) - dt; if (G.nag <= 0) { G.nag = 5; say('Fetch a crystal ball first!', 2); Sound.tick(); }
}
function rescue(dt) {
  if (cfg().river || (G.resc -= dt) > 0) return; G.resc = .8; const f = cfg().climb ? Q.f : 1, near = (x, y) => x > right.x0 - 11 * f && x < right.x0 - .6 * f && x > G.cam - G.W / 2 + 1 && y > right.y - 5 * f && y < right.y + 5 * f && y < G.camY + G.H / 2 - 2 * f;
  if (orbs.some(o => o.t && !o.got && near(xOf(o.t), topOf(o.t)))) return;
  const o = orbs.find(o => !o.got && !o.t) || orbs.find(o => !o.got); if (!o) return; const t = G.tiles.filter(t => !t.orb && !t.fire && !t.lad && !t.used && !t.broke && P.on !== t && near(xOf(t), topOf(t))).sort((a, b) => Math.abs(xOf(a) - right.x0 + 3.5 * f) + Math.abs(topOf(a) - right.y) - Math.abs(xOf(b) - right.x0 + 3.5 * f) - Math.abs(topOf(b) - right.y))[0]; if (!t) return;
  if (o.t) o.t.orb = null; Object.assign(o, { t, on: true, lost: false, extra: true }); t.orb = o; if (!t.pane && !cfg().climb) { const { dx, ph, w } = t; dress(t); Object.assign(t, { dx, ph, w, h: w }); t.mesh.scale.set(w, w, w * .8); } seat(o); burst(o.x, o.y, 24, SPARK(), 4); Sound.charm();
}
/* Vihjeet viidennellä tasolla: pallon ikkunassa välähtää violetti ja feeniksin ikkunassa harvemmin kultainen kajo */
const hints = Array.from({ length: NO + 1 }, (_, i) => { const m = new T.Sprite(new T.SpriteMaterial({ map: steamT, color: i < NO ? '#9a3cff' : '#ffb52e', transparent: true, depthWrite: false })); m.visible = false; world.add(m); return m; });
function drawHints() {
  const on = cfg().facade && (cfg().scroll || cfg().gems) && G.state !== 'win';
  hints.forEach((m, i) => {
    if (cfg().panes) { const t = i < NO ? orbs[i].t : G.tiles.find(t => t.fire), q = (G.t + i * 1.7) % 3.6; m.visible = !!t && !!t.pane && !t.used && q < 1.5; if (m.visible) { m.material.opacity = Math.sin(q / 1.5 * Math.PI) * .95; m.position.set(xOf(t), topOf(t) + 1.05, .1); m.scale.set(2.5, 3.1, 1); } return; }
    const id = i < NO ? (orbs[i].got ? -1 : orbs[i].win) : cfg().scroll ? magic : -1, w = on && !opened.includes(id) && wins.find(w => w.id === id); m.visible = !!w; if (!w) return;
    const p = i < NO ? 4.2 : 9, s = Math.max(0, Math.sin(((G.t + i * 1.7) % p) / 1.3 * Math.PI)) * +(((G.t + i * 1.7) % p) < 1.3), k = HS.half * img.h / HS.h;
    m.material.opacity = s * .95; m.position.set(w.cx, w.y + 1.7 * k, .3); m.scale.set(4.2 * k, 5.2 * k, 1);
  });
}
const rowOf = r => opened.filter(i => i % 6 === r).length, bestRow = () => Math.max(...HS.y.map((_, r) => rowOf(r)));
function hexed() { P.dizzy = 5; Sound.dizzy(); burst(P.x, P.y + 1.4 * Q.k, 18, ['#b77bff', '#f6eaff', '#7a2fe0'], 4 * Q.f); say('Hexed!', 1.2); }
function shutWindows(dt) { // avatut ikkunat sulkeutuvat, kun aika täyttyy; laudalla seisominen pitää ikkunan auki
  for (const w of wins) { if (!w.l) continue;
    if (w.shut) { w.a -= dt * 2.6; if (w.a <= 0) { w.g.clear(); w.l = w.rr = null; w.a = 0; w.shut = false; } }
    else { w.age = P.on === w ? 0 : (w.age || 0) + dt; if (w.age > cfg().shut) { w.shut = true; w.age = 0; opened = opened.filter(i => i !== w.id); Sound.land(); hud(); } } }
}
function openWindow(w) {
  if (opened.includes(w.id)) return false; opened.push(w.id); if (w.shut) w.shut = false; else dressWindow(w); w.age = 0; G.score += 25; Sound.window(opened.length);
  burst(w.cx, w.y + .5 * Q.f, 14, ['#ffd06a', '#fff0c0', '#ff9a4a'], 3 * Q.f); hud();
  const o = (cfg().orbs || cfg().gems) && orbs.find(o => o.on && !o.got && o.win === w.id);
  if (o) { o.got = true; o.show = 1.3; o.x = w.cx; o.y = w.y + .3 * Q.f; G.score += 100; Sound.orb(found()); burst(w.cx, w.y + .6 * Q.f, 26, SPARK(), 4 * Q.f); if (cfg().gems) say('Crystal ball!', 1.3); else if (found() < total()) { extend(); say('Crystal ball! The street grows', 1.5); } hud(); }
  if (cfg().climb) return true;
  if (w.id === magic) fly(); else if (o && G.pend) win(G.pend); else if (o && !cfg().gems && found() === total()) win('balls'); else if (rowOf(w.r) === ROW) tryWin('row'); else if (opened.length >= need()) tryWin('all');
  else if (!o && Math.random() < (cfg().hex || 0)) hexed();
  return true;
}
/* Feeniks lentää itse kuvan oikeaan reunaan */
const phoenix = Phoenix.create(); world.add(phoenix.root); let flyT = 0, fx = 0, fy = 0;
function fly() { G.state = 'fly'; flyT = 0; fx = P.x; fy = P.y + .7 * Q.f; hud(); say('Phoenix magic!', 2.2); Sound.phoenix(); burst(fx, fy, 70, ['#ffc531', '#ff7a1c', '#e8372c', '#fff0a8'], 9 * Q.f); U.flash.value = .5; hero.root.visible = false; phoenix.root.visible = true; }
function flying(dt) {
  flyT += dt; const go = clamp((flyT - .8) / 1.2, 0, 1), top = G.H / 2 - 2.6 * Q.f;
  fx += go * 6.2 * Q.f * dt; fy += (Math.min(top, P.y + 1.6 * Q.f + flyT * .5 * Q.f) - fy) * (1 - Math.exp(-1.8 * dt));
  const one = cfg().facade && !cfg().scroll; if (one) follow(dt, fx); const y = fy + Math.sin(flyT * 2.6) * .35 * Q.f;
  phoenix.root.position.set(fx, y, 1.6 * Q.f); phoenix.root.rotation.set(.62, -.5, .1); phoenix.root.scale.setScalar(Q.f * 1.05 * Math.min(1, .15 + flyT * 1.7)); phoenix.update(dt, .1 + Math.cos(flyT * 2.6) * .12);
  if (Math.random() < dt * 45) burst(fx - rnd(.3, 2) * Q.f, y + rnd(-.3, .3) * Q.f, 1, ['#ffc531', '#ff7a1c', '#e8372c', '#ff5fa0'], 1.5 * Q.f);
  if (fx > Math.min(one ? img.w / 2 : 1e9, G.cam + G.W / 2) + 2.6 * Q.f && go === 1) { phoenix.root.visible = false; win('phoenix'); }
}
function follow(dt, x) { const m = Math.max(0, (cfg().climb && P.y > TW.y ? TW.A : img.w / 2) - G.W / 2); G.cam += (clamp(x, -m, m) - G.cam) * (1 - Math.exp(-5 * dt)); }

/* Kiipeäminen: talon katolta taivaalle. Blokit, tikkaat ja pomppublokit syntyvät ruudun yläpuolelle; laji riippuu korkeudesta katosta (Q.f-yksikköinä). */
const TW = { roof: 1, x0: 0, x1: 0, y: 0, A: 15, lanes: [], used: 0, run: 0, only: false, F: 0, rocks: 0, last: null };
const Z = { mix: 7, end: 40, tail: 8, bounce: 9 }; // tikkaita alkaa tulla, loppuosa alkaa, kivien ja pomppublokkien osuus, pelkkien pomppublokkien osuus
const RUNG = .42, ladderG = {}, ladderM = new T.MeshLambertMaterial({ vertexColors: true });
function ladderGeo(n) { // n puolaa; yläreuna on nollassa, mitat ennen Q.f-kerrointa
  if (ladderG[n]) return ladderG[n]; const h = n * RUNG, pos = [], nor = [], col = [], idx = [], b = boxG.attributes, put = (sx, sy, sz, x, y, z, hex) => { const o = pos.length / 3, q = new T.Color(hex); for (let i = 0; i < b.position.count; i++) { pos.push(b.position.getX(i) * sx + x, b.position.getY(i) * sy + y, b.position.getZ(i) * sz + z); const ny = b.normal.getY(i), k = ny > .5 ? 1.25 : 1; nor.push(b.normal.getX(i), ny, b.normal.getZ(i)); col.push(q.r * k, q.g * k, q.b * k); } for (const i of boxG.index.array) idx.push(i + o); };
  for (let i = 0; i < n; i++) put(.86, .1, .12, 0, -RUNG * (i + .5), .02, i % 2 ? '#f0b050' : '#e09a3c');
  for (const s of [-1, 1]) { put(.14, h, .2, s * .46, -h / 2, 0, '#a5602a'); put(.05, h, .02, s * .46 - .03, -h / 2, .11, '#d58a44'); for (const y of [.03, -h - .01]) put(.18, .1, .24, s * .46, y, 0, '#5f3418'); }
  const g = new T.BufferGeometry(); for (const [k, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(k, new T.Float32BufferAttribute(a, 3)); g.setIndex(idx); return ladderG[n] = g;
}
const ladderShare = () => Math.min(.8, .16 + .09 * TW.used); // mitä enemmän tikkaita käyttää, sitä enemmän niitä tulee
function pickKind(h) {
  if (h > TW.F + Z.tail) return 'spring'; if (h > TW.F) return Math.random() < .5 ? 'spring' : 'ladder';
  if (TW.only) return 'ladder'; if (h > Z.mix && Math.random() < ladderShare()) return 'ladder';
  const q = Math.random(), c = cfg(); return q < c.crack ? 'crack' : q < c.crack + c.spring ? 'spring' : ['white', 'grey', 'black', 'white'][Math.random() * 4 | 0];
}
function dropTile(t) { if (t.orb) { t.orb.t = null; t.orb = null; } world.remove(t.mesh, t.trail); if (P.on === t) P.on = null; if (P.lad === t) P.lad = null; }
function addTile(L, y, kind, n) { // y = kappaleen yläreuna
  const f = Q.f, t = { L, y, kind, v: L.base, ev: L.base, goal: L.base, wait: rnd(0, 3), halt: false, born: 1, hold: 0, broke: 0, dip: 0, ph: 0, used: false, dx: rnd(-.25, .25) * f, trail: new T.Mesh(trailG, trailMat) };
  if (kind === 'ladder') { Object.assign(t, { lad: true, w: 1.05 * f, h: n * RUNG * f, mesh: new T.Mesh(ladderGeo(n), ladderM) }); t.mesh.scale.setScalar(f); }
  else { t.w = t.h = rnd(.92, 1.12) * f; t.mesh = new T.Mesh(boxG, MATS[kind]); t.mesh.scale.set(t.w, t.h, t.w * .8); }
  t.trail.scale.set(t.w * .9, rnd(1.2, 2.6) * f, 1); world.add(t.mesh, t.trail); L.list.push(t); G.tiles.push(t);
  if (y > TW.gem && !t.lad && kind !== 'crack' && kind !== 'spring') { const o = orbs.find(o => !o.t && !o.got); if (o) { TW.gem = y + 8 * f; o.t = t; t.orb = o; o.on = true; seat(o); } }
  return t;
}
function fillLane(L) { // jono täydentyy ylhäältä; reunakaistat alkavat vasta katon yläpuolelta ja maalin alla pidetään tilaa
  const f = Q.f, lim = G.camY + G.H / 2 + 5 * f;
  for (;;) { const top = L.list[L.list.length - 1], y0 = top ? top.y : L.from, h = (y0 - TW.y) / f, n = L.next || (L.next = { kind: pickKind(h + 3), gap: rnd(1.9, 2.5), len: pick([7, 8, 9, 10]) }), y = y0 + (n.gap + (n.kind === 'ladder' ? n.len * RUNG : 1)) * f; if (y > lim) return; addTile(L, y, n.kind, n.len); L.next = null; }
}
function tower(keep, wasY) {
  const f = Q.f, A = Math.max(Math.min(G.W / 2, 15 * f), 9.7 * f); Object.assign(TW, { x0: wx(362), x1: wx(1636), y: wy(95), A, lanes: [], gem: wy(95) + (keep ? wasY : 4) * f });
  if (!keep) Object.assign(TW, { used: 0, run: 0, only: false, F: Z.end, rocks: 0, last: null }); G.camY = wasY * f;
  const y = TW.y + (TW.F + Z.tail + Z.bounce) * f; right = { x0: A - 3.6 * f, x1: A + 2, goal: A - 3.6 * f, y }; ledge();
  const a = -A + .9 * f, b = right.x0 - .9 * f, n = Math.round((b - a) / (2.25 * f));
  for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, over = x > TW.x0 + .6 && x < TW.x1 - .6; TW.lanes.push({ x, over, base: cfg().v * f * rnd(.85, 1.15), list: [], from: Math.max(TW.y + (over ? rnd(-1, 1.2) : rnd(4, 6)) * f, G.camY - G.H / 2) }); }
  for (const L of TW.lanes) fillLane(L);
}
function ledge() { // maalitasanne: leijuva palanen kattoa pilven päällä
  const f = Q.f, [mw, mc, md] = BRICK, g = new T.Group(), w = right.x1 - right.x0, cx = (right.x0 + right.x1) / 2; right.g = g; right.base = right.x0; world.add(g); deco.push(g);
  const add = (m, sx, sy, sz, x, y, z) => { const b = new T.Mesh(boxG, m); b.scale.set(sx, sy, sz); b.position.set(x, y, z); g.add(b); }, y = 0;
  add(mw, w - .3, 4 * f, 2.2, cx + .15, y - 2.2 * f, -.3); add(mc, w, .32, 2.8, cx, y - .16, -.2); add(md, w - .14, .2, 2.5, cx, y - .42, -.25);
  const m = new T.MeshLambertMaterial({ color: '#ffffff', emissive: '#8f86b8', emissiveIntensity: .35 }); for (let i = 0; i < 9; i++) { const b = new T.Mesh(ballG, m), s = rnd(.8, 1.35) * f; b.scale.set(s / .3, s / .3 * .7, s / .3); b.position.set(right.x0 - .3 * f + i / 8 * (w + .4), y - 4.3 * f + rnd(-.25, .25) * f, rnd(-.2, .7)); g.add(b); }
  g.position.y = right.y;
}
function towerStep(dt) {
  const f = Q.f, low = G.camY - G.H / 2 - 1.5 * f, gone = new Set();
  for (const L of TW.lanes) {
    let under = null;
    for (const t of L.list) {
      const floor = L.over && topOf(t) - t.h <= TW.y + .02; // blokki putosi katolle: se lepää hetken ja hajoaa pikseleiksi
      if (t.hold > 0) { t.hold -= dt; t.v = t.ev = 0; if (t.hold <= 0) t.mesh.material = MATS[t.kind]; }
      else if (floor) { t.y = TW.y + t.h + t.dip; t.v = t.ev = 0; if (P.on !== t || t.rest > 2.4) t.rest = (t.rest || 0) + dt; else t.rest = (t.rest || 0) + dt * .5; if (t.rest > 3) { gone.add(t); burst(xOf(t), topOf(t) - t.h / 2, 12, t.lad ? ['#e09a3c', '#a5602a', '#f0b050'] : WET.concat('#66728a'), 3.4); } }
      else { rhythm(t, L.base * (t.lad ? .7 : 1), cfg().stop * (t.lad ? .5 : 1), dt); let v = t.v; if (under && t.y - t.h - under.y < 1.5 * f) v = Math.min(v, under.ev * .9); t.ev = v; t.y -= v * dt; }
      t.dip += ((P.on === t && !t.lad ? .1 : 0) - t.dip) * 12 * dt; under = t;
      if (t.broke > 0) { t.broke -= dt; if (t.broke <= 0) { gone.add(t); burst(xOf(t), topOf(t) - t.h / 2, 22, ['#fff2f6', '#ff5c98', '#e8b9ca'], 5); Sound.crack(); } }
      if (topOf(t) < low || !L.over && topOf(t) < TW.y - f) gone.add(t);
    }
    if (gone.size) L.list = L.list.filter(t => !gone.has(t)); fillLane(L);
  }
  if (gone.size) { for (const t of gone) dropTile(t); G.tiles = G.tiles.filter(t => !gone.has(t)); }
  // Kolme kiveä loppuosan alussa, harvakseltaan
  if (G.state === 'play' && TW.rocks < 3 && (P.y - TW.y) / f > TW.F - 4 + TW.rocks * 4) {
    TW.rocks++; const m = new T.Mesh(planeG, (kinds.b || (kinds.b = [1, 2, 3].map(i => River.rock(20, 18, i * 7, false)[0])))[TW.rocks % 3]), sh = new T.Sprite(new T.SpriteMaterial({ map: steamT })); sh.visible = false;
    m.scale.set(1.5 * f, 1.35 * f, 1); world.add(m, sh); boulders.push({ m, sh, x: clamp(P.x + rnd(-1, 1) * f, -TW.A + 1, right.x0 - 1.4 * f), y: G.camY + G.H / 2 + 5 * f, vy: -4 * f, t: 0 }); Sound.whistle();
  }
  for (let i = boulders.length; i--;) { const b = boulders[i]; b.t += dt; b.vy = Math.max(-10 * f, b.vy - 7 * f * dt); b.y += b.vy * dt; if (Math.random() < dt * 22) burst(b.x + rnd(-.4, .4) * f, b.y + .7 * f, 1, ['#8f7f6c', '#c9b79c', '#5a4a3c'], .8);
    const hit = G.state === 'play' && Math.abs(b.x - P.x) < .85 * f && Math.abs(b.y - P.y - .6 * f) < 1.05 * f; if (hit) { P.dizzy = 10; P.lad = null; if (P.on && P.on.lad) { P.on = null; P.cool = .5; } Sound.dizzy(); Sound.thud(); say('Bonk! Jumps go the wrong way', 1.8); burst(b.x, b.y, 24, ['#8f7f6c', '#c9b79c', '#5a4a3c', '#e0d2b8'], 6); }
    if (hit || b.y < low) { world.remove(b.m, b.sh); boulders.splice(i, 1); } }
}
function climbed(t) { // tikkaat käyttöön: jokainen lisää tikkaiden osuutta, kolmet peräkkäin jättää taivaalle pelkät tikkaat
  if (TW.last === t) return; TW.last = t; TW.run++; if (!t.used) { t.used = true; TW.used++; G.score += 25; }
  if (TW.run >= 3 && !TW.only && (P.y - TW.y) / Q.f < TW.F - 3) {
    TW.only = true; G.score += 300; const f = Q.f, F = Math.max(TW.F, (G.camY + G.H / 2 - TW.y) / f + 14); right.y += (F - TW.F) * f; TW.F = F; right.g.position.y = right.y; Sound.ready(); say('Three in a row! Only ladders now', 1.9);
    for (const L of TW.lanes) { const cut = L.list.filter(t => topOf(t) - t.h > G.camY + G.H / 2 + .2); for (const t of cut) dropTile(t); L.next = null; L.list = L.list.filter(t => !cut.includes(t)); G.tiles = G.tiles.filter(t => !cut.includes(t)); fillLane(L); }
  } hud();
}
function landHigh(o, y) {
  P.from = 7; P.vy = 0; if (o.lad) { Sound.land(); climbed(o); return; }
  if (o !== right) { TW.run = 0; TW.last = null; } if (o.L && !o.used) { o.used = true; G.score += 10; } hud();
  if (o.kind === 'spring') { P.on = null; P.vy = 15.6 * Q.f; P.boost = 1; o.dip = .3; Sound.spring(); burst(P.x, y, 16, RAINBOW, 5); return; }
  Sound.land(); if (o.kind === 'crack' && !o.broke) o.broke = 1.1;
}
function holdLadder(dt) { // tikkailla: hyppynappi pohjassa kiivetään, uusi suuntanapin painallus loikkaa sivulle
  const t = P.lad, f = Q.f, d = In.r - In.l; P.on = t; if (!d) P.held = 0;
  if (d && d !== P.held || d && P.buf > 0) { const k = P.dizzy > 0 ? -d : d; P.lad = P.on = null; P.cool = .3; P.from2 = t; P.vx = k * Q.run * 1.05; P.vy = Q.jump * .92; P.boost = 1; P.face = k; P.air = 1; P.buf = P.coy = 0; Sound.jump(); burst(P.x, P.y, 6, WET, 2.5); return false; }
  P.buf = 0; P.climbing = In.j ? 1 : 0; P.off += (In.j ? 4.4 * f : 0) * dt; P.vx = P.vy = 0; P.x += (xOf(t) - P.x) * (1 - Math.exp(-16 * dt)); P.y = topOf(t) + P.off;
  if (P.climbing && (P.step = (P.step || 0) + dt) > .19) { P.step = 0; Sound.rung(); }
  if (P.off >= 0) { P.off = 0; P.y = topOf(t); P.lad = null; P.air = 1; P.climbing = 0; } return true;
}
function climbEnd(dt) {
  const f = Q.f, high = P.y > TW.y, m = (high ? TW.A : img.w / 2) - .5; P.x = clamp(P.x, -m, m); P.cool = Math.max(0, (P.cool || 0) - dt); follow(dt, P.x);
  if (!P.on && !P.lad && (P.vy < 0 || In.j && P.vy < 5 * f)) for (const t of G.tiles) { if (!t.lad || P.cool > 0 && P.from2 === t) continue; const o = P.y - topOf(t); if (o > -.12 * f || o < -t.h - .35 * f || Math.abs(P.x - xOf(t)) > .62 * f) continue;
    Object.assign(P, { lad: t, on: t, off: Math.max(o, -t.h), vy: 0, vx: 0, held: In.r - In.l, air: 1, from: 7, climbing: 0, boost: 0 }); hero.landed(); Sound.rung(); climbed(t); break; }
  const roof = right.y + G.H * .3; if (P.y > roof) { P.y = roof; P.vy = Math.min(P.vy, 0); } // maalin yli ei voi lentää
  const goal = clamp(P.y + G.H * .06, 0, right.y - G.H * .12), lock = G.camY > TW.y + G.H * .5; // korkealla kamera ei enää laske
  if (goal > G.camY || !lock) G.camY += (goal - G.camY) * (1 - Math.exp(-(P.vy < -9 * f ? 7 : 3.4) * dt));
  const h = Math.max(0, Math.round((P.y - left.y) / f * 1.5)), e = $('alt-m'); if (e && +e.textContent !== h) e.textContent = h;
  for (const o of orbs) if (o.t) { seat(o); if (Math.abs(P.x - o.x) < .62 * f && Math.abs(P.y + .6 * f - o.y) < .95 * f) collect(o); }
  if (G.atGoal && !hasGem()) rescue(dt);
  if (P.on === right && P.x > right.x0 + .35) arrive('top', dt); else if (P.y < G.camY - G.H / 2 - 1.6 && P.y > left.y + .1) die();
}
function drawTower() { for (const b of boulders) { b.m.position.set(b.x, b.y, 1.1); b.m.rotation.z = Math.floor(b.t * 7) * Math.PI / 4; } }

/* Vierivä rata: jokainen pallo pidentää rataa puolella näytöllä. Maali liukuu kauemmas ja väliin syntyy uusia ruutuja. */
function extend() {
  if (cfg().facade) { // uusi puolikas korttelia ja sinne seuraava piilotettu pallo
    const a = -G.W / 2 + len() * span(), n = wins.length; G.ext++; addWindows(a, a + span() / 2); const o = orbs.find(o => o.win === -1); if (o) hide(o, wins.slice(n)); return;
  }
  const a = right.goal; G.ext++; right.goal += G.W / 2; if (cfg().river) { addStones(a, right.goal, 0); const o = orbs.find(o => !o.got && !o.st), s = stones.filter(s => s.x0 > a - .5 && !holder(s)); if (o && s.length) setBall(o, s[Math.random() * s.length | 0]); return; } addLanes(a, right.goal, 0);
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
  const [mw, mc, md] = cfg().bg === 'forest' || cfg().river ? STONE : cfg().panes || cfg().bg === 'aurora' ? BRICK : [wallM, capM, capD], g = new T.Group(); r.g = g; r.base = r.x0; world.add(g); deco.push(g);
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
  else if (cfg().climb && G.camY > TW.y - G.H * .2) { on = cloud; x = clamp(P.x, -TW.A + 3 * Q.f, TW.A - 5 * Q.f); const y = Math.max(TW.y + .5, G.camY - G.H * .05); Object.assign(cloud, { on: true, x0: x - 1.2, x1: x + 1.2, y }); cloud.g.position.set(x, y, .1); G.cam = clamp(x, -Math.max(0, TW.A - G.W / 2), Math.max(0, TW.A - G.W / 2)); TW.run = 0; }
  else if (cfg().facade) { G.camY = 0; x = wx(HS.start); G.cam = -Math.max(0, (img.w - G.W) / 2); }
  else if (cfg().river && G.cam > 1) { on = stones.reduce((a, b) => { const q = s => Math.abs((s.x0 + s.x1) / 2 - G.cam + G.W * .12); return q(b) < q(a) ? b : a; }); x = (on.x0 + on.x1) / 2; }
  else if (G.cam > 1) { on = cloud; x = G.cam - G.W * .12; Object.assign(cloud, { on: true, x0: x - 1.2, x1: x + 1.2, y: G.H * .12 }); cloud.g.position.set(x, cloud.y, .1); }
  Object.assign(P, { x, y: on.y, vx: 0, vy: 0, on, face: 1, air: 1, buf: 0, boost: 0, dizzy: 0, from: 0, magic: 0, leap: 0, lad: null, cool: 0 }); hero.root.scale.setScalar(SIZE * Q.k); hero.root.visible = true;
}

/* Yhden askeleen simulointi */
const GRAV = 29;
const topOf = t => (t.L.up ? -t.y : t.y) - t.dip, xOf = t => t.L.x + t.dx + Math.sin(G.st * .8 + t.ph) * cfg().sway * .7;
function step(dt) {
  G.t += dt; const c = cfg(), H = G.H; let gust = 1;
  if (c.storm) gust = 1 + .5 * Math.max(0, Math.sin(G.t * .5));
  // Aika, jota ruudut noudattavat: se voi pysähtyä siivistä, laskeutumisesta tai siitä, että velho seisoo paikallaan.
  G.freeze = Math.max(0, G.freeze - dt); const flow = G.freeze > 0 ? 0 : c.still && G.state === 'play' && P.on && Math.abs(P.vx) < .8 ? 0 : 1; G.flow += (flow - G.flow) * (1 - Math.exp(-14 * dt)); if (G.flow < .01) G.flow = 0;
  const real = dt; dt *= G.flow; G.st += dt;
  for (const L of G.lanes) {
    L.list.sort((a, b) => a.y - b.y);
    L.list.forEach((t, i) => {
      if (t.born < 1) t.born = Math.min(1, t.born + real * 1.6);
      if (t.pane) { if (P.on === t) t.hold = .5; if (t.used) t.a = Math.min(1, t.a + real * 2.6); } // ikkuna pysyy paikallaan niin kauan kuin velho seisoo laudalla
      if (t.hold > 0) { t.hold -= dt; t.v = 0; t.ph -= dt * .8; if (t.hold <= 0 && !t.pane) t.mesh.material = MATS[t.kind]; } // pallon ruutu odottaa 3 s
      else rhythm(t, L.base * gust, c.stop, dt);
      const under = L.list[i - 1]; let v = t.v; if (under && t.y - under.y < (L.pane ? 4 : 3.1)) v = Math.min(v, under.ev * .9);
      t.ev = v; // todellinen vauhti: pysähtynyt ruutu pysäyttää myös yläpuolelleen jonoon jääneet
      t.y -= v * dt; t.dip += ((P.on === t ? .12 : 0) - t.dip) * 12 * real;
      if (t.broke > 0 && t.broke < 9) { t.broke -= real; if (t.broke <= 0) { t.broke = 9; t.mesh.visible = t.trail.visible = false; burst(xOf(t), topOf(t) - t.h / 2, 22, ['#fff2f6', '#ff5c98', '#e8b9ca'], 5); Sound.crack(); if (P.on === t) P.on = null; } }
    });
    const f = L.list[0], top = L.list[L.list.length - 1];
    // Pudonnut ikkuna palaa ylös vasta, kun jonossa on tilaa. Sen pallo siirtyy ikkunaan, joka on tulossa näkyviin seuraavana.
    if (L.pane && f.orb && f.y < -H / 2 - .4) { const n = L.list.find(t => t.y > H / 2 && !t.used && !t.orb); if (n) { n.orb = f.orb; n.orb.t = n; f.orb = null; } }
    if (f.y < -H / 2 - 2.2 && !(L.pane && top !== f && top.y > H / 2 + L.gap)) { if (P.on === f) P.on = null; f.y = Math.max(L.list[L.list.length - 1].y + L.gap * rnd(.92, 1.1), H / 2 + (L.pane && L.up ? 3.2 : 2.4)); dress(f); f.v = L.base; }
  }
  dt = real;
  for (const w of wins) if (w.l && w.a < 1 && !w.shut) w.a = Math.min(1, w.a + dt * 2.6);
  if (c.shut && G.state === 'play') shutWindows(dt);
  if (c.river) riverStep(dt); if (c.climb) towerStep(dt);
  if (G.state === 'fly') flying(dt);
  if (G.state !== 'play') return;
  G.time += dt; scroll(dt);
  if (Math.ceil(limit() - G.time) !== secs) { zx(); if (secs <= 10 && secs > 0) Sound.tick(); }
  if (G.time >= limit()) { die('time'); return; }
  P.dizzy = Math.max(0, P.dizzy - dt);
  const flip = P.dizzy > 0 && !P.on ? -1 : 1, ax = (In.r - In.l) * flip, k = P.on ? 14 : 8; // pökertynyt velho hyppää päinvastaiseen suuntaan
  G.wind = (c.wind || 0) * Math.sin(G.t * .6) ** 3; if (P.on && !solid(P.on)) P.on = null;
  if (P.lad && holdLadder(dt)) { climbEnd(dt); return; }
  P.vx += (ax * Q.run * (P.leap ? 1.75 : 1) + G.wind * (P.on ? .12 : 1) - P.vx) * (1 - Math.exp(-k * dt)); if (ax) P.face = ax;
  P.buf -= dt; P.coy = P.on ? .11 : P.coy - dt;
  if (P.on && P.on.L) { const nx = xOf(P.on); P.x += nx - (P.on.px ?? nx); }
  for (const t of G.tiles) t.px = xOf(t);
  if (P.buf > 0) {
    if (P.coy > 0) { P.vy = Q.jump; P.on = null; if (P.magic) { P.magic = 0; P.leap = P.boost = 1; P.vy = 18.5; if (ax) P.vx = ax * Q.run * 1.75; Sound.spring(); burst(P.x, P.y + .3, 26, ['#fff3b0', '#ffcf3a', '#ff9a1e'], 6); } if (P.dizzy > 0) P.vx = -P.vx; P.coy = P.buf = 0; Sound.jump(); burst(P.x, P.y, 6, WET, 2.5); }
    else if (P.air > 0) { P.vy = Q.jump * .88; P.air = 0; P.buf = 0; if (c.freeze === 'flap') G.freeze = 1.6; hero.flap(); Sound.flap(); burst(P.x, P.y + .6, 10, RAINBOW, 3); }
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
      if (P.y < r.y - .05 && py < r.y && !(c.climb && P.y < r.y - 5 * Q.f)) { P.x = r === left ? r.x1 + .3 : r.x0 - .3; P.vx = 0; }
    }
    if (!P.on) for (const w of wins) if (P.vy <= 0 && py >= w.y - .02 && P.y <= w.y && P.x > w.x0 - .25 * Q.k && P.x < w.x1 + .25 * Q.k) { touch(w, w.y); break; }
    if (!P.on && c.climb && P.vy <= 0 && py >= TW.y - .02 && P.y <= TW.y && P.x > TW.x0 - .2 && P.x < TW.x1 + .2) touch(TW, TW.y);
    if (!P.on) for (const s of stones) if (P.vy <= 0 && py >= s.y - .16 && P.y <= s.y && P.x > s.x0 - .28 && P.x < s.x1 + .28) { touch(s, s.y); break; }
    if (!P.on) for (const t of G.tiles) { if (!solid(t)) continue; const y = topOf(t); if (P.vy <= 0 && py >= y - .06 && P.y <= y && Math.abs(P.x - xOf(t)) < t.w / 2 + .3) { touch(t, y); break; } }
  }
  if (c.climb) { climbEnd(dt); return; }
  if (c.facade) { const m = img.w / 2 - .5; if (c.scroll) P.x = clamp(P.x, G.cam - G.W / 2 + .5, G.cam + G.W / 2 - .5); else { P.x = clamp(P.x, -m, m); follow(dt, P.x); } if (P.y > H / 2 - 1.4 * Q.k) { P.y = H / 2 - 1.4 * Q.k; P.vy = Math.min(P.vy, 0); } return; }
  P.x = clamp(P.x, G.cam - G.W / 2 + .5, G.cam + G.W / 2 - .5); if (P.y > H / 2 - 1.2) { P.on = null; P.y = H / 2 - 1.2; P.vy = Math.min(P.vy, 0); }
  for (const o of orbs) if (o.t) seat(o);
  for (const o of orbs) if (o.t && !o.t.pane && Math.abs(P.x - o.x) < .8 && Math.abs(P.y + .85 - o.y) < 1.2) collect(o);
  if (G.atGoal && !hasGem()) rescue(dt);
  if (P.on === right && ready() && P.x > right.x0 + .35) arrive(undefined, dt);
  else if (c.river && P.y < pondY() - .4) { splash(P.x, pondY(), 34); die(); }
  else if (P.y < -H / 2 - 1.6) die();
}
function collect(o) {
  const t = o.t; o.got = true; t.orb = null; o.t = null; if (!t.pane) { t.hold = 3; t.mesh.material = MATS.hold; } G.score += 100; Sound.orb(found()); burst(o.x, o.y, 26, SPARK(), 5); hud();
  if (cfg().climb || o.extra) { o.extra = false; say('Crystal ball!', 1.3); }
  else if (cfg().scroll) { extend(); if (found() === total()) Sound.ready(); say(found() === total() ? 'Full trail unlocked!' : 'The trail grows!', 1.3); }
  else if (found() === total()) { G.score += 300; hud(); say('All crystal balls! +300', 1.7); Sound.ready(); }
}
function touch(o, y) {
  P.y = y; P.on = o; P.air = 1; P.leap = 0; hero.landed(); burst(P.x, y, 7, WET, 2.4);
  if (cfg().climb && o !== left && !o.sill) { landHigh(o, y); return; }
  if (cfg().facade && !o.sill) { // katu: seuraus riippuu kerroksesta, josta velho putosi
    const n = P.from; P.from = 0; P.vy = 0; if (n > 2) die('fall'); else if (n > 0) { P.dizzy = 10; Sound.dizzy(); say('Dizzy! Jumps go the wrong way', 2); } return;
  }
  if (o.sill) { P.from = 6 - o.r; P.vy = 0; if (!openWindow(o)) Sound.land(); return; }
  if (o.stone) { P.vy = 0; o.dip = Math.max(o.dip, .3); Sound.land(); if (!o.used) { o.used = true; G.score += 10; } return; }
  if (!o.L) { P.vy = 0; return; }
  if (cfg().freeze === 'land') G.freeze = .85;
  if (o.pane) { P.vy = 0; if (o.used) Sound.land(); else openPane(o); return; }
  if (!o.used) { o.used = true; G.score += 10; }
  if (o.kind === 'fire') { P.vy = 0; fly(); return; }
  if (o.kind === 'dizzy') hexed();
  if (cfg().bounce) { P.on = null; P.vy = In.j ? 17.5 : 12.5; P.boost = 1; o.dip = .3; Sound.spring(); burst(P.x, y, 8, RAINBOW, 4); if (o.kind === 'crack' && !o.broke) o.broke = .4; return; }
  if (o.kind === 'spring') { P.on = null; P.vy = 19.5; P.boost = 1; o.dip = .4; Sound.spring(); burst(P.x, y, 16, RAINBOW, 5); return; }
  P.vy = 0; Sound.land(); if (o.kind === 'crack' && !o.broke) o.broke = 1.1;
}

/* Pelin kulku */
const END = 3; let hint = '', wait = 0, next = null, sayT = 0;
const later = (s, f) => { wait = s; next = f; };
function say(s, d = 1.7) { $('say').firstElementChild.innerHTML = s; $('say').classList.add('on'); $('say').classList.toggle('hint', s.length > 30); sayT = d; }
function die(why) {
  G.lives--; hud(); Sound.fall(); burst(P.x, Math.max(P.y, G.camY - G.H / 2 + .2), 34, WET.concat('#ffc21f'), 9); P.dizzy = 0; if (why === 'time') say("Time's up!", 1.6); hero.root.visible = false; G.state = 'dead';
  later(1, () => { if (G.lives > 0) { if (why === 'time') begin(); else { spawn(); G.state = 'play'; hud(); } } else { G.state = 'over'; Sound.over(); save(); card(why === 'time' ? "Time's up" : why === 'fall' ? 'A long way down' : 'Washed away', `You reached level ${G.lvl + 1} with ${G.score} points. Your best is ${best}.`, 'Retry level', true); } });
}
/* Yläreunan pallorivi: luvun puuttuvat hohdot tason alussa ja lopputasanteella. Uusi pallo haihtuu rivistä ilmaan. */
let gemsOn = false;
function gemRow(list) {
  const e = $('gems'), s = Math.min(26, (innerWidth - 44) / Math.min(12, Math.max(1, list.length)) / 1.64), rows = Math.ceil(list.length * s * 1.64 / (innerWidth - 32)); e.style.setProperty('--s', s + 'px'); e.innerHTML = list.map(i => `<i data-l="${i}" class="${i === G.lvl ? 'now' : ''}" style="--a:${glow(i)[0]};--b:${glow(i)[1]}"></i>`).join('');
  e.setAttribute('aria-label', `${list.length} glows still missing in this chapter`); const y = $('hud').getBoundingClientRect().bottom + 10; e.style.top = y + 'px'; document.documentElement.style.setProperty('--say', y + rows * (s + 6) + 34 + 'px');
}
function showGems() {
  if (G.fresh && P.on !== G.home) G.fresh = false; if (G.state === 'win') return;
  const on = G.state === 'play' && !!missing(G.lvl).length && (G.fresh || P.on === right && !!chapter(G.lvl)); if (on !== gemsOn) { if (on) gemRow(missing(G.lvl)); hideGems(on); }
}
function hideGems(on) { gemsOn = on; $('gems').classList.toggle('on', on); if (!on) document.documentElement.style.setProperty('--say', '0px'); }
function evaporate() { // pallo paisuu, hajoaa pikseleiksi ja nousee höyrynä; muut liukuvat vierekkäin
  const e = $('gems').querySelector('.now'); if (!e) return; const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, s = b.width; Sound.charm();
  e.classList.remove('now'); if (calm) { e.remove(); return; }
  for (let i = 0; i < 44; i++) { const m = i % 3 === 0, w = document.createElement('div'), z = m ? rnd(s * .7, s * 1.5) : rnd(3, 8), a = rnd(0, 6.28), d = rnd(.4, 2.6) * s, col = SPARK()[i % 4]; w.className = 'wisp'; w.style.cssText = `width:${z}px;height:${z}px;background:${m ? `radial-gradient(circle,${col}cc,${col}00 68%)` : col}`; document.body.append(w);
    const p = (dx, dy, k) => `translate(${x + dx - z / 2}px,${y + dy - z / 2}px) scale(${k})`, up = m ? rnd(1.2, 3.4) * s : rnd(-.6, 1.6) * s;
    w.animate([{ transform: p(0, 0, .3), opacity: 0 }, { transform: p(Math.cos(a) * d * .6, Math.sin(a) * d * .5, 1), opacity: 1, offset: .25 }, { transform: p(Math.cos(a) * d + rnd(-9, 9), Math.sin(a) * d * .6 - up, m ? 2 : .4), opacity: 0 }], { duration: rnd(900, 1700), delay: m ? rnd(120, 420) : 200, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'both' }).onfinish = () => w.remove(); }
  e.animate([{ transform: 'scale(1)', filter: 'none', opacity: 1 }, { transform: 'scale(1.9)', filter: 'brightness(1.6)', opacity: 1, offset: .35 }, { transform: 'scale(2.6) translateY(-30%)', filter: 'blur(6px)', opacity: 0 }], { duration: 750, fill: 'forwards', easing: 'ease-out' })
    .onfinish = () => { const mg = parseFloat(getComputedStyle(e).marginLeft); e.animate([{ width: s + 'px', marginLeft: mg + 'px', marginRight: mg + 'px' }, { width: 0, marginLeft: 0, marginRight: 0 }], { duration: 420, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => { e.remove(); if (!$('gems').children.length) hideGems(false); }; };
}
function advance() { // seuraava keräämätön taso; luvun lopusta palataan puuttuvaan hohtoon tai siirrytään seuraavaan lukuun
  const c = chapter(G.lvl); if (!c) { G.lvl++; begin(); return; } const miss = missing(G.lvl);
  if (miss.length) { const was = G.lvl; G.lvl = miss.find(i => i > was) ?? miss[0]; begin(); if (G.lvl < was) hint = 'This glow is still missing from your collection.'; return; }
  G.lvl = c.b; hideGems(false); const n = CHAPTERS.indexOf(c) + 1;
  { G.state = 'chapter'; card(`Chapter ${n} complete`, `${c.name}: all ${c.b - c.a} glows are yours, with ${G.score} points. The road goes on in chapter ${n + 1}, Walking adventures.`, `Start chapter ${n + 1}`, true); }
}
function win(how) {
  if (how === 'phoenix') G.gift = true; // feeniks tuo pallon mukanaan
  if (chapter(G.lvl) && missing(G.lvl).length) { gemRow(missing(G.lvl)); hideGems(true); if (!owned.has(G.lvl)) { owned.add(G.lvl); G.evap = .7; } }
  // Läpäisytapa tai radan pituus antaa bonuksen, ja jokainen jäljellä oleva sekunti kaksi pistettä.
  const bonus = (how ? { top: 800, row: 800, all: 600, phoenix: 1000, balls: 1200 }[how] : cfg().scroll ? Math.round(len() * 400) : 0) + 2 * Math.floor(Math.max(0, limit() - G.time)); G.score += 200 + bonus; G.state = 'win'; P.vx = 0; hud(); save(); Sound.win();
  if (how !== 'phoenix') Sound.steam();
  say(how ? { top: 'On top of the world! +800', row: 'Full row!', all: `${cfg().facade ? opened.length : panesOpen} windows!`, phoenix: 'Phoenix flight!', balls: 'All six crystal balls!' }[how] : cfg().scroll ? `Trail bonus ${Math.round(len() * 400)}` : 'Made it!', 1.9);
  hint = ''; later(END, advance);
}
function begin() { Object.assign(G, { fresh: true, atGoal: false, gift: false, pend: '', nag: 0, evap: 0 }); hideGems(false); tintGlow(); build(); Sound.music(cfg().music || ''); Sound.rain(dripM.visible); if (G.lvl >= 12) upper = true; U.flash.value = .7; spawn(); G.time = 0; P.dizzy = 0; G.home = P.on; G.state = 'play'; hud(); say(title()); hint = cfg().tip ? cfg().tip : cfg().facade && cfg().scroll ? 'Find 6 crystal balls, open 11 windows on one row, or wake the phoenix.' : cfg().facade ? 'Open 16 windows or one full row. One of them hides magic. Mind the fall!' : cfg().panes ? 'Land on a sill to stop the window. Some hide crystal balls.' : ''; const ch = chapter(G.lvl); if (ch && G.lvl === ch.a) { hint = [title(), hint].filter(Boolean); say(`<b>Chapter ${CHAPTERS.indexOf(ch) + 1}</b> ${ch.name}`, 2.2); } document.activeElement?.blur?.(); }
function save() { if (G.score > best) { best = G.score; try { localStorage.setItem('wizard-adventures.best', best); } catch (e) {} } }
/* Pistelaskuri ZX Spectrumin 8x8-merkeillä ja väreillä */
const ZX = { 0: '003C464A52623C00', 1: '0018280808083E00', 2: '003C42023C407E00', 3: '003C420C02423C00', 4: '00081828487E0800', 5: '007E407C02423C00', 6: '003C407C42423C00', 7: '007E020408101000', 8: '003C423C42423C00', 9: '003C42423E023C00',
  S: '003C403C02423C00', C: '003C424040423C00', O: '003C424242423C00', R: '007C42427C444200', E: '007E407C40407E00', H: '0042427E42424200', I: '003E080808083E00', T: '00FE101010101000', M: '0042665A42424200', ':': '0000001000001000' };
let shown = 0, secs = 0;
function zx() {
  const c = $('score'); let g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 108, 32);
  const put = (s, x, y, ink) => { g.fillStyle = ink; [...s].forEach((ch, i) => { const b = ZX[ch]; if (b) for (let r = 0; r < 8; r++) { const v = parseInt(b.substr(r * 2, 2), 16); for (let k = 0; k < 8; k++) if (v >> 7 - k & 1) g.fillRect(x + i * 8 + k, y + r, 1, 1); } }); };
  const n = v => String(Math.min(999999, v | 0)).padStart(6, '0');
  put('SCORE', 6, 2, '#00ffff'); put(n(shown), 54, 2, shown < G.score ? '#ffff00' : '#ffffff'); put('HI', 30, 12, '#ff00ff'); put(n(Math.max(best, shown)), 54, 12, '#00ff00');
  const t = Math.max(0, Math.ceil(limit() - G.time)), low = t <= 20; const e = $('clock'); g = e.getContext('2d'); g.clearRect(0, 0, 32, 8); put(`${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`, 0, 0, low ? t % 2 ? '#ff3b30' : '#ffffff' : '#ffff00'); secs = t; // aika on omassa ruudussaan vasemmalla
  c.setAttribute('aria-label', `Score ${G.score}, best ${Math.max(best, G.score)}`);
}
const title = () => `<b>${G.lvl + 1}</b> ${cfg().name}`;
function hud() {
  zx();
  $('lives').innerHTML = [0, 1, 2].map(i => `<i class="${i < G.lives ? '' : 'off'}"></i>`).join(''); $('lives').setAttribute('aria-label', `${G.lives} lives`);
  $('orbs').classList.toggle('win', !!cfg().facade || !!cfg().need || !!cfg().river);
  const dots = found() ? `<i class="got"></i>${found() > 1 ? `<u>${found()}</u>` : ''}` : '<i></i>'; // kuinka monta tämän tason palloa on löytynyt
  if (cfg().river) { $('orbs').innerHTML = dots + `<span><u>${caught}</u> <s>fish</s></span>`; $('orbs').setAttribute('aria-label', `${caught} fish caught`); }
  else if (cfg().climb) { const h = Math.max(0, Math.round((P.y - left.y) / Q.f * 1.5)); $('orbs').innerHTML = dots + `<span><u>${TW.only ? 3 : TW.run}</u>/3 <s>ladders</s></span><span><u id="alt-m">${h}</u> <s>m up</s></span>`; $('orbs').setAttribute('aria-label', `${TW.run} of 3 ladders in a row, ${h} metres up`); }
  else if (cfg().facade && cfg().orbs) { $('orbs').innerHTML = orbs.map((o, i) => `<i class="${i < found() ? 'got' : ''}"></i>`).join('') + `<em><u>${bestRow()}</u>/${ROW} <s>row</s></em>`; $('orbs').setAttribute('aria-label', `${found()} of 6 crystal balls, best row ${bestRow()} of ${ROW}`); }
  else if (cfg().facade) { $('orbs').innerHTML = (cfg().gems ? dots : '') + `<span><u>${opened.length}</u>/${need()} <s>windows</s></span><span><u>${bestRow()}</u>/11 <s>row</s></span>`; $('orbs').setAttribute('aria-label', `${opened.length} of ${need()} windows open, best row ${bestRow()} of 11`); }
  else { $('orbs').innerHTML = orbs.slice(0, total()).map((o, i) => `<i class="${i < found() ? 'got' : ''}"></i>`).join('') + (cfg().panes && cfg().need ? `<em><u>${panesOpen}</u>/${need()} <s>windows</s></em>` : ''); $('orbs').setAttribute('aria-label', `${found()} of ${total()} crystal balls`); }
  $('touch').classList.toggle('on', G.state === 'play' || G.state === 'dead' || G.state === 'win');
}
const KEYS = () => document.body.classList.contains('touch') ? 'Move with the arrows on the left and jump on the right. Tap jump again in the air to use your magic wings.' : 'Move with the arrow keys or A and D. Jump with space, and press it again in the air to use your magic wings. P pauses.';
function card(h, p, go, alt) { $('ttl').textContent = h; $('txt').textContent = p; $('go').textContent = go; $('alt').hidden = !alt; $('alt').textContent = G.state === 'menu' ? 'Back' : 'Start over'; $('keys').textContent = KEYS(); $('keys').hidden = G.state === 'over' || G.state === 'done' || G.state === 'chapter'; $('panel').hidden = false; $('hud').hidden = G.state === 'menu'; hud(); $('go').focus({ preventScroll: true }); }
function pause() { if (G.state !== 'play') return; G.state = 'pause'; Sound.sleep(true); card('Paused', 'The rain is waiting for you.', 'Continue', true); }
/* Luku 2 avautuu omana sivunaan pelin päälle. Pisteet ja elämät kulkevat viesteinä, ja tämä sivu lepää sillä aikaa. */
let frame = null, sub = null;
function openChapter(o) {
  Title.hide(); $('panel').hidden = true; $('hud').hidden = true; hideGems(false); $('touch').classList.remove('on'); $('say').classList.remove('on'); next = null; G.state = 'away'; Sound.music(''); Sound.sleep(true); sub = { lvl: 24, score: 0, lives: 3, ...o };
  frame?.remove(); frame = document.createElement('iframe'); frame.id = 'chapter'; frame.title = 'Chapter 2'; frame.allow = 'autoplay'; frame.src = 'chapter2.html'; frame.onload = () => frame?.focus(); document.body.append(frame);
}
addEventListener('message', e => {
  if (!frame || e.source !== frame.contentWindow || !e.data) return; const d = e.data;
  if (d.wiz === 'ready') { frame.contentWindow.postMessage({ wiz: 'start', ...sub, on: Sound.on, picker }, '*'); frame.focus(); }
  if (d.wiz === 'state') sub = { lvl: d.lvl | 0, score: d.score | 0, lives: d.lives | 0 };
  if (d.wiz === 'back') { frame.remove(); frame = sub = null; try { best = Math.max(best, +localStorage.getItem('wizard-adventures.best') || 0); } catch (x) {} if (d.on !== Sound.on) $('mute').click(); window.focus(); G.state = 'over'; if (d.lvl == null) press(true); else { upper = false; press(false); G.lvl = clamp(d.lvl | 0, 0, 23); G.score = d.score | 0; G.lives = clamp(d.lives | 0, 1, 3); begin(); } }
});
function press(again) {
  if (G.state === 'chapter' && !again) { openChapter({ score: G.score, lives: Math.max(1, G.lives) }); return; }
  Title.hide();
  Sound.start(); Sound.sleep(false); $('panel').hidden = $('hud').hidden = false; $('panel').hidden = true; In.l = In.r = In.j = 0;
  if (G.state === 'pause' && !again) { G.state = 'play'; hud(); document.activeElement?.blur?.(); return; }
  next = null;
  if (again) { upper = false; owned.clear(); } if (again) Object.assign(G, { lvl: 0, score: 0, lives: 3 }); else if (G.state === 'over') Object.assign(G, { lives: 3, score: 0 }); else if (G.state === 'done') G.lives = 3;
  begin();
}
$('go').onclick = () => press(false); $('alt').onclick = () => { if (G.state === 'menu') { $('panel').hidden = true; intro(); } else press(true); }; $('pause').onclick = pause;
const icon = () => $('mute').innerHTML = `<svg viewBox="0 0 20 20"><path d="M2 7h4l5-4v14l-5-4H2z"/><path d="${Sound.on ? 'M13 6q4 4 0 8M15.5 3.5q7 6.5 0 13' : 'M13 7l6 6M19 7l-6 6'}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
$('mute').onclick = e => { Sound.toggle(); icon(); e.currentTarget.blur(); }; icon();

/* Salainen koodi: kun pelin aikana kirjoittaa "pick", F1–F12 vievät suoraan tasoille 1–12, ja tason 13 saavuttamisen jälkeen tasoille 13–24. */
let typed = '', picker = false, upper = false, f12 = -1e4;
addEventListener('keydown', e => {
  if (G.state === 'menu' || G.state === 'away' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const f = /^F(\d+)$/.exec(e.key);
  const twice = picker && f && f[1] === '12' && !e.shiftKey && e.timeStamp - f12 < 700; f12 = f && f[1] === '12' ? e.timeStamp : -1e4; // F12 kahdesti = seuraava luku
  if (twice || picker && f && f[1] === '1' && e.shiftKey) { e.preventDefault(); openChapter({ score: G.score, lives: Math.max(1, G.lives) }); return; }
  if (picker && f && f[1] <= 12) {
    e.preventDefault(); G.lvl = +f[1] - 1 + (upper ? 12 : 0); if (G.lives < 1) Object.assign(G, { lives: 3, score: 0 });
    next = null; In.l = In.r = In.j = 0; $('panel').hidden = true; $('hud').hidden = false; Sound.start(); Sound.sleep(false); begin(); return;
  }
  if (e.key.length !== 1) return; typed = (typed + e.key.toLowerCase()).slice(-4);
  if (typed === 'pick') { picker = true; typed = ''; if (G.state === 'pause') press(false); hint = ''; say(`F1–F12: levels ${upper ? '13–24' : '1–12'}, F12 twice: chapter 2`, 3); } // koodin p-kirjain ehti pysäyttää pelin
});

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
  if (c.lo) { lerpC(U.lo, c.lo, k); lerpC(U.hi, c.hi, k); lerpC(U.win, c.win, k); } U.night.value += (c.night - U.night.value) * k;
  U.t.value += dt * (calm ? .35 : 1);
  U.flash.value *= Math.exp(-7 * dt); if (c.storm && G.state === 'play' && (bolt -= dt) < 0) { bolt = rnd(5, 11); U.flash.value = calm ? .12 : .5; Sound.thunder(); }
  const cx = calm ? 0 : (P.x - G.cam) / G.W; U.shift.value += (cx - U.shift.value) * (1 - Math.exp(-2 * dt)); cam.position.x = G.cam + U.shift.value * .9; U.scroll.value = G.cam / G.W * .36; cam.position.y = .7; if (cfg().facade || cfg().river) { cam.position.set(G.cam, G.camY, cam.position.z); cam.rotation.set(0, 0, 0); U.fit.value.set(G.W / view.w, G.H / view.h, (G.cam - view.x) / view.w, (view.y - G.camY) / view.h); } else { cam.lookAt(G.cam + U.shift.value * .25, 0, 0); U.fit.value.set(G.W / view.w, G.H / view.h, G.cam * .3 / view.w, 0); }
  const lit = Math.min(1, (c.light ?? 1) + U.flash.value * 2); hemi.intensity = (.62 - .12 * U.night.value) * lit; sun.intensity = (.5 - .08 * U.night.value) * lit;
  lamp.intensity = c.light < .3 ? 1.5 : 0; lamp.position.set(P.x + P.face * .5, P.y + 1.4, 2.6);
  for (const k of ['ghost0', 'ghost1']) { const q = ghostT(k), a = q > 2.5 ? .1 : q > 1.8 ? .45 + .4 * Math.abs(Math.cos((q - 1.8) * 9)) : Math.min(.92, .2 + q * 4); for (const m of MATS[k]) m.opacity = a; }

  for (const t of G.tiles) if (t.pane) { const x = xOf(t), y = topOf(t), e = 1 - Math.pow(1 - t.a, 3), p = t.pane; t.mesh.position.set(x, y, 0); t.trail.position.set(x, y, -1); t.trail.rotation.x = t.L.up ? Math.PI : 0; t.mesh.scale.setScalar(t.born + .001); p.l.rotation.y = -e * 2; p.r.rotation.y = e * 2; p.room.visible = p.glow.visible = t.a > 0; }
  for (const t of G.tiles) if (!t.pane) { if (t.lad) { const x = xOf(t), y = topOf(t); t.mesh.position.set(x, y, -.05); t.trail.position.set(x, y - .1, -.8); continue; } const x = xOf(t), y = topOf(t), sh = t.broke > 0 && t.broke < 9 ? rnd(-.05, .05) : 0; t.mesh.position.set(x + sh, y - t.h / 2, -.1); t.trail.position.set(x, t.L.up ? y - t.h + .1 : y - .1, -.8); t.trail.rotation.x = t.L.up ? Math.PI : 0; if (t.kind === 'ghost0' || t.kind === 'ghost1') t.trail.visible = false; if (t.born < 1) t.mesh.scale.set(t.w * t.born + .01, t.h * t.born + .01, t.w * .8); else if (t.mesh.scale.x !== t.w) t.mesh.scale.set(t.w, t.h, t.w * .8); }
  orbs.forEach((o, i) => { if (o.show > 0) { o.show -= dt; o.y += dt * 1.1 * Q.f; } o.m.visible = !!o.st || !!o.t && !o.t.pane || o.show > 0; o.m.scale.setScalar(o.show > 0 ? Q.f * .9 * Math.min(1, o.show * 3) : cfg().climb ? .8 * Q.f : o.st ? (o.pop ?? 1) * (holdT > 2 && inView(o.st) ? 1 - .16 * (.5 + .5 * Math.sin(holdT * 22)) : 1) || .001 : 1); if (o.t) seat(o); o.m.position.set(o.x, o.y, o.show > 0 ? .9 : .15); o.ball.rotation.y = G.t * .7 + i; });
  for (const w of wins) if (w.l) { const e = 1 - Math.pow(1 - w.a, 3); w.l.rotation.y = -e * 2; w.rr.rotation.y = e * 2; }
  drawHints(); if (c.river) drawRiver(); if (c.climb) drawTower();
  cloud.g.visible = cloud.on;
  const M = G.H * .62, DW = G.W + 4; let moving = G.state !== 'pause';
  drips.forEach((d, i) => {
    if (moving) { const f = dt * G.flow; rhythm(d, d.base, .7, f); d.y -= d.v * f * (c.up ? -1 : 1); d.x += (G.wind || 0) * f * 1.3; if (d.y > M + .1) { d.y = -M; d.x = rnd(0, DW); } if (d.y < -M) { d.y = M; d.x = rnd(0, DW); } }
    dummy.rotation.set(0, 0, 0); dummy.position.set(((d.x - G.cam * .55) % DW + DW) % DW - DW / 2 + G.cam, d.y, d.z); dummy.scale.set(d.s, d.s, .05); dummy.updateMatrix(); dripM.setMatrixAt(i, dummy.matrix);
    dummy.position.y += d.s / 2; dummy.scale.set(d.s * .9, d.len, 1); dummy.updateMatrix(); dripT.setMatrixAt(i, dummy.matrix);
  });
  dripM.instanceMatrix.needsUpdate = dripT.instanceMatrix.needsUpdate = true;
  puffs.forEach((p, i) => { if (p.l > 0 && moving) { p.l -= dt; p.vy -= 13 * dt; p.x += p.vx * dt; p.y += p.vy * dt; } const s = p.l > 0 ? p.s * Math.min(1, p.l * 3) : 0; dummy.position.set(p.x || 0, p.y || 0, p.z || 0); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(s || 1e-5); dummy.updateMatrix(); puffM.setMatrixAt(i, dummy.matrix); });
  puffM.instanceMatrix.needsUpdate = true;

  if (moving) hero.update(dt, { vx: P.lad ? P.climbing * 5 : P.vx * 7.2 / Q.run, vy: P.on ? 0 : P.vy * 14.6 / Q.jump, ground: !!P.on, face: P.face, cheer: G.state === 'win' || G.state === 'done', menu: G.state === 'menu', dizzy: G.state === 'play' ? P.dizzy : 0 });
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
  if (sayT > 0 && (sayT -= dt) <= 0) { $('say').classList.remove('on'); if (hint && hint.length && G.state === 'play') { const h = Array.isArray(hint) ? hint.shift() : hint; if (!Array.isArray(hint)) hint = ''; say(h, h.length > 30 ? 4 : 1.8); } }
  showGems(); if (G.evap > 0 && G.state === 'win' && (G.evap -= dt) <= 0) evaporate();
}
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; if (G.state === 'away') return; tick(dt); draw(dt); }

addEventListener('resize', resize); resize(); spawn();
const intro = () => Title.show(() => press(false), () => {
  Sound.start(); Sound.sleep(false); Sound.music(cfg().music || '');
  card('How to play', $('txt').dataset.how, 'Play', true); if (best) $('keys').textContent += ` Your best: ${best}.`;
});
$('txt').dataset.how = $('txt').textContent; intro();
window.claude?.hot?.snapshot?.(() => ({ lvl: G.lvl, score: G.score, lives: G.lives, on: G.state !== 'menu', sub }));
const wake = d => { if (d && d.sub) { openChapter(d.sub); return; } if (d && d.on && d.lives > 0) { Title.hide(); G.lvl = d.lvl; G.score = d.score; G.lives = d.lives; build(); spawn(); G.state = 'pause'; card('Paused', 'The game was updated. Carry on from the same level.', 'Continue', true); } };
window.claude?.hot?.ready ? window.claude.hot.ready(wake) : wake(window.claude?.hot?.data);
window.wizardGame = { get holdT() { return holdT; }, U, phx: phoenix.root, G, P, In, tick, draw, jump, cam, xOf, topOf, press, LEVELS, orbs, wins, Q, wx, wy, get opened() { return opened; }, get magic() { return magic; }, set magic(v) { magic = v; }, get right() { return right; }, begin, get panesOpen() { return panesOpen; }, stones, school, boulders, get caught() { return caught; }, get rockN() { return rockN; }, get fishN() { return fishN; }, leapFish, TW, owned, openChapter, get frame() { return frame; }, missing, hasGem, glow, rescue, get picker() { return picker; }, solid, intro };
requestAnimationFrame(loop);
}
