// Luku 2, Walking adventures: velho kulkee maata pitkin. Tasot jatkavat numerointia 25:stä.
{
const $ = id => document.getElementById(id), T = THREE, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, inside = parent !== window, tell = m => { if (inside) parent.postMessage(m, '*'); };

/* Tasot. img = taustakuva ja sen koko, ground = kulkutason korkeus kuvassa (px), glow = pallojen oma hohto [sisä, ulko], time = aikaraja (s),
   bolts = pallosalamat: speed = nopeudet (yks/s), wait = väli (s), high = korkealla lentävien osuus, every = joka monesko väistetty muuttuu kristallipalloksi. */
const DUSK = ['#ffd9b0', '#5b86dc', '#49cdbb', '#ffe9b8', '#8f6be8', '#ff8f8a'], NORTH = ['#1c4f86', '#0b1238', '#2fdc9c', '#93ffd0', '#2f78e0', '#8a62f5'], FIRST = 24, LEVELS = [
  { name: 'The old wall', balls: 5, music: 'music-4.mp3', img: WALL, size: [1344, 896], ground: 569, sky: WALL_SKY, hz: .76, pal: DUSK, glow: ['#ff4fb4', '#ff8f1a'], time: 90, bolts: { speed: [4.5, 12], wait: [.75, 1.7], high: .38, every: 3 },
    tips: ['Jump over the lightning, duck under the high ones.', 'Every third dodged bolt becomes a crystal ball. Step back and grab it!'] },
  { name: 'Ridge run', music: 'music-5.mp3', img: RIDGE_IMG, size: [2608, 956], ground: 628, scroll: 'ridge', sky: RIDGE_SKY, hz: .7, pal: DUSK, balls: 3, glow: ['#ff5a3d', '#ffd23f'], time: 300, bolts: { speed: [5, 9.5], wait: [1.3, 2.5], high: .3, every: 3 },
    tips: ['Dodged bolts turn into stones. Every third is a crystal ball!', 'Walk into stones to pick up three, and jump over the rest.', 'Stand on a stone and the low bolts pass under you.'] },
  { name: 'Snow globe', music: 'music-6.mp3', globe: true, zoom: 1.2, balls: 2, glow: ['#c8ff3d', '#2fd6ff'], time: 180, wet: ['#ffffff', '#e6f1ff', '#bcd6f7'],
    tips: ['Walk through the snow twice to clear it.', 'A crystal ball turns up when all the snow is gone.'] },
  { name: 'Around the dome', music: 'music-6.mp3', globe: true, ring: true, zoom: 1.2, balls: 3, glow: ['#ffe14d', '#9b5cff'], time: 180, wet: ['#ffffff', '#e6f1ff', '#bcd6f7'], bolts: { speed: [7, 10.5], wait: [1.8, 3.2], high: .35, every: 3 },
    tips: ['Keep running and go all the way around the dome!', 'Every third dodged bolt becomes a crystal ball. Clear the snow too!'] },
  { name: 'Jack Frost', music: 'music-7.mp3', img: FROST_IMG, size: [3200, 941], ground: 806, scroll: 'frost', sky: FROST_SKY, hz: .36, pal: NORTH, balls: 3, glow: ['#3dffd0', '#ff4fb4'], time: 180, wet: ['#ffffff', '#e6f1ff', '#bcd6f7'],
    tips: ['Dig up ice blocks and carry them to the far right.', 'Six blocks make the stairs. Find a crystal ball too!'] }
];
const scroll = () => !!cfg().scroll, area = () => cfg().scroll === 'ridge' ? ridge : frost; // vieritettävä taso ja sen oma tiedosto
const ring = () => !!cfg().ring, lap = () => Globe.path(G.W, G.H).L, M = (x, y) => ring() ? Globe.path(G.W, G.H).at(x, y) : [x, y, 0], off = (a, b) => { if (!ring()) return a - b; const L = lap(); return ((a - b) % L + 1.5 * L) % L - L / 2; }; // tasolla 28 x = matka lasin pintaa pitkin ja y = korkeus pinnasta; M muuttaa ne maailman koordinaateiksi
const NO = 6, END = 3, SIZE = .82, GRAV = 29, RUN = 4.8, JUMP = 14.6, LOW = .52, HIGH = 1.88, WET = ['#ffffff', '#e8dcc4', '#b9a58a'], BOLT = ['#ffffff', '#cfe4ff', '#8fb4ff', '#b48cff'];
const G = { snow: 0, round: 0, W: 30, H: 17, state: 'load', lvl: 0, lives: 3, score: 0, time: 0, t: 0, y0: 0, got: 0 }, P = { x: 0, y: 0, vx: 0, vy: 0, on: true, face: 1, air: 1, coy: 0, buf: 0, duck: false, safe: 0, z: .25 }, In = { l: 0, r: 0, j: 0, d: 0 };
const cfg = () => LEVELS[G.lvl], glow = i => LEVELS[i].glow, owned = new Set(), missing = () => LEVELS.map((_, i) => i).filter(i => LEVELS[i] && !owned.has(i)), balls = () => cfg().balls || NO, wet = () => cfg().wet || WET, limit = () => cfg().time;
let best = 0; try { best = +localStorage.getItem('wizard-adventures.best') || 0; } catch (e) {}

/* Näyttämö: valokuva peittää ruudun, sen päällä pilvet ja pilvien varjot liikkuvat hitaasti */
let renderer;
try { renderer = new T.WebGLRenderer({ canvas: $('c'), antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('panel').hidden = false; $('txt').textContent = 'This game needs WebGL. Try another browser or turn on hardware acceleration.'; $('go').hidden = true; throw e; }
const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 1, 200), world = new T.Group(); scene.add(world);
const lamp = new T.PointLight('#9fc0ff', 0, 8, 1.6), sun = new T.DirectionalLight('#ffe9cf', .6); sun.position.set(6, 9, 9); scene.add(new T.HemisphereLight('#fff6e8', '#8a7560', .68), sun, lamp);
const U = { img: { value: null }, fit: { value: new T.Vector2(1, 1) }, t: { value: 0 }, air: { value: 1 }, dx: { value: 0 }, sk: { value: 0 }, hz: { value: 0 }, cx: { value: 0 }, asp: { value: 1 }, mask: { value: null }, pal: { value: Array.from({ length: 6 }, () => new T.Color()) }, flash: { value: 0 } };
const back = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,1.,1.);}', fragmentShader: `
  precision highp float;uniform sampler2D img;uniform vec2 fit;uniform float t,flash,air,dx,sk,hz,cx,asp;uniform sampler2D mask;uniform vec3 pal[6];varying vec2 v;
  float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
  float fb(vec2 p){return vn(p)*.55+vn(p*2.1+4.)*.3+vn(p*4.3+9.)*.15;}
  // Revontulet kuten luvun 1 tasoilla: pehmeitä verhoja, jotka elävät hitaasti
  vec3 glow(float x,float y){
    vec3 c=mix(pal[0],pal[1],smoothstep(-.05,1.05,y+.07*sin(x*.8+t*.09)));
    for(int i=0;i<4;i++){float k=float(i);
      float w=vn(vec2(x*.75+k*7.3-t*.035,t*.07+k*3.)),yc=.02+k*.21+.13*sin(x*(.7+k*.17)+t*(.10+k*.025)+k*2.1)+.24*(w-.5)+.045*sin(x*(3.1+k*.6)+t*.21+k*4.)+.02*sin(x*7.3-t*.17+k),d=y-yc;
      float band=smoothstep(-.06,.04,d)*exp(-max(d,0.)*(2.9+k*.4)),fx=x+d*.12*sin(t*.07+k),ray=.12+1.25*smoothstep(.12,.9,vn(vec2(fx*5.5+k*9.+w*2.,t*.16+k)))*(.45+.95*vn(vec2(fx*19.+w*4.,t*.12+k*5.))),pulse=.7+.3*sin(t*.23+k*1.9+x*.4);
      vec3 q=i==0?pal[2]:i==1?pal[3]:i==2?pal[4]:pal[5];c=mix(c,q,min(1.,band*ray*pulse*1.15));}
    return c+(h2(gl_FragCoord.xy)-.5)/160.;}
  void main(){
    vec2 c=(v-.5)*fit+.5;c.x+=dx;vec4 q=texture2D(img,c);vec3 g=q.rgb;if(sk>.5){vec3 n=glow((v.x-.5)*asp*1.3+cx,(v.y-hz)/(1.-hz)*.95);g=sk>1.5?mix(n,g,q.a):mix(g,mix(n,g,.2),texture2D(mask,c).r);} // kuvan taivas 20 %, takana revontulet
    float y=1.-c.y;
    float cl=smoothstep(.42,.8,fb(vec2(c.x*3.2-t*.018,y*11.+t*.004)));
    g=mix(g,vec3(.93,.90,.87),air*cl*.55*smoothstep(.17,.03,y)); // pilvet taivaalla
    float fog=smoothstep(.48,.85,fb(vec2(c.x*4.-t*.026+3.,y*15.)));g=mix(g,vec3(.80,.79,.79),air*fog*.34*smoothstep(.08,.15,y)*smoothstep(.31,.2,y)); // usvaa vuorilla
    float sh=smoothstep(.4,.75,fb(vec2(c.x*2.2-t*.03,y*2.6+8.)));g*=1.+air*(.07-.17*sh)*smoothstep(.2,.34,y); // pilvien varjot maassa
    gl_FragColor=vec4(g+flash*vec3(.5,.56,.7),1.);}` }));
back.frustumCulled = false; back.renderOrder = -10; scene.add(back);
const hero = Hero.create(), rig = new T.Group(); rig.add(hero.root); world.add(rig); G.cam = 0; // rig kääntää velhon lasin pinnan suuntaan hero.root.scale.setScalar(SIZE);
function canvasTex(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return new T.CanvasTexture(c); }
const shadow = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 31); q.addColorStop(0, 'rgba(24,16,10,.62)'); q.addColorStop(1, 'rgba(24,16,10,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }) })); rig.add(shadow);

/* Kristallipallot, samat kuin luvussa 1 */
const orbs = [], ballM = new T.MeshPhongMaterial({ shininess: 160, specular: '#ffffff', color: '#e4e0f2', emissive: '#4a2a80', emissiveIntensity: .16, map: canvasTex(128, 64, (g, w, h) => {
  g.fillStyle = '#f4f2fb'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 34; i++) { const x = rnd(0, w), y = rnd(0, h); g.fillStyle = ['rgba(255,255,255,.9)', 'rgba(150,140,190,.5)', 'rgba(222,232,250,.7)'][i % 3]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + rnd(-18, 18), y + rnd(-14, 14)); g.lineTo(x + rnd(-18, 18), y + rnd(-14, 14)); g.fill(); } }) });
const auraM = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(64, 64, () => {}) });
for (let i = 0; i < NO; i++) { const m = new T.Group(), ball = new T.Mesh(new T.SphereGeometry(.3, 26, 20), ballM), base = new T.Mesh(new T.CylinderGeometry(.13, .21, .13, 20), new T.MeshLambertMaterial({ color: '#f7b52c' })), aura = new T.Mesh(new T.PlaneGeometry(2.1, 2.1), auraM); base.position.y = -.31; aura.position.z = -.35; m.add(aura, base, ball); m.visible = false; world.add(m); orbs.push({ m, ball, base, on: false, show: 0 }); }
let tone = ['#ffffff', '#ffffff']; const SPARK = () => ['#ffffff', '#f2eefc', ...tone];
function tint() {
  tone = glow(G.lvl); const [a, b] = tone, g = auraM.map.image.getContext('2d'), q = g.createRadialGradient(32, 32, 8, 32, 32, 32); q.addColorStop(0, a); q.addColorStop(.3, a + 'd0'); q.addColorStop(.52, b + '90'); q.addColorStop(1, b + '00'); g.clearRect(0, 0, 64, 64); g.fillStyle = q; g.fillRect(0, 0, 64, 64); auraM.map.needsUpdate = true; ballM.emissive.set(b);
  const st = document.documentElement.style; st.setProperty('--g1', a); st.setProperty('--g2', b);
}

/* Pallosalamat: kahdeksan valmiiksi piirrettyä purkausta vaihtuu satunnaisesti, ytimen ympärillä sykkii hehku */
const ARCS = Array.from({ length: 8 }, () => canvasTex(256, 256, g => {
  g.translate(128, 128); g.lineCap = g.lineJoin = 'round'; g.globalCompositeOperation = 'lighter';
  const q = g.createRadialGradient(0, 0, 4, 0, 0, 62); q.addColorStop(0, '#ffffff'); q.addColorStop(.42, '#e4f0ff'); q.addColorStop(.72, 'rgba(130,170,255,.75)'); q.addColorStop(1, 'rgba(110,90,255,0)'); g.fillStyle = q; g.fillRect(-64, -64, 128, 128);
  const zig = (x, y, a, n, w) => { const p = [[x, y]]; for (let i = 0; i < n; i++) { a += rnd(-.75, .75); x += Math.cos(a) * 13; y += Math.sin(a) * 13; p.push([x, y]); if (n > 3 && Math.random() < .3) zig(x, y, a + rnd(-1, 1), 2, w * .6); }
    for (const [c, k] of [['rgba(120,90,255,.35)', 5], ['rgba(150,190,255,.8)', 2.4], ['#ffffff', 1]]) { g.strokeStyle = c; g.lineWidth = w * k; g.beginPath(); p.forEach(([u, v], i) => g[i ? 'lineTo' : 'moveTo'](u, v)); g.stroke(); } };
  for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + rnd(-.3, .3); zig(Math.cos(a) * 26, Math.sin(a) * 26, a, 3 + (Math.random() * 4 | 0), rnd(1.4, 2.6)); }
}));
const haloT = canvasTex(64, 64, g => { const q = g.createRadialGradient(32, 32, 2, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.9)'); q.addColorStop(.35, 'rgba(255,255,255,.42)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); });
const bolts = Array.from({ length: 7 }, () => { const halo = new T.Sprite(new T.SpriteMaterial({ map: haloT, color: '#5a4dff', transparent: true, depthWrite: false })), arc = new T.Sprite(new T.SpriteMaterial({ map: ARCS[0], transparent: true, depthWrite: false })), lit = new T.Sprite(new T.SpriteMaterial({ map: haloT, color: '#a9c4ff', transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .6 })); halo.visible = arc.visible = lit.visible = false; world.add(halo, lit, arc); return { halo, arc, lit, on: false }; });

/* Pikselihiukkaset ja höyry */
const NP = 240, puffs = Array.from({ length: NP }, () => ({ l: 0 })), dummy = new T.Object3D(), ink = new T.Color(), puffM = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial(), NP); let pi = 0; puffM.frustumCulled = false; world.add(puffM);
for (let i = 0; i < NP; i++) puffM.setColorAt(i, ink.set('#ffffff'));
function burst(x, y, n, cols, pow = 5) { [x, y] = M(x, y); for (let i = 0; i < n; i++) { const p = puffs[pi = (pi + 1) % NP], a = rnd(0, 6.28), s = rnd(.2, 1) * pow; Object.assign(p, { x, y, z: rnd(.2, 1), vx: Math.cos(a) * s, vy: Math.sin(a) * s + pow * .35, l: rnd(.4, .95), s: rnd(.07, .2) }); puffM.setColorAt(pi, ink.set(cols[Math.random() * cols.length | 0])); } puffM.instanceColor.needsUpdate = true; }
const steam = Array.from({ length: 60 }, () => { const m = new T.Sprite(new T.SpriteMaterial({ map: haloT, transparent: true, depthWrite: false })); m.visible = false; world.add(m); return { m, l: 0 }; }); let si = 0;
function puff(x, y, col, size, life, up) { const p = steam[si = (si + 1) % steam.length]; Object.assign(p, { x, y, l: life, max: life, size, vx: rnd(-.5, .5), up: up * rnd(.7, 1.3), ph: rnd(0, 6.28), a: rnd(.45, .85) }); p.m.material.color.set(col); }

/* Koko: koko matka mahtuu ruudulle, kuva ei vieri */
const texs = {}, pic = (k, src, wrap) => { if (texs[k]) return texs[k]; const x = texs[k] = new T.Texture(), i = new Image(); x.minFilter = T.LinearFilter; x.generateMipmaps = false; if (wrap) x.wrapS = T.RepeatWrapping; i.onload = () => { x.image = i; x.needsUpdate = true; }; i.src = src; return x; };
function scene2() {
  const c = cfg(); U.air.value = c.globe || c.scroll ? 0 : .4; frost.group.visible = c.scroll === 'frost'; ridge.group.visible = c.scroll === 'ridge'; U.sk.value = c.globe ? 2 : c.sky ? 1 : 0; U.asp.value = G.W / G.H; U.cx.value = 0; if (c.globe) NORTH.forEach((p, i) => U.pal.value[i].set(p)); if (c.sky) { U.hz.value = c.hz; c.pal.forEach((p, i) => U.pal.value[i].set(p)); U.mask.value = pic('m' + G.lvl, c.sky, true); } U.dx.value = 0; if (!c.scroll) { G.cam = 0; world.position.x = 0; } snowF.visible = snowB.visible = flakes.visible = !!c.globe; Globe.ring = !!c.ring; Globe.pk = ''; document.body.classList.toggle('mid', !!(c.ring || c.scroll)); if (c.globe) { globeScene(); return; }
  const [iw, ih] = c.size, s = c.scroll ? G.H / ih : Math.max(G.W / iw, G.H / ih); U.fit.value.set(G.W / (iw * s), G.H / (ih * s)); G.y0 = (ih / 2 - c.ground) * s;
  U.img.value = pic(G.lvl, c.img, !!c.scroll);
}
const xR = () => scroll() ? area().F.len : ring() ? lap() / 2 : cfg().globe ? Globe.geo(G.W, G.H).half - .45 : G.W / 2 - .6, xL = () => scroll() ? 0 : -xR(), goalX = () => cfg().globe || scroll() ? 1e9 : G.W / 2 - 1.5, startX = () => scroll() ? G.sx || 2.2 : ring() ? .9 - Globe.geo(G.W, G.H).half : cfg().globe ? xL() + .3 : -G.W / 2 + (G.W > 22 ? 2.4 : 1.7);
function resize() {
  const w = innerWidth, h = innerHeight; if (!w || !h) return; Globe.ring = ring(); const a = w / h, was = xR(), y = G.y0, W = clamp(17 * a, 15, 36) * (cfg().zoom || 1);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, w > 1500 ? 1.5 : 2)); renderer.setSize(w, h, false); G.W = W; G.H = W / a; cam.aspect = a; cam.position.set(0, 0, G.H / 2 / Math.tan(15 * Math.PI / 180)); cam.updateProjectionMatrix(); scene2();
  const k = xR() / was; P.x *= k; P.y += G.y0 - y; for (const o of [...orbs, ...bolts]) { o.x *= k; o.y += G.y0 - y; }
}
addEventListener('resize', resize);
function spawn() { Object.assign(P, { x: startX(), y: G.y0, vx: 0, vy: 0, on: true, face: 1, air: 1, coy: 0, buf: 0, duck: false, safe: 1.4 }); hero.root.visible = true; for (const b of bolts) b.on = false; boltT = 1.1; }

/* Pallosalamat ja niistä syntyvät kristallipallot */
let boltT = 1, boltN = 0; const STORM = 16, over = () => G.dodged >= STORM; // näin monta väistöä riittää, sitten ukkonen lakkaa
function storm() { // viimeisen väistön jälkeen muut salamat sammuvat; kuvun kiertäjä saa vielä muuttua palloksi
  if (!over() || G.calm) return; G.calm = true; for (const b of bolts) if (b.on && !b.past) { b.on = false; burst(b.x, b.y, 14, BOLT, 3); }
  Sound.ready(); hint = []; say(cfg().scroll ? 'The storm is over! Carry the stones in peace.' : 'The storm is over!', 2.6);
}
function shoot(dt) {
  if (over()) return; if ((boltT -= dt) > 0) return; const b = bolts.find(b => !b.on), c = cfg().bolts, x = G.W / 2 + 1, far = x - P.x; if (!b || far < 5.5) { boltT = .3; return; } // aivan oikeassa reunassa ei ehtisi väistää
  const hi = boltN === 0 ? false : boltN === 1 ? true : Math.random() < c.high, when = (o, X) => (o.x - X) / o.v;
  for (let i = 0; i < 10; i++) { // matala ja korkea eivät saa tulla velhon kohdalle yhtä aikaa
    const v = boltN < 2 ? rnd(c.speed[0], c.speed[0] + 2) : rnd(...c.speed), o = { x, v }; if (far / v < .95) continue;
    if (bolts.some(q => q.on && [P.x, P.x + 3, P.x + 6].some(X => q.x > X && Math.abs(when(q, X) - when(o, X)) < (q.hi === hi ? .5 : .85)))) continue;
    Object.assign(b, { on: true, hi, x, v, y: G.y0 + (hi ? HIGH : LOW), ph: rnd(0, 6), f: 0 }); boltN++; boltT = rnd(...c.wait); Sound.spark(.5); return;
  }
  boltT = .25;
}
const tall = () => P.duck ? 1.02 : 1.95;
function boltStep(b, dt) {
  if (scroll()) { ridge.bolt(b, dt); return; }
  if (ring()) { ringBolt(b, dt); return; }
  b.x -= b.v * dt; b.y = G.y0 + (b.hi ? HIGH : LOW) + Math.sin(G.t * 7 + b.ph) * .05; if (Math.random() < dt * 26) burst(b.x + .3, b.y + rnd(-.2, .2), 1, BOLT, 1.6);
  if (b.x < -G.W / 2 - 1.5) { b.on = false; return; } if (G.state !== 'play') return;
  if (P.safe <= 0 && Math.abs(b.x - P.x) < .62 && b.y - .34 < P.y + tall() && b.y + .34 > P.y + .08) { b.on = false; burst(b.x, b.y, 30, BOLT, 7); U.flash.value = calm ? .1 : .45; die('zap'); return; }
  if (b.x < P.x - .7) turn(b);
}
function turn(b) { // väistetty salama muuttuu kristallipalloksi; korkealta pudonnut lentää pari askelta velhon taakse
  b.on = false; G.score += 50; const gem = ++G.dodged % cfg().bolts.every === 0, o = gem && G.got + orbs.filter(o => o.on).length < NO && orbs.find(o => !o.on && o.show <= 0); burst(b.x, b.y, o ? 24 : 14, o ? [...BOLT, ...tone] : BOLT, o ? 4.5 : 3); hud(); if (!o) return;
  Object.assign(o, { on: true, float: false, x: b.x, y: b.y, vx: b.hi ? -rnd(5.4, 6.8) : -rnd(2.6, 4), vy: b.hi ? 1.2 : 2.6, age: 0 }); Sound.charm();
}
function orbStep(o, dt) {
  o.age += dt; if (o.float) o.y = o.fy + Math.sin(o.age * 2.4) * .12; else { o.vy -= 16 * dt; o.x += o.vx * dt; o.y += o.vy * dt; const f = G.y0 + .39; if (o.y <= f) { o.y = f; if (o.vy < -2.5) { o.vy *= -.32; Sound.rung(); } else o.vy = 0; o.vx *= Math.exp(-7 * dt); } if (!ring() && !scroll() && o.x < xL() + .2) { o.x = xL() + .2; o.vx = Math.abs(o.vx) * .4; } }
  if (G.state === 'play' && o.age > .22 && Math.abs(off(P.x, o.x)) < .78 && Math.abs(P.y + .7 - o.y) < 1.15) { o.on = false; o.show = 1.3; G.got++; G.score += 100; Sound.orb(G.got); burst(o.x, o.y, 26, SPARK(), 5); if (o.float && cfg().globe) { hud(); globeGot(); return; } if (G.got === balls()) { G.score += 300; say('All crystal balls! +300', 1.7); Sound.ready(); } else say('Crystal ball!', 1.2); hud(); }
}

function step(dt) {
  G.t += dt; for (const b of bolts) if (b.on) boltStep(b, dt); for (const o of orbs) if (o.on) orbStep(o, dt);
  if (G.state !== 'play') return;
  if (cfg().bolts) storm(); G.time += dt; P.safe -= dt; if (Math.ceil(limit() - G.time) !== secs) { zx(); if (secs <= 10 && secs > 0) Sound.tick(); } if (G.time >= limit()) { die('time'); return; }
  if (scroll()) area().step(dt); else if (ring()) ringStep(dt); else if (cfg().globe) globeStep(dt); else shoot(dt);
  if (G.state !== 'play') return;
  P.duck = P.on && !!In.d; const ax = In.r - In.l; P.vx += (ax * RUN * (P.duck ? .3 : 1) * (scroll() ? P.on ? area().slow() : 1 : cfg().globe && P.on ? 1 - .5 * snowHere() : 1) - P.vx) * (1 - Math.exp(-(P.on ? cfg().scroll === 'frost' ? frost.grip() : 14 : 8) * dt)); if (ax) P.face = ax;
  P.buf -= dt; P.coy = P.on ? .11 : P.coy - dt;
  if (P.buf > 0) {
    if (P.coy > 0) { P.vy = JUMP; P.on = P.duck = false; P.coy = P.buf = 0; Sound.jump(); burst(P.x, P.y, 6, wet(), 2.5); }
    else if (P.air > 0) { P.vy = JUMP * .88; P.air = 0; P.buf = 0; hero.flap(); Sound.flap(); burst(P.x, P.y + .6, 10, ['#35c8ff', '#c04bff', '#ff4fae', '#4ff0b8', '#ffffff'], 3); }
  }
  if (!In.j && P.vy > 6) P.vy -= 40 * dt; let gy = G.y0; if (scroll()) gy = area().move(dt); else P.x = ring() ? off(P.x + P.vx * dt, 0) : clamp(P.x + P.vx * dt, xL(), xR());
  if (!P.on) { P.vy = Math.max(-17, P.vy - GRAV * dt); P.y += P.vy * dt; if (P.vy <= 0 && P.y <= gy) { P.y = gy; P.vy = 0; P.on = true; P.air = 1; hero.landed(); Sound.land(); burst(P.x, P.y, 7, wet(), 2.4); } }
  if (P.on && P.x > goalX()) {
    if (G.got || owned.has(G.lvl)) win(); else if ((G.nag -= dt) <= 0) { G.nag = 4; say(over() ? 'Go back and get a crystal ball!' : 'Go back and dodge bolts for a crystal ball!', 2.2); Sound.tick(); }
  }
}

/* Lumisadepallo (taso 27): irtolumi on jaettu sarakkeisiin, ja jokainen sarake häviää kahdella ylityksellä. h = näkyvä korkeus 0–1 */
const NC = 56, DEEP = .98, cells = Array.from({ length: NC }, () => ({ n: 2, h: 1, far: true })), NF = 230;
const cellX = i => (i + .5) / NC * 2 * Globe.geo(G.W, G.H).half - Globe.geo(G.W, G.H).half, cellAt = x => clamp((x / Globe.geo(G.W, G.H).half + 1) / 2 * NC - .5, 0, NC - 1), snowAt = x => { const f = cellAt(x), i = f | 0, a = cells[i].h, b = cells[Math.min(NC - 1, i + 1)].h; return a + (b - a) * (f - i); };
const snowHere = () => { if (!ring()) return snowAt(P.x); const [x, y] = M(P.x, 0), g = Globe.geo(G.W, G.H); return Math.abs(x) < g.half && y < g.y0 + 1.2 ? snowAt(x) : 0; };
const SN = NC * 3, strip = (top, mid, low) => { const g = new T.BufferGeometry(), c = [], ix = []; for (let i = 0; i <= SN; i++) { for (const k of [top, mid, low]) { ink.set(k); c.push(ink.r, ink.g, ink.b); } if (i < SN) for (const r of [0, 1]) { const a = i * 3 + r; ix.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } } g.setAttribute('position', new T.BufferAttribute(new Float32Array((SN + 1) * 9), 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); const m = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })); m.frustumCulled = false; m.visible = false; world.add(m); return m; };
const snowF = strip('#ffffff', '#e3eeff', '#8db6f5'), snowB = strip('#c9defc', '#9cc0f4', '#5f93e6');
const flakes = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: '#ffffff' }), NF), flk = Array.from({ length: NF }, () => ({ u: rnd(-1, 1), v: Math.random(), s: rnd(.05, .14), f: rnd(.6, 1.4), p: rnd(0, 6.28) })); flakes.frustumCulled = false; flakes.visible = false; world.add(flakes);
let artKey = '', fall = 0, hopT = 0;
function globeScene() {
  const g = Globe.geo(G.W, G.H), key = innerWidth + 'x' + innerHeight + ring(), px = Math.min(2200, Math.max(innerWidth, innerHeight) * renderer.getPixelRatio()); G.y0 = ring() ? 0 : g.y0; U.fit.value.set(1, 1); U.hz.value = .5 + (g.top - 600 * g.s) / G.H;
  if (!Globe.ready()) { Globe.load(() => { if (cfg().globe) globeScene(); }); return; }
  if (artKey !== key) { artKey = key; globeScene.tex?.dispose(); const a = globeScene.tex = new T.CanvasTexture(Globe.back(G.W, G.H, px)); a.minFilter = T.LinearFilter; a.generateMipmaps = false; }
  U.img.value = globeScene.tex;
}
function globeStart() { Object.assign(G, { round: 0, find: false, told: false, face: 1 }); fall = 0; for (const c of cells) Object.assign(c, { n: 2, h: 1, far: true }); }
function place(o) { // uusi paikka pallon sisällä, riittävän kaukana velhosta mutta hypyn ulottuvilla
  let x, n = 0; do x = rnd(xL() + .6, xR() - .6); while (Math.abs(x - P.x) < 4 && n++ < 30); const y = G.y0 + rnd(.6, 4.6);
  Object.assign(o, { on: true, float: true, show: 0, x, y, fy: y, vx: 0, vy: 0, age: 0 }); burst(x, y, 20, SPARK(), 4); Sound.charm();
}
function globeStep(dt) {
  if (fall > 0) { fall -= dt; for (const c of cells) c.h = Math.max(c.h, clamp(1.05 - fall / 3.4, 0, 1)); if (fall <= 0) for (const c of cells) Object.assign(c, { n: 2, far: Math.abs(cellX(cells.indexOf(c)) - P.x) > .5 }); return; }
  const o = orbs[0];
  if (!G.find) {
    const turned = P.face !== G.face && Math.abs(P.x) > xR() - .7; G.face = P.face; // reunalla kääntyminen aloittaa paluumatkan
    let left = 0; cells.forEach((c, i) => { const d = Math.abs(cellX(i) - P.x); if (d > .6 || turned && d < 1.2) c.far = true; if (P.on && d < .5 && c.far && c.n > 0) { c.far = false; c.n--; G.score += 2; burst(cellX(i), G.y0 + c.h * DEEP * .8, 3, wet(), 3.4); if (i % 3 === 0) Sound.land(); } c.h += (c.n / 2 - c.h) * (1 - Math.exp(-16 * dt)); left += c.n; });
    if (!left) { G.find = true; for (const c of cells) c.h = 0; place(o); hopT = rnd(1.6, 2.6); hint = []; say(G.round ? 'Catch it, it keeps moving!' : 'All clear! Get the crystal ball!', 2.2); }
  } else if (G.round && (hopT -= dt) <= 0) { // toisella kierroksella pallo vaihtaa paikkaa ja katoaa välillä
    if (o.on) { o.on = false; burst(o.x, o.y, 14, SPARK(), 3); if (Math.random() < .5) { hopT = rnd(.7, 1.7); return; } } place(o); hopT = rnd(1.4, 2.5);
  }
}
/* Tasot 29 ja 26 ovat omissa tiedostoissaan frost.js ja ridge.js */
const frost = Frost({ T, G, P, world, rnd, clamp, burst, puff, canvasTex, orbs, cam, hero, Sound, SPARK, say: (...x) => say(...x), hud: () => hud(), die: w => die(w), win: () => win() }), ridge = Ridge({ T, G, P, world, rnd, clamp, burst, canvasTex, orbs, bolts, hero, Sound, SPARK, BOLT, cfg, balls, tall, over, say: (...x) => say(...x), hint: x => { hint = [x]; }, flash: () => { U.flash.value = calm ? .1 : .45; }, hud: () => hud(), die: w => die(w), win: () => win() });

/* Taso 28: salama kiertää kuvun kerran vastapäivään. Joka kolmas väistetty muuttuu kierroksen lopussa kristallipalloksi. */
function ringBolt(b, dt) {
  b.y = (b.hi ? HIGH : LOW) + Math.sin(G.t * 7 + b.ph) * .05; if (b.wait > 0) { b.wait -= dt; if (Math.random() < dt * 30) burst(b.x, b.y, 1, BOLT, 3); return; } // latautuu ennen lähtöä
  b.x = off(b.x + b.v * dt, 0); b.d += b.v * dt; if (Math.random() < dt * 26) burst(b.x - .3, b.y + rnd(-.2, .2), 1, b.gem ? [...BOLT, ...tone] : BOLT, 1.6);
  if (G.state === 'play') {
    const r = off(b.x, P.x); if (P.safe <= 0 && Math.abs(r) < .62 && b.y - .34 < P.y + tall() && b.y + .34 > P.y + .08) { b.on = false; burst(b.x, b.y, 30, BOLT, 7); U.flash.value = calm ? .1 : .45; die('zap'); return; }
    if (r < 0 && r > -4) b.near = true; if (b.near && !b.past && r > .7 && r < 4) { b.past = true; b.gem = ++G.dodged % cfg().bolts.every === 0; G.score += 50; hud(); if (b.gem) say('This one turns into a crystal ball!', 1.6); }
  }
  if (b.d < lap()) return; b.on = false; const o = b.gem && G.got + orbs.filter(o => o.on).length < balls() && orbs.find(o => !o.on && o.show <= 0); burst(b.x, b.y, o ? 26 : 12, o ? [...BOLT, ...tone] : BOLT, o ? 5 : 3);
  if (o) { Object.assign(o, { on: true, float: false, x: b.x, y: b.y, vx: 2, vy: 2.4, age: 0 }); Sound.charm(); }
}
function ringStep(dt) {
  const L = lap(), [wx, wy] = M(P.x, 0), low = wy < Globe.geo(G.W, G.H).y0 + 1.2; let left = 0;
  cells.forEach((c, i) => { const d = Math.abs(cellX(i) - wx); if (!low || d > .6) c.far = true; if (P.on && low && d < .5 && c.far && c.n > 0) { c.far = false; c.n--; G.score += 2; burst(cellX(i), c.h * DEEP * .8, 3, wet(), 3.4); if (i % 3 === 0) Sound.land(); } c.h += (c.n / 2 - c.h) * (1 - Math.exp(-16 * dt)); left += c.n; });
  if (!left && !G.find) { G.find = true; if (!G.got) say('All clear! Now get a crystal ball!', 2.2); }
  if (!left && G.got) { G.score += 300; win(); return; } if (left && G.got && !G.told) { G.told = true; hint = ['Now clear the rest of the snow!']; }
  if (over()) return; if ((boltT -= dt) > 0) return; const b = bolts.find(b => !b.on), c = cfg().bolts; if (!b || bolts.filter(b => b.on).length > 2) { boltT = .4; return; }
  const v = boltN < 2 ? c.speed[0] : rnd(...c.speed), eta = L / 2 / v + .8; if (bolts.some(q => q.on && !q.past && Math.abs((((P.x - q.x) % L + L) % L) / q.v - eta) < .9)) { boltT = .25; return; } // kaksi ei saa osua kohdalle yhtä aikaa
  Object.assign(b, { on: true, hi: boltN === 1 || boltN > 1 && Math.random() < c.high, x: off(P.x + L / 2, 0), v, wait: .8, d: 0, near: false, past: false, gem: false, ph: rnd(0, 6), f: 0 }); b.y = b.hi ? HIGH : LOW; boltN++; boltT = rnd(...c.wait); Sound.spark(.5);
}
function globeGot() {
  if (G.got >= balls()) { G.score += 300; win(); return; }
  G.round++; G.find = false; fall = 3.4; for (const c of cells) c.n = 2; say('It is snowing again!', 2); Sound.steam();
}
function globeDraw(dt) {
  const { R, cy, half, y0, s } = Globe.geo(G.W, G.H); let k = 0;
  for (const m of [snowF, snowB]) { const a = m.geometry.attributes.position, z = k ? -.5 : .95; for (let i = 0; i <= SN; i++) { const x = (i / SN * 2 - 1) * half, h = snowAt(x), y = h * (DEEP + .07 * Math.sin(x * 2.3 + k * 2) + .05 * Math.sin(x * 5.1 + k) + k * .14), b = y0 - (k ? 0 : .1); [1, .72, 0].forEach((q, j) => { const Y = b + y * q, e = i % SN ? x : Math.sign(x) * Math.sqrt(Math.max(0, R * R - (Y - cy) ** 2)) * .985; a.setXYZ(i * 3 + j, e, Y, z); }); } a.needsUpdate = true; k++; }
  const heavy = fall > 0 ? 1 : 0; flk.forEach((f, i) => { f.v -= dt * f.f * (heavy ? .42 : .07); if (f.v < 0) { f.v += 1; f.u = rnd(-1, 1); } const x = f.u * R * .93 + Math.sin(G.t * .8 + f.p) * .3, top = cy + Math.sqrt(Math.max(0, R * R * .9 - x * x)) * (ring() ? .9 : 1), y = y0 + f.v * (top - y0), on = (heavy || i < 80) && Math.abs(x) < R * .93; dummy.position.set(x, y, i % 3 ? -.6 : 1.1); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(on ? f.s : 1e-5); dummy.updateMatrix(); flakes.setMatrixAt(i, dummy.matrix); }); flakes.instanceMatrix.needsUpdate = true;
}

/* Pelin kulku */
let hint = [], wait = 0, next = null, sayT = 0, secs = 0, shown = 0;
const later = (s, f) => { wait = s; next = f; }, title = () => `<b>${FIRST + G.lvl + 1}</b> ${cfg().name}`;
function say(s, d = 1.7) { $('say').firstElementChild.innerHTML = s; $('say').classList.add('on'); $('say').classList.toggle('hint', s.length > 30); sayT = d; }
function save() { if (G.score > best) { best = G.score; try { localStorage.setItem('wizard-adventures.best', best); } catch (e) {} } }
function die(why) {
  G.lives--; hud(); if (why === 'ice') { Sound.crack(); say('Frozen!', 1.2); } else if (why === 'zap') { Sound.zap(); say('Ouch!', 1); } else { Sound.fall(); say("Time's up!", 1.6); } burst(P.x, P.y + .8, 36, wet().concat('#ffc21f', BOLT), 8); hero.root.visible = false; G.state = 'dead';
  later(1, () => { if (G.lives > 0) { if (why === 'time') begin(); else { spawn(); G.state = 'play'; hud(); } } else { G.state = 'over'; Sound.over(); save(); card(why === 'time' ? "Time's up" : why === 'ice' ? 'Frozen solid' : 'Struck by lightning', `You reached level ${FIRST + G.lvl + 1} with ${G.score} points. Your best is ${best}.`, 'Retry level', true); } });
}
let gemsOn = false; function hideGems(on) { gemsOn = on; $('gems').classList.toggle('on', on); if (!on) document.documentElement.style.setProperty('--say', '0px'); }
function gemRow(list) {
  const e = $('gems'), s = Math.min(26, (innerWidth - 44) / Math.min(12, Math.max(1, list.length)) / 1.64); e.style.setProperty('--s', s + 'px'); e.innerHTML = list.map(i => `<i class="${i === G.lvl ? 'now' : ''}" style="--a:${glow(i)[0]};--b:${glow(i)[1]}"></i>`).join('');
  e.setAttribute('aria-label', `${list.length} glows still missing in this chapter`); const y = $('hud').getBoundingClientRect().bottom + 10; e.style.top = y + 'px'; document.documentElement.style.setProperty('--say', y + s + 40 + 'px');
}
function showGems() { if (Math.abs(P.x - startX()) > 1.2 || !P.on) G.fresh = false; if (G.state === 'win') return; const on = G.state === 'play' && !!missing().length && (G.fresh || P.x > goalX()); if (on !== gemsOn) { if (on) gemRow(missing()); hideGems(on); } }
function evaporate() { // pallo paisuu, hajoaa pikseleiksi ja nousee höyrynä; muut liukuvat vierekkäin
  const e = $('gems').querySelector('.now'); if (!e) return; const b = e.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2, s = b.width; Sound.charm(); e.classList.remove('now'); if (calm) { e.remove(); return; }
  for (let i = 0; i < 44; i++) { const m = i % 3 === 0, w = document.createElement('div'), z = m ? rnd(s * .7, s * 1.5) : rnd(3, 8), a = rnd(0, 6.28), d = rnd(.4, 2.6) * s, col = SPARK()[i % 4]; w.className = 'wisp'; w.style.cssText = `width:${z}px;height:${z}px;background:${m ? `radial-gradient(circle,${col}cc,${col}00 68%)` : col}`; document.body.append(w);
    const p = (dx, dy, k) => `translate(${x + dx - z / 2}px,${y + dy - z / 2}px) scale(${k})`, up = m ? rnd(1.2, 3.4) * s : rnd(-.6, 1.6) * s;
    w.animate([{ transform: p(0, 0, .3), opacity: 0 }, { transform: p(Math.cos(a) * d * .6, Math.sin(a) * d * .5, 1), opacity: 1, offset: .25 }, { transform: p(Math.cos(a) * d + rnd(-9, 9), Math.sin(a) * d * .6 - up, m ? 2 : .4), opacity: 0 }], { duration: rnd(900, 1700), delay: m ? rnd(120, 420) : 200, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'both' }).onfinish = () => w.remove(); }
  e.animate([{ transform: 'scale(1)', filter: 'none', opacity: 1 }, { transform: 'scale(1.9)', filter: 'brightness(1.6)', opacity: 1, offset: .35 }, { transform: 'scale(2.6) translateY(-30%)', filter: 'blur(6px)', opacity: 0 }], { duration: 750, fill: 'forwards', easing: 'ease-out' })
    .onfinish = () => { const mg = parseFloat(getComputedStyle(e).marginLeft); e.animate([{ width: s + 'px', marginLeft: mg + 'px', marginRight: mg + 'px' }, { width: 0, marginLeft: 0, marginRight: 0 }], { duration: 420, easing: 'ease-in-out', fill: 'forwards' }).onfinish = () => { e.remove(); if (!$('gems').children.length) hideGems(false); }; };
}
function win() {
  if (missing().length) { gemRow(missing()); hideGems(true); if (!owned.has(G.lvl)) { owned.add(G.lvl); G.evap = .7; } }
  G.score += 200 + 2 * Math.floor(Math.max(0, limit() - G.time)); G.state = 'win'; P.vx = 0; P.duck = false; for (const b of bolts) if (b.on) { b.on = false; burst(b.x, b.y, 14, BOLT, 4); } hud(); save(); Sound.win(); Sound.steam(); say('Made it!', 1.9); hint = [];
  later(END, () => { const m = missing(); if (m.length) { G.lvl = m.find(i => i > G.lvl) ?? m[0]; begin(); return; } hideGems(false); G.state = 'done'; hero.root.visible = false; card('To be continued', `You have ${G.score} points. More walking adventures are on their way.`, 'Walk again', true); });
}
function begin() {
  Object.assign(G, { time: 0, got: 0, dodged: 0, calm: false, fresh: true, nag: 0, evap: 0 }); boltN = 0; for (const o of orbs) { o.on = false; o.show = 0; } hideGems(false); tint(); resize(); spawn(); if (cfg().globe) globeStart(); if (scroll()) { area().start(); spawn(); } Sound.music(cfg().music); Sound.rain(false); G.state = 'play'; hud();
  hint = [...cfg().tips]; if (G.lvl) say(title()); else { hint.unshift(title()); say('<b>Chapter 2</b> Walking adventures', 2.2); } document.activeElement?.blur?.();
}

/* Pistelaskuri ja kello ZX Spectrumin merkeillä */
const ZX = { 0: '003C464A52623C00', 1: '0018280808083E00', 2: '003C42023C407E00', 3: '003C420C02423C00', 4: '00081828487E0800', 5: '007E407C02423C00', 6: '003C407C42423C00', 7: '007E020408101000', 8: '003C423C42423C00', 9: '003C42423E023C00', S: '003C403C02423C00', C: '003C424040423C00', O: '003C424242423C00', R: '007C42427C444200', E: '007E407C40407E00', H: '0042427E42424200', I: '003E080808083E00', ':': '0000001000001000' };
function zx() {
  const c = $('score'), k = $('clock').getContext('2d'); let g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 108, 22);
  const put = (s, x, y, col) => { g.fillStyle = col; [...s].forEach((ch, i) => { const b = ZX[ch]; for (let r = 0; r < 8; r++) { const v = parseInt(b.substr(r * 2, 2), 16); for (let j = 0; j < 8; j++) if (v >> 7 - j & 1) g.fillRect(x + i * 8 + j, y + r, 1, 1); } }); }, n = v => String(Math.min(999999, v | 0)).padStart(6, '0');
  put('SCORE', 6, 2, '#00ffff'); put(n(shown), 54, 2, shown < G.score ? '#ffff00' : '#ffffff'); put('HI', 30, 12, '#ff00ff'); put(n(Math.max(best, shown)), 54, 12, '#00ff00');
  const t = Math.max(0, Math.ceil(limit() - G.time)); g = k; g.clearRect(0, 0, 32, 8); put(`${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`, 0, 0, t <= 20 ? t % 2 ? '#ff3b30' : '#ffffff' : '#ffff00'); secs = t; c.setAttribute('aria-label', `Score ${G.score}, best ${Math.max(best, G.score)}`);
}
function hud() {
  zx(); $('lives').innerHTML = [0, 1, 2].map(i => `<i class="${i < G.lives ? '' : 'off'}"></i>`).join(''); $('lives').setAttribute('aria-label', `${G.lives} lives`);
  $('orbs').innerHTML = orbs.slice(0, balls()).map((_, i) => `<i class="${i < G.got ? 'got' : ''}"></i>`).join(''); $('orbs').setAttribute('aria-label', `${G.got} of ${balls()} crystal balls`);
  $('touch').classList.toggle('on', G.state === 'play' || G.state === 'dead' || G.state === 'win'); tell({ wiz: 'state', lvl: FIRST + G.lvl, score: G.score, lives: Math.max(1, G.lives) });
}
const KEYS = () => document.body.classList.contains('touch') ? 'Walk with the arrows on the left. On the right are duck and jump.' : 'Walk with the arrow keys or A and D. Jump with space, duck with the down arrow or S. P pauses.';
function card(h, p, go, alt) { $('ttl').textContent = h; $('txt').textContent = p; $('go').textContent = go; $('alt').hidden = !alt; $('keys').textContent = KEYS(); $('keys').hidden = G.state === 'over' || G.state === 'done'; $('panel').hidden = false; hud(); $('go').focus({ preventScroll: true }); }
function pause() { if (G.state !== 'play') return; G.state = 'pause'; Sound.sleep(true); card('Paused', 'The wall has stood here for centuries. It can wait.', 'Continue', true); }
function press() {
  Sound.start(); Sound.sleep(false); $('hud').hidden = false; $('panel').hidden = true; In.l = In.r = In.j = In.d = 0; if (G.state === 'pause') { G.state = 'play'; hud(); document.activeElement?.blur?.(); return; }
  next = null; if (G.state === 'over') Object.assign(G, { lives: 3, score: 0 }); else if (G.state === 'done') { owned.clear(); G.lvl = 0; G.lives = 3; } begin();
}
const leave = d => { Sound.sleep(true); tell({ wiz: 'back', on: Sound.on, picker, ...d }); }; // takaisin lukuun 1
$('go').onclick = press; $('alt').onclick = () => { if (inside) leave({}); else { owned.clear(); Object.assign(G, { lvl: 0, score: 0, lives: 3, state: 'new' }); press(); } }; $('pause').onclick = pause;
const icon = () => $('mute').innerHTML = `<svg viewBox="0 0 20 20"><path d="M2 7h4l5-4v14l-5-4H2z"/><path d="${Sound.on ? 'M13 6q4 4 0 8M15.5 3.5q7 6.5 0 13' : 'M13 7l6 6M19 7l-6 6'}" fill="none" stroke="currentColor" stroke-width="2"/></svg>`;
$('mute').onclick = e => { Sound.toggle(); icon(); e.currentTarget.blur(); }; icon();

/* Salainen koodi "pick": F2 = seuraava taso, F1 = edellinen. Tasolta 25 taaksepäin pääsee luvun 1 viimeiselle tasolle. */
let typed = '', picker = false;
addEventListener('keydown', e => {
  if (G.state === 'load' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (picker && (e.key === 'F1' || e.key === 'F2')) { e.preventDefault(); const n = G.lvl + (e.key === 'F2' ? 1 : -1);
    if (n < 0) { if (inside) leave({ lvl: FIRST - 1, score: G.score, lives: Math.max(1, G.lives) }); return; }
    if (LEVELS[n]) { G.lvl = n; if (G.lives < 1) Object.assign(G, { lives: 3, score: 0 }); G.state = 'new'; press(); } else if (G.state === 'play') say(`Level ${FIRST + n + 1} is still to come`, 1.6); return; }
  if (e.key.length !== 1) return; typed = (typed + e.key.toLowerCase()).slice(-4); if (typed === 'pick') { picker = true; typed = ''; if (G.state === 'pause') press(); hint = []; say('F2: next level, F1: previous level', 3); }
});

/* Ohjaus */
const MAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'j', KeyW: 'j', Space: 'j', ArrowDown: 'd', KeyS: 'd' }, jump = () => { In.j = 1; P.buf = .13; };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return; const k = MAP[e.code]; if (e.code === 'KeyM' && !e.repeat) $('mute').click();
  if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) { if (G.state === 'pause') press(); else pause(); return; }
  if (!k || G.state !== 'play' && G.state !== 'dead' && G.state !== 'win') return; e.preventDefault(); Sound.start(); if (e.repeat) return; k === 'j' ? jump() : In[k] = 1;
});
addEventListener('keyup', e => { const k = MAP[e.code]; if (k) In[k] = 0; });
addEventListener('blur', () => { In.l = In.r = In.j = In.d = 0; }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
if (matchMedia('(pointer: coarse)').matches) document.body.classList.add('touch');
addEventListener('pointerdown', e => { if (e.pointerType === 'touch') document.body.classList.add('touch'); if (G.state === 'play') Sound.start(); });
const pad = $('pad'), [pl, pr] = pad.children, steer = e => { const b = pad.getBoundingClientRect(), r = e.clientX > b.left + b.width / 2; In.l = +!r; In.r = +r; pl.classList.toggle('on', !r); pr.classList.toggle('on', r); }, let0 = () => { In.l = In.r = 0; pl.classList.remove('on'); pr.classList.remove('on'); };
pad.addEventListener('pointerdown', e => { pad.setPointerCapture(e.pointerId); steer(e); }); pad.addEventListener('pointermove', e => { if (pad.hasPointerCapture(e.pointerId)) steer(e); }); for (const n of ['pointerup', 'pointercancel']) pad.addEventListener(n, let0);
for (const [id, k, f] of [['jump', 'j', jump], ['duck', 'd', () => { In.d = 1; }]]) { const b = $(id); b.addEventListener('pointerdown', e => { b.setPointerCapture(e.pointerId); f(); b.classList.add('on'); }); for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { In[k] = 0; b.classList.remove('on'); }); }
addEventListener('contextmenu', e => e.preventDefault());

/* Piirto */
let puffT = 0;
function draw(dt) {
  const moving = G.state !== 'pause', live = moving ? dt : 0; U.t.value += live * (calm ? .35 : 1); U.flash.value *= Math.exp(-7 * dt); let near = null;
  for (const b of bolts) { b.halo.visible = b.arc.visible = b.lit.visible = b.on; if (!b.on) continue; if (moving && (b.f -= dt) <= 0) { b.f = rnd(.03, .07); b.arc.material.map = ARCS[Math.random() * 8 | 0]; b.arc.material.rotation = rnd(0, 6.28); b.k = rnd(.92, 1.12); }
    const [bx, by] = M(b.x, b.y), [lx, ly, la] = M(b.x, ring() ? .02 : G.y0 + .02), bk = b.k * (ring() && b.wait > 0 ? 1 - b.wait : 1); b.arc.position.set(bx, by, .5); b.arc.scale.setScalar(1.95 * bk); b.halo.position.set(bx, by, .3); b.halo.scale.setScalar(2.5 * bk); b.halo.material.color.set(ring() && b.gem ? tone[0] : '#5a4dff'); b.lit.material.rotation = la; b.halo.material.opacity = .62; b.lit.position.set(lx, ly, .35); b.lit.scale.set(3.2, .7, 1); b.lit.material.opacity = b.hi ? .22 : .5; if (!near || Math.abs(off(b.x, P.x)) < Math.abs(off(near.x, P.x))) near = b; }
  if (near) { const [x, y] = M(near.x, near.y); lamp.position.set(x, y, 1.6); lamp.intensity = 2.2 * near.k; } else lamp.intensity = 0; // salama valaisee velhoa
  for (const o of orbs) { if (o.show > 0) { o.show -= live; o.y += live * 1.1; } o.m.visible = o.on || o.show > 0; if (!o.m.visible) continue; o.m.scale.setScalar(o.on ? Math.min(1, .3 + o.age * 5) : .9 * Math.min(1, o.show * 3)); const [ox, oy, oa] = M(o.x, o.y); o.m.position.set(ox, oy, o.on ? .15 : .9); o.m.rotation.z = oa; o.ball.rotation.y = G.t * .7; }
  puffs.forEach((p, i) => { if (p.l > 0) { p.l -= live; p.vy -= 13 * live; p.x += p.vx * live; p.y += p.vy * live; if (scroll() && p.y < G.y0 - .25) p.l = 0; if (cfg().globe) { const g = Globe.geo(G.W, G.H); if (p.y < g.y0 || Math.hypot(p.x, (p.y - g.cy) * (ring() ? 1.06 : 1)) > g.R * (ring() ? 1.01 : .97)) p.l = 0; } } const s = p.l > 0 ? p.s * Math.min(1, p.l * 3) : 0; dummy.position.set(p.x || 0, p.y || 0, p.z || 0); dummy.scale.setScalar(s || 1e-5); dummy.updateMatrix(); puffM.setMatrixAt(i, dummy.matrix); }); puffM.instanceMatrix.needsUpdate = true;
  if (moving) hero.update(dt, { vx: P.vx * 7.2 / RUN, vy: P.on ? 0 : P.vy, ground: P.on, face: P.face, cheer: G.state === 'win' || G.state === 'done', menu: G.state === 'load', duck: P.duck });
  const q = G.state === 'win' ? clamp((END - wait - .55) / 1.35, 0, 1) : 0; hero.fade(q); // lopussa velho hajoaa pikseleiksi ja kohoaa höyrynä
  if (moving && (puffT -= dt) < 0) { puffT = .05;
    if (G.state === 'win' && wait > .9 && wait < END - .3) { puffT = .03; const [x, y] = M(P.x + rnd(-.45, .45), P.y + rnd(.1, 1.2) + q * 1.4); puff(x, y, ['#ffffff', '#fff0e6', '#ffd0ae'][Math.random() * 3 | 0], rnd(.8, 1.7), rnd(1, 1.8), 2.6); }
    else if (cfg().globe) { puffT = .34; const g = Globe.geo(G.W, G.H); puff(...g.smoke, '#dfeaff', .9, 2.6, .8); } else if (G.state === 'play' && G.got) { puffT = .15; puff(rnd(goalX(), G.W / 2), G.y0 + .1, Math.random() < .5 ? '#ffffff' : tone[1], rnd(.6, 1.1), rnd(1, 1.7), 1.3); } } // maali höyryää, kun tie on auki
  for (const p of steam) { p.m.visible = p.l > 0; if (p.l <= 0) continue; p.l -= live; p.y += p.up * live; p.x += (p.vx + Math.sin(p.ph + p.l * 3) * .5) * live; const k = clamp(p.l / p.max, 0, 1); p.m.position.set(p.x, p.y, 1.2); p.m.scale.setScalar(p.size * (1.9 - k)); p.m.material.opacity = p.a * Math.min(1, (1 - k) * 6) * k; }
  hero.root.scale.set(SIZE * (1 - q * .3), SIZE * (1 + q * .7), SIZE * (1 - q * .3)); { const r = ring(), [x, y, a] = r ? M(P.x, 0) : [0, 0, 0]; rig.position.set(x, y, 0); rig.rotation.z = a; hero.root.position.set((r ? 0 : P.x) + Math.sin(q * 7) * .12 * q, P.y + q * q * 1.9, .25); } if (G.state === 'play') hero.root.visible = P.safe <= 0 || G.time < 1.4 || Math.sin(P.safe * 30) > -.3;
  const up = clamp((P.y - G.y0) / 4, 0, 1); shadow.visible = hero.root.visible && q < .05; shadow.position.set(ring() ? 0 : P.x, G.y0 + .02 + (scroll() ? area().high(P.x) : 0), .1); shadow.scale.set(1.7 - up * .7, .42 - up * .2, 1); shadow.material.opacity = 1 - up * .7;
  if (scroll()) { area().draw(live); world.position.x = -G.cam; U.dx.value = (G.cam - G.W / 2) / (cfg().size[0] * G.H / cfg().size[1]); U.cx.value = G.cam * .012; }
  if (cfg().globe) globeDraw(live);
  renderer.render(scene, cam);
}
let last = 0, acc = 0;
function tick(dt) {
  if (G.state !== 'pause') { acc += dt; while (acc >= 1 / 120) { step(1 / 120); acc -= 1 / 120; } }
  if (next && G.state !== 'pause' && (wait -= dt) <= 0) { const f = next; next = null; f(); }
  if (shown !== G.score) { shown = shown > G.score ? G.score : Math.min(G.score, shown + 5); zx(); }
  if (sayT > 0 && (sayT -= dt) <= 0) { $('say').classList.remove('on'); if (hint.length && G.state === 'play') { const h = hint.shift(); say(h, h.length > 30 ? 3.4 : 1.6); } }
  if (G.state !== 'load') showGems(); if (G.evap > 0 && G.state === 'win' && (G.evap -= dt) <= 0) evaporate();
}
function loop(now) { requestAnimationFrame(loop); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now; tick(dt); draw(dt); }
Globe.load(() => { if (cfg().globe) globeScene(); }); for (const o of [...orbs, ...bolts]) { o.x = o.y = 0; } resize(); spawn(); tint();
setTimeout(() => LEVELS.forEach((c, i) => { if (c.img) pic(i, c.img, !!c.scroll); if (c.sky) pic('m' + i, c.sky, true); }), 400); // taustat valmiiksi muistiin
addEventListener('message', e => { const d = e.data; if (e.source !== parent || !d || d.wiz !== 'start' || G.state !== 'load') return; Object.assign(G, { lvl: LEVELS[(d.lvl | 0) - FIRST] ? (d.lvl | 0) - FIRST : 0, score: Math.max(0, d.score | 0), lives: clamp(d.lives | 0, 1, 3) }); shown = G.score; picker = !!d.picker; if (d.on === false) { Sound.toggle(); icon(); } press(); });
if (inside) tell({ wiz: 'ready' }); else card('Walking adventures', 'Walk along the wall to the far right. Jump over the ball lightning and duck under the high ones, and every third one you dodge turns into a crystal ball.', 'Play', false);
window.walkGame = { frost, ridge, cells, Globe, G, P, In, bolts, orbs, tick, draw, jump, M, off, lap, press, owned, U };
requestAnimationFrame(loop);
}
