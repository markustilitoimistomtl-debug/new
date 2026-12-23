// Luvun 2 taso 26, Ridge run: juoksu vieritettävällä muurin harjalla. Väistetyt pallosalamat muuttuvat kivikuutioiksi, joka kolmas kristallipalloksi, ja kivistä kootaan raput ylätasanteelle.
const Ridge = a => {
  const { T, G, P, world, rnd, clamp, burst, say, canvasTex, orbs, bolts } = a, SZ = 1.3, STEP = 1.45, COL = 1.75, NEED = 10, CLIFF = 8.6, HOLD = 3, MAX = 17, DUST = ['#e8dcc4', '#b9a58a', '#8d7a62', '#ffffff'], SLOTS = [[0, 0], [1, 0], [2, 0], [3, 0], [1, 1], [2, 1], [3, 1], [2, 2], [3, 2], [3, 3]]; // valmiista rapusta yltää tasanteelle yhdellä hypyllä
  const F = { len: 60, edge: 50, site: 40, stones: [], built: 0, load: 0, putT: 0, bt: 1, n: 0, owed: 0 }, group = new T.Group(); group.visible = false; world.add(group); const add = (g, m) => { const x = new T.Mesh(g, m); group.add(x); return x; };
  const speck = (g, w, h, n) => { for (let i = 0; i < n; i++) { const s = rnd(1, 4); g.fillStyle = ['rgba(255,240,214,.28)', 'rgba(58,42,30,.3)', 'rgba(150,140,96,.3)'][i % 3]; g.fillRect(rnd(0, w), rnd(0, h), s, s); } };
  const rock = k => canvasTex(128, 128, g => { const q = g.createLinearGradient(0, 0, 128, 128); q.addColorStop(0, ['#cdb796', '#c3b19a', '#bfa27c'][k]); q.addColorStop(.6, ['#a08a6c', '#96876f', '#937852'][k]); q.addColorStop(1, '#6d5b46'); g.fillStyle = '#3f3226'; g.fillRect(0, 0, 128, 128); g.fillStyle = q; g.beginPath(); g.moveTo(12, 3); g.lineTo(116, 5); g.quadraticCurveTo(126, 8, 124, 20); g.lineTo(125, 114); g.quadraticCurveTo(122, 126, 110, 124); g.lineTo(14, 125); g.quadraticCurveTo(3, 122, 4, 110); g.lineTo(3, 14); g.quadraticCurveTo(4, 4, 12, 3); g.fill(); speck(g, 128, 128, 210);
    g.strokeStyle = 'rgba(60,44,32,.55)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { let x = rnd(10, 118), y = rnd(10, 118); g.beginPath(); g.moveTo(x, y); for (let j = 0; j < 4; j++) g.lineTo(x += rnd(-20, 20), y += rnd(-16, 16)); g.stroke(); } g.fillStyle = 'rgba(255,238,205,.4)'; g.fillRect(12, 6, 100, 4); });
  const mats = [0, 1, 2].map(k => new T.MeshLambertMaterial({ map: rock(k), color: '#ffffff', emissive: '#8a6a45', emissiveIntensity: .22 })), ghostM = new T.MeshBasicMaterial({ map: mats[0].map, color: '#fff2d8', transparent: true, opacity: .3, depthWrite: false }), box = new T.BoxGeometry(1, 1, 1);
  const pool = Array.from({ length: MAX + HOLD }, (_, i) => add(box, mats[i % 3])), stairs = SLOTS.map((_, i) => add(box, mats[i % 3])), ghosts = SLOTS.map(() => add(box, ghostM));
  /* Ylätasanne: samaa kivimuuria kuin kuvassa, laella ruohoa */
  const cliff = add(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ transparent: true, map: canvasTex(640, 768, (g, w, h) => {
    g.fillStyle = '#43352a'; g.fillRect(0, 22, w, h); for (let y = 26, r = 0; y < h; r++) { const bh = rnd(62, 104); for (let x = r % 2 ? -50 : 0; x < w;) { const bw = rnd(66, 138), l = g.createLinearGradient(x, y, x + bw * .5, y + bh), c = ['#d2ab78', '#bd9a70', '#c99658', '#a98b6a'][Math.random() * 4 | 0]; l.addColorStop(0, c); l.addColorStop(1, '#7a5a3a'); g.fillStyle = l; const j = () => rnd(1, 7); g.beginPath(); g.moveTo(x + 10, y + j()); g.lineTo(x + bw - 10, y + j()); g.quadraticCurveTo(x + bw - 2, y + 4, x + bw - j(), y + 16); g.lineTo(x + bw - j(), y + bh - 12); g.quadraticCurveTo(x + bw - 6, y + bh - 2, x + bw - 16, y + bh - j()); g.lineTo(x + 12, y + bh - j()); g.quadraticCurveTo(x + 2, y + bh - 4, x + j(), y + bh - 16); g.lineTo(x + j(), y + 14); g.closePath(); g.fill(); g.fillStyle = 'rgba(255,236,200,.3)'; g.fillRect(x + 14, y + 7, bw * .6, 3); x += bw; } y += bh; } speck(g, w, h, 2200);
    g.fillStyle = '#a3924e'; g.fillRect(0, 14, w, 16); for (let i = 0; i < 620; i++) { const x = rnd(0, w), l = rnd(6, 22); g.strokeStyle = ['#d8bf6a', '#8f8a45', '#b9a452', '#6f7638'][i % 4]; g.lineWidth = rnd(1, 2.4); g.beginPath(); g.moveTo(x, 30); g.lineTo(x + rnd(-6, 6), 30 - l); g.stroke(); } }) }));

  const tops = () => { const t = [0, 0, 0, 0]; for (let i = 0; i < F.built; i++) t[SLOTS[i][0]] = (SLOTS[i][1] + 1) * STEP; return t; }, colAt = x => Math.floor((x - F.site) / COL);
  const cubeAt = x => F.stones.find(s => s.t >= 1 && Math.abs(s.x - x) < SZ / 2), high = x => { if (x >= F.edge) return CLIFF; const c = colAt(x); if (c >= 0) return tops()[Math.min(3, c)]; return cubeAt(x) ? SZ : 0; }, floor = x => Math.max(high(x - .28), high(x), high(x + .28));
  const free = (x, gap, dir) => { for (let i = 0; i < 60; i++) { const u = x + dir * i * .4; if (u > 1.4 && u < F.site - 2.4 && !F.stones.some(s => Math.abs(s.x - u) < gap) && !orbs.some(o => o.on && Math.abs(o.to - u) < 1.7)) return u; } return null; };

  function start() { F.len = Math.max(36, G.W * rnd(1.5, 4.5)); F.edge = F.len - Math.min(9, G.W * .36); F.site = F.edge - 4 * COL; Object.assign(F, { stones: [], built: 0, load: 0, putT: 0, bt: 1.2, n: 0, owed: 0, told: false }); G.sx = 2.2; G.cam = G.W / 2; }
  function shoot(dt) { // salamat tulevat oikealta; aivan tasanteen vieressä väistötilan puuttuessa vasemmalta
    if (a.over() || (F.bt -= dt) > 0) return; const c = a.cfg().bolts, view = G.cam - G.W / 2, b = bolts.find(b => !b.on), right = Math.min(view + G.W + 1, F.edge - .4), d = right - P.x > 7.5 ? -1 : 1, x = d < 0 ? right : view - 1, far = Math.abs(x - P.x); if (!b || far < 5) { F.bt = .4; return; }
    const v = F.n < 2 ? c.speed[0] + 1 : rnd(...c.speed), eta = far / v; if (eta < .95 || bolts.some(q => q.on && Math.abs(Math.abs(q.x - P.x) / q.v - eta) < .85)) { F.bt = .2; return; }
    const hi = F.n === 1 || F.n > 1 && Math.random() < c.high; Object.assign(b, { on: true, hi, d, x, v, y: G.y0 + (hi ? 1.88 : .52), ph: rnd(0, 6), f: 0 }); F.n++; F.bt = rnd(...c.wait); a.Sound.spark(.5);
  }
  function bolt(b, dt) {
    b.x += b.d * b.v * dt; b.y = G.y0 + (b.hi ? 1.88 : .52) + Math.sin(G.t * 7 + b.ph) * .05; if (Math.random() < dt * 26) burst(b.x - b.d * .3, b.y + rnd(-.2, .2), 1, a.BOLT, 1.6); if (!b.hi && cubeAt(b.x) && Math.random() < dt * 40) burst(b.x, b.y + .5, 1, a.BOLT, 3);
    if (b.x < G.cam - G.W / 2 - 2 || b.x > F.edge) { b.on = false; if (b.d > 0) burst(F.edge - .2, b.y, 12, a.BOLT, 4); return; } if (G.state !== 'play') return;
    const r = (b.x - P.x) * b.d; if (P.safe <= 0 && Math.abs(r) < .62 && b.y - .34 < P.y + a.tall() && b.y + .34 > P.y + .08) { b.on = false; burst(b.x, b.y, 30, a.BOLT, 7); a.flash(); while (F.load) { F.load--; toss(P.x, P.y + 1.5, P.x + rnd(-3, 3)); } G.sx = Math.min(P.x, F.site - 2.5); a.die('zap'); return; }
    if (r > .7) turn(b);
  }
  function toss(x, y, to) { const u = [SZ + 1.1, SZ + .35].reduce((u, gap) => u ?? free(to, gap, to < P.x ? -1 : 1) ?? free(to, gap, to < P.x ? 1 : -1), null); if (u == null) { F.owed++; return false; } // tilan puuttuessa kivi putoaa myöhemmin, joten yhtään ei katoa
    F.stones.push({ x: u, fx: x, fy: y, t: 0, r: rnd(-3, 3), k: Math.random() * 3 | 0 }); return true; }
  function turn(b) { // joka kolmas on kristallipallo; kivi putoaa taakse tai kimpoaa kaaressa velhon eteen
    b.on = false; G.score += 50; const gem = ++G.dodged % a.cfg().bolts.every === 0 && G.got + orbs.filter(o => o.on).length < a.balls() && orbs.find(o => !o.on && o.show <= 0); burst(b.x, b.y, gem ? 24 : 16, gem ? [...a.BOLT, ...a.SPARK()] : [...DUST, ...a.BOLT], 4); a.hud();
    if (gem) { const u = free(b.x + b.d * 2, 1.5, b.d) ?? free(b.x - b.d * 3, 1.5, -b.d) ?? clamp(b.x, 1.5, F.site - 2.5); Object.assign(gem, { to: u, on: true, float: false, x: b.x, y: b.y, vx: (u - b.x) / .62, vy: 5, age: 0 }); a.Sound.charm(); }
    else if (toss(b.x, b.y, Math.random() < .55 ? P.x - b.d * rnd(3.2, 7.5) : b.x + b.d * rnd(1, 3))) a.Sound.charm();
  }
  function fall(dt) { // jokainen kivi putoaa maahan asti omalle paikalleen, myös kun velho on juuri kaatunut
    const y0 = G.y0; for (const s of F.stones) if (s.t < 1 && (s.t += dt / .65) >= 1) { s.t = 1; burst(s.x, y0 + .1, 9, DUST, 3.4); a.Sound.land(); if (G.state === 'play' && Math.abs(s.x - P.x) < SZ / 2 + .28 && P.y < y0 + SZ) { P.y = y0 + SZ; P.vy = Math.max(0, P.vy); P.on = true; } }
  }
  function step(dt) {
    for (const o of orbs) if (o.on && o.vx && (o.to - o.x) * o.vx <= 0) { o.x = o.to; o.vx = 0; } // pallo pysähtyy varatulle paikalleen
    shoot(dt); fall(dt); const y0 = G.y0; if (F.owed) { F.owed--; toss(P.x, y0 + 9, P.x + rnd(-6, 6)); }
    if (P.duck && canLift() && Math.abs(P.y - y0 - SZ) < .1 && P.x < F.site) { const q = cubeAt(P.x) || cubeAt(P.x + .28) || cubeAt(P.x - .28); if (q) lift(q); } // alanuoli nostaa kiven jalkojen alta
    if (G.got && !F.told) { F.told = true; if (F.built < NEED) a.hint('Now carry the stones right and build the stairs!'); }
    if (F.load && F.built < NEED && P.x > F.site - 1.7 && (F.putT -= dt) <= 0) { F.putT = .32; F.load--; const [c] = SLOTS[F.built++], t = tops()[c]; if (colAt(P.x) === c && P.y < y0 + t) { P.y = y0 + t; P.on = true; } a.Sound.land(); G.score += 25; burst(F.site + (c + .5) * COL, y0 + t, 16, DUST, 4); say(F.built < NEED ? `Stairs ${F.built}/${NEED}` : G.got ? 'The stairs are ready. Climb!' : 'The stairs are ready. Now find a crystal ball!', 1.4); a.hud(); }
    if (P.on && P.x > F.edge + .8 && P.y > y0 + CLIFF - .5) { if (G.got) { G.score += 300; a.win(); } else if ((G.nag -= dt) <= 0) { G.nag = 4; say(a.over() ? 'Go back and get a crystal ball!' : 'Go back and dodge bolts for a crystal ball!', 2.2); a.Sound.tick(); } }
  }
  const canLift = () => F.load < HOLD && F.load + F.built < NEED && P.on, lift = q => { F.stones.splice(F.stones.indexOf(q), 1); F.load++; a.Sound.rung(); burst(q.x, G.y0 + .8, 10, DUST, 3); };
  function move(dt) { // kivet ja portaat ovat esteitä; kivi nousee aina kun sitä päin kävelee, jos käsissä on tilaa
    let x = clamp(P.x + P.vx * dt, .5, F.len - .5); const s = Math.sign(x - P.x), f = x + s * .28; if (s && high(f) > P.y - G.y0 + .12) { const q = cubeAt(f); if (q && canLift()) lift(q); else { x = P.x; P.vx = 0; } } P.x = x; const g = G.y0 + floor(P.x); if (P.on && P.y > g + .02) { P.on = false; P.vy = 0; } return g;
  }
  function draw(dt) {
    if (G.state !== 'play') fall(dt); const y0 = G.y0, end = Math.max(G.W / 2, F.len - G.W / 2); G.cam += (clamp(P.x + P.face * 1.2, G.W / 2, end) - G.cam) * (1 - Math.exp(-4 * dt)); G.cam = clamp(G.cam, G.W / 2, end); pool.forEach(m => { m.visible = false; }); let n = 0;
    for (const s of F.stones) { const m = pool[n++]; if (!m) break; if (s.t < 1 && !s.p) s.p = 1; const t = s.t; m.visible = true; m.material = mats[s.k]; m.position.set(s.fx + (s.x - s.fx) * t, s.fy + (y0 + SZ / 2 - s.fy) * t + 4 * t * (1 - t) * 2.6, 0); m.rotation.set(0, .12, (1 - t) * s.r); m.scale.setScalar(SZ * Math.min(1, .35 + t * 1.6)); }
    for (let i = 0; i < F.load; i++) { const m = pool[n++]; if (!m) break; m.visible = a.hero.root.visible; m.position.set(P.x - P.face * .1, P.y + (P.duck ? 1.35 : 2.2) + i * .92, .4); m.rotation.set(0, .3, Math.sin(G.t * 6) * .04); m.scale.setScalar(.9); }
    SLOTS.forEach(([c, r], i) => { for (const m of [stairs[i], ghosts[i]]) { m.position.set(F.site + (c + .5) * COL, y0 + (r + .5) * STEP, -.1); m.scale.set(COL * .985, STEP * .985, 1.7); } stairs[i].visible = i < F.built; ghosts[i].visible = i >= F.built; }); ghostM.opacity = .2 + .1 * Math.sin(G.t * 3);
    const cw = F.len - F.edge + 8; cliff.scale.set(cw, CLIFF + .45, 1); cliff.position.set(F.edge + cw / 2, y0 + (CLIFF + .45) / 2 - .05, -.62);
  }
  return { F, NEED, HOLD, SZ, start, step, move, draw, bolt, high, group, slow: () => 1 - .07 * F.load };
};
