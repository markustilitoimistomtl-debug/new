// Velho: kultainen kaapu ja hattu, valkoinen parta ja hehkuva sauva. Kaikki osat ovat 3D-kappaleita, animaatio lasketaan lennossa.
const Hero = (() => {
  const T = THREE;
  const steps = new T.DataTexture(new Uint8Array([120, 195, 255]), 3, 1, T.RedFormat);
  steps.needsUpdate = true;
  const toon = (c, o) => new T.MeshToonMaterial({ color: c, gradientMap: steps, ...o });
  const M = { coat: toon('#f7a81b'), coat2: toon('#c02c74'), beard: toon('#f3f1fb'), wood: toon('#8a5a3c'), orb: new T.MeshBasicMaterial({ color: '#7df6ff' }), skin: toon('#4fc4b4'), boot: toon('#c8325c'), dark: new T.MeshBasicMaterial({ color: '#141022' }),
    white: new T.MeshBasicMaterial({ color: '#ffffff' }), pink: new T.MeshBasicMaterial({ color: '#ff8fa8' }), line: new T.MeshBasicMaterial({ color: '#1a1526', side: T.BackSide }) };

  function part(geo, mat, parent, p = [0, 0, 0], s = [1, 1, 1], o = .032) {
    const m = new T.Mesh(geo, mat); m.position.set(...p); m.scale.set(...s); parent.add(m);
    if (o) { // ääriviiva: sama kappale hieman paisutettuna, takapinnat näkyvissä
      const g = geo.clone(), a = g.attributes.position, n = g.attributes.normal;
      for (let i = 0; i < a.count; i++) a.setXYZ(i, a.getX(i) + n.getX(i) * o / s[0], a.getY(i) + n.getY(i) * o / s[1], a.getZ(i) + n.getZ(i) * o / s[2]);
      m.add(new T.Mesh(g, M.line));
    }
    return m;
  }
  const grp = (parent, x = 0, y = 0, z = 0) => { const g = new T.Group(); g.position.set(x, y, z); parent.add(g); return g; };

  function wingTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createLinearGradient(0, 0, 128, 128);
    ['#7df3ff', '#a7b4ff', '#ff9be8', '#a4ffcf', '#7df3ff'].forEach((k, i) => q.addColorStop(i / 4, k));
    g.fillStyle = q; g.fillRect(0, 0, 128, 128); g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3;
    for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(0, 64); g.quadraticCurveTo(60, 64, 128, i * 21); g.stroke(); }
    return new T.CanvasTexture(c);
  }

  function create() {
    const root = new T.Group(), sq = grp(root), body = grp(sq);
    const sph = new T.SphereGeometry(1, 24, 18);
    // Takki ja vartalo
    const prof = [[.02, .4], [.44, .38], [.47, .43], [.4, .62], [.31, .88], [.24, 1.06], [.02, 1.12]].map(p => new T.Vector2(...p));
    part(new T.LatheGeometry(prof, 28), M.coat, body);
    part(new T.TorusGeometry(.455, .035, 8, 28).rotateX(Math.PI / 2), M.coat2, body, [0, .43, 0], [1, 1, 1], 0);
    [.6, .78, .94].forEach((y, i) => part(sph, M.coat2, body, [0, y, .405 - i * .062], [.04, .04, .03], 0));
    // Pää ja huppu
    const head = grp(body, 0, 1.06, 0);
    part(sph, M.beard, head, [0, .3, -.09], [.43, .37, .39]);
    part(sph, M.skin, head, [0, .33, .06], [.4, .37, .39], .02);
    // Velhonhattu: leveä lieri, nauha, tähdet ja taipuva kärki
    const hat = grp(head, 0, .56, -.03); hat.rotation.x = -.1;
    const brim = new T.LatheGeometry([[.02, .05], [.42, .05], [.66, -.03], [.68, -.06], [.42, -.01], [.02, -.01]].reverse().map(p => new T.Vector2(...p)), 30); part(brim, M.coat, hat);
    part(new T.CylinderGeometry(.375, .425, .15, 26), M.coat2, hat, [0, .11, 0], [1, 1, 1], .02);
    const tip = grp(hat, 0, .14, 0), cone = new T.ConeGeometry(.39, 1.05, 22, 10), cp = cone.attributes.position;
    for (let i = 0; i < cp.count; i++) { const k = (cp.getY(i) + .525) / 1.05; cp.setZ(i, cp.getZ(i) - k * k * .4); cp.setX(i, cp.getX(i) + Math.sin(k * 3) * .05); cp.setY(i, cp.getY(i) + .525 - k * k * .12); }
    cone.computeVertexNormals(); part(cone, M.coat, tip);
    const ss = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .05 : .115, a = i * Math.PI / 5 + Math.PI / 2; ss[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const sg = new T.ExtrudeGeometry(ss, { depth: .03, bevelEnabled: false });
    [[.5, .34, .29], [-.75, .38, .27], [1.6, .42, .23]].forEach(([a, y, r]) => { const m = part(sg, M.white, tip, [Math.sin(a) * r, y, Math.cos(a) * r - .03], undefined, 0); m.rotation.y = a; });
    const ears = [-1, 1].map(d => { const e = grp(head, d * .38, .32, .02); const c = new T.ConeGeometry(.11, .46, 14).translate(0, .2, 0); part(c, M.skin, e, [0, 0, 0], [1, 1, .55]); part(c, M.pink, e, [0, .05, .05], [.5, .7, .4], 0); e.rotation.z = -d * 1.15; return e; });
    const eyes = grp(head, 0, .38, .4);
    [-1, 1].forEach(d => { part(sph, M.dark, eyes, [d * .155, 0, 0], [.082, .118, .05], 0); part(sph, M.white, eyes, [d * .155 + .028, .045, .042], [.03, .036, .016], 0); part(sph, M.pink, head, [d * .27, .22, .39], [.062, .038, .03], 0); });
    const mouth = part(sph, M.dark, head, [0, .15, .5], [.045, .02, .02], 0);
    part(sph, M.skin, head, [0, .27, .47], [.075, .065, .08], .018); // nenä
    [-1, 1].forEach(d => { part(sph, M.beard, head, [d * .1, .195, .45], [.125, .05, .06], .016).rotation.z = -d * .35; part(sph, M.beard, head, [d * .16, .5, .41], [.1, .032, .04], 0).rotation.z = d * .2; });
    const beard = grp(head, 0, .14, .3), bc = new T.ConeGeometry(.3, .62, 18, 6).rotateX(Math.PI).translate(0, -.24, 0); part(bc, M.beard, beard, [0, 0, 0], [1, 1, .55]);
    // Pökerryksen tähdet kiertävät hattua
    const dizzy = grp(root, 0, 2.02, 0), starM = new T.MeshBasicMaterial({ color: '#ffe14a' }); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; part(sg, starM, dizzy, [Math.cos(a) * .82, Math.sin(a * 2) * .08, Math.sin(a) * .82], [1.5, 1.5, 1.5], .03); } dizzy.visible = false;
    // Raajat
    const limb = (x, y, mat, len, r) => { const g = grp(body, x, y, 0); part(new T.CapsuleGeometry(r, len, 5, 12), mat, g, [0, -len / 2 - r * .4, 0]); return g; };
    const arms = [-1, 1].map(d => { const a = limb(d * .29, .98, M.coat, .24, .1); part(sph, M.skin, a, [0, -.4, 0], [.1, .1, .1]); return a; });
    const legs = [-1, 1].map(d => { const l = limb(d * .17, .46, M.skin, .16, .085); part(sph, M.boot, l, [0, -.36, .06], [.15, .115, .21]); return l; });
    // Sauva katsojan puoleisessa kädessä
    const staff = grp(arms[0], -.02, -.4, .08); part(new T.CylinderGeometry(.03, .04, 1.25, 10), M.wood, staff, [0, .1, 0], undefined, .022);
    part(new T.TorusGeometry(.12, .03, 8, 18, 4.4).rotateZ(-.65), M.wood, staff, [0, .84, 0], undefined, .02);
    const orb = part(sph, M.orb, staff, [0, .86, 0], [.095, .095, .095], 0), glow = part(sph, new T.MeshBasicMaterial({ color: '#7df6ff', transparent: true, opacity: .3, depthWrite: false }), staff, [0, .86, 0], [.19, .19, .19], 0);
    // Sudenkorennon siivet tuplahyppyyn
    const sh = new T.Shape(); sh.moveTo(0, 0); sh.bezierCurveTo(.3, .3, 1, .42, 1.15, .12); sh.bezierCurveTo(1.1, -.12, .4, -.14, 0, 0);
    const wg = new T.ShapeGeometry(sh, 10), wm = new T.MeshBasicMaterial({ map: wingTexture(), transparent: true, opacity: .85, side: T.DoubleSide, depthWrite: false });
    const wings = [-1, 1].map(d => { const w = grp(body, d * .08, .98, -.33); [[.35, 1.15], [-.3, .85]].forEach(([r, k]) => { const m = new T.Mesh(wg, wm); m.scale.set(d * k, k, 1); m.rotation.z = d * r; w.add(m); }); return w; });

    let turn = .9, run = 0, land = 0, blink = 2, wing = 0, duck = 0, lag = 0, lagY = 0, time = 0;
    const L = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
    const pose = { al: 0, ar: 0, zl: 0, zr: 0, ll: 0, lr: 0, lean: 0, sy: 1 };

    // o: {vx, vy, ground, face, cheer, menu}
    function update(dt, o) {
      time += dt; const sp = Math.min(1, Math.abs(o.vx) / 7);
      turn = L(turn, o.cheer ? 0 : o.menu ? .55 : o.face * (sp > .1 || !o.ground ? 1.12 : .8), 13, dt);
      const dz = o.dizzy || 0; dizzy.visible = dz > 2 || dz > 0 && Math.sin(time * 22) > 0; dizzy.rotation.y = time * 5; dizzy.children.forEach(m => { m.rotation.y = -time * 5 - turn; }); root.rotation.z = dz > 0 ? Math.sin(time * 5.5) * .14 : 0;
      root.rotation.y = turn;
      run += dt * (6 + 11 * sp);
      const q = { al: 0, ar: 0, zl: .28, zr: .28, ll: 0, lr: 0, lean: 0, sy: 1 };
      let hop = 0;
      if (o.cheer) { q.zl = q.zr = 2.6 + Math.sin(time * 16) * .25; hop = Math.abs(Math.sin(time * 9)) * .25; q.ll = Math.sin(time * 9) * .4; q.lr = -q.ll; }
      else if (!o.ground) {
        const up = o.vy > 0; q.sy = 1 + Math.min(.2, Math.abs(o.vy) * .012);
        if (up) { q.al = -2.5; q.ar = .7; q.ll = -1.0; q.lr = .65; q.lean = .16; }
        else { q.zl = q.zr = 1.9 + Math.sin(time * 26) * .35; q.ll = -.45 + Math.sin(time * 18) * .2; q.lr = .35 - Math.sin(time * 18) * .2; q.lean = -.06; }
      } else if (sp > .08) {
        const s = Math.sin(run); q.ll = s * 1.05 * sp; q.lr = -s * 1.05 * sp; q.al = -s * 1.1 * sp; q.ar = s * 1.1 * sp; q.lean = .2 * sp; hop = Math.abs(Math.cos(run)) * .09 * sp;
      } else {
        q.sy = 1 + Math.sin(time * 3) * .018; q.al = Math.sin(time * 3) * .06; q.ar = -q.al;
        if (o.menu && time % 5 < 2.2) q.zr = 2.5 + Math.sin(time * 12) * .4;
      }
      const k = o.ground && sp > .08 ? 40 : 17;
      for (const n in pose) pose[n] = L(pose[n], q[n], k, dt);
      land = Math.max(0, land - dt * 4.6);
      duck = L(duck, o.duck ? 1 : 0, 24, dt); // kyykky: velho painuu matalaksi, hattu taipuu taakse
      const y = (pose.sy - Math.sin(land * Math.PI) * .3) * (1 - .4 * duck); sq.scale.set(1 / Math.sqrt(y), y, 1 / Math.sqrt(y));
      body.position.y = hop; body.rotation.x = pose.lean + .3 * duck;
      arms[0].rotation.set(pose.al, 0, -pose.zl); arms[1].rotation.set(pose.ar, 0, pose.zr);
      legs[0].rotation.x = pose.ll; legs[1].rotation.x = pose.lr;
      // Jälkiliike: parran, korvien ja hatun kärjen heilunta
      lag = L(lag, o.vy, 9, dt); lagY = L(lagY, o.vx * o.face, 6, dt);
      beard.rotation.x = -.12 - lag * .03 + pose.lean * .5 + Math.sin(time * 2.6) * .04; staff.rotation.x = -pose.al * .75 + .1; staff.rotation.z = pose.zl * .8;
      const gl = .19 + Math.sin(time * 5) * .02 + wing * .16; glow.scale.setScalar(gl); orb.rotation.y = time;
      ears.forEach((e, i) => { const d = i ? 1 : -1; e.rotation.z = -d * (1.15 + lag * .035 + Math.sin(time * 2 + i) * .04); });
      tip.rotation.x = lag * .035 + Math.sin(time * 2.3) * .04 - lagY * .03 - duck * .95;
      head.rotation.x = -pose.lean * .6 - (o.ground ? 0 : lag * .012); head.rotation.y = o.ground && sp < .08 && !o.menu ? Math.sin(time * .9) * .22 : 0;
      blink -= dt; if (blink < 0) blink = 1.6 + Math.random() * 3; eyes.scale.y = blink < .11 ? .12 : dz > 0 ? .45 + Math.sin(time * 9) * .2 : 1; eyes.rotation.z = dz > 0 ? Math.sin(time * 7) * .35 : 0;
      const wow = o.cheer || (!o.ground && o.vy < -5); mouth.scale.set(wow ? .06 : .045, wow ? .065 : .02, .02);
      wing = Math.max(0, wing - dt * 1.7); const w = Math.min(1, wing * 2.5) ; wm.opacity = .25 + .65 * w;
      wings.forEach((g, i) => { const d = i ? 1 : -1; g.scale.setScalar(.42 + .75 * w); g.rotation.y = d * (w > .02 ? Math.sin(time * 62) * .7 * w + .25 : 1.05); });
    }
    // Haihtuminen: pikselit katoavat satunnaisessa järjestyksessä, kun gone kulkee 0 -> 1
    const gone = { value: 0 }, seen = new Set();
    root.traverse(o => { const m = o.material; if (!m || seen.has(m)) return; seen.add(m); m.onBeforeCompile = s => { s.uniforms.gone = gone; s.fragmentShader = 'uniform float gone;\n' + s.fragmentShader.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif(gone>0.&&fract(sin(dot(floor(gl_FragCoord.xy/4.),vec2(12.99,78.23)))*43758.5)<gone*1.05)discard;'); }; });
    return { root, fade: v => { gone.value = v; }, update, landed: () => { land = .85; }, flap: () => { wing = 1; } };
  }
  return { create, toon, part };
})();
