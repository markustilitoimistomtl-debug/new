// Taustamusiikki ja taikaefektit tulevat tiedostoista; hypyt, askeleet ja sade syntetisoidaan.
const Sound = (() => {
  const MUSIC = .25, EFFECTS = 1, SYNTH = 2; // voimakkuudet: musiikki 25 %, tehosteet 100 %; hiljaiset syntetisoidut tehosteet nostetaan samalle tasolle
  let ac, out, noise, on = true, step = 0, chord = 0, timer, tune = null, want = false, rainG; const tunes = {};
  const play = () => { if (tune && want && on) tune.play().catch(() => {}); else if (tune) tune.pause(); };
  const scale = [261.6, 293.7, 329.6, 392, 440, 523.3, 587.3, 659.3, 784, 880], mel = [0, 2, 4, 3, 5, 4, 7, 5, 6, 4, 8, 7, 5, 3, 4, 2];
  function start() {
    if (ac) { ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    out = ac.createGain(); out.gain.value = on ? 1 : 0;
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .12; out.connect(lim).connect(ac.destination); // päällekkäiset tehosteet eivät säröydy
    const b = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (Math.random() < .004 ? 1.6 : .5);
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); noise = n.buffer = b; n.loop = true; f.type = 'lowpass'; f.frequency.value = 1500; g.gain.value = .045; rainG = g;
    n.connect(f).connect(g).connect(out); n.start();
    load(); pad(); timer = setInterval(pad, 6000);
  }
  // Efekti tiedostosta. Palauttaa false, jos se ei ole vielä valmis, jolloin soitetaan syntetisoitu varaääni.
  const bufs = {};
  function load() { for (const k in SFX) { const b = Uint8Array.from(atob(SFX[k]), c => c.charCodeAt(0)).buffer; ac.decodeAudioData(b, r => { bufs[k] = r; }, () => {}); } }
  function fx(k, vol, wait = 0, rate = 1) { if (!ac || !bufs[k]) return false; const n = ac.createBufferSource(), g = ac.createGain(); n.buffer = bufs[k]; n.playbackRate.value = rate; g.gain.value = vol; n.connect(g).connect(out); n.start(ac.currentTime + wait); return true; }
  function song(src) {
    const a = new Audio(src); a.loop = true; a.volume = MUSIC;
    if (Math.abs(a.volume - MUSIC) > .01 && ac) { const g = ac.createGain(); g.gain.value = MUSIC; ac.createMediaElementSource(a).connect(g).connect(ac.destination); } // iPhone ei tottele volume-arvoa
    return a;
  }
  function tone(f, len, vol, type = 'sine', to, wait = 0, att = .006, amp = SYNTH) {
    vol *= amp;
    if (!ac || ac.state !== 'running') return; const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(.0004, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + .05);
  }
  function pad() { if (document.hidden || want) return; // taustamusiikin aikana ei sointuja
    [[130.8, 196, 329.6], [110, 164.8, 261.6], [87.3, 174.6, 220], [98, 146.8, 246.9]][chord++ % 4].forEach(f => { tone(f, 7, .035, 'triangle', 0, 0, 2, 1); tone(f * 1.004, 7, .02, 'sine', 0, 0, 2.4, 1); }); }
  return {
    start, get on() { return on; }, toggle() { on = !on; if (out) out.gain.value = on ? 1 : 0; play(); return on; },
    music(src) { want = !!src; const next = src ? tunes[src] || (tunes[src] = song(src)) : null; if (tune && tune !== next) tune.pause(); tune = next || tune; play(); },
    rain(v) { if (rainG) rainG.gain.value = v ? .045 : .006; },
    splash(v = 1) { if (!ac || ac.state !== 'running') return; const t = ac.currentTime, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; f.type = 'bandpass'; f.Q.value = .7; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(500, t + .4); g.gain.setValueAtTime(.32 * v, t); g.gain.exponentialRampToValueAtTime(.0005, t + .5); n.connect(f).connect(g).connect(out); n.start(t, Math.random() * 2, .55); },
    rung() { tone(420 + Math.random() * 60, .05, .05, 'triangle', 300); }, whistle() { tone(1500, .8, .05, 'sine', 420); }, thud() { tone(120, .3, .2, 'triangle', 42); tone(300, .08, .08, 'square', 90); }, charm() { [0, 4, 7, 12, 16].forEach((s, i) => tone(659.3 * 2 ** (s / 12), .5, .07, 'triangle', 0, i * .06)); },
    tick() { tone(1250, .06, .07, 'square'); }, dizzy() { [0, 1, 2, 3, 4, 5].forEach(i => tone(i % 2 ? 620 : 830, .22, .07, 'triangle', i % 2 ? 480 : 700, i * .13)); tone(95, .25, .2, 'sine', 50); },
    window(n) { if (fx('window', EFFECTS, 0, 1 + (n % 4) * .03)) return; const f = scale[n % 5]; tone(150, .07, .1, 'square', 90); tone(f * 2, .7, .09, 'triangle', 0, .05); tone(f * 3, .5, .05, 'sine', 0, .12); },
    phoenix() { if (fx('phoenix', EFFECTS)) return; [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => tone(392 * 2 ** (s / 12), 1.1, .09, 'triangle', 0, i * .08)); tone(900, 1.1, .1, 'sawtooth', 2100, .55, .05); },
    sleep(v) { if (ac) v ? ac.suspend() : ac.resume(); if (v && tune) tune.pause(); else play(); },
    jump() { tone(300, .16, .09, 'triangle', 620); }, flap() { tone(520, .2, .07, 'triangle', 1100); tone(90, .16, .05, 'square', 140); },
    land() { if (want) { tone(170, .09, .09, 'sine', 80); return; } const f = scale[mel[step++ % mel.length]]; tone(f, .8, .13); tone(f * 2, .4, .035); },
    spring() { tone(220, .4, .14, 'triangle', 1300); }, orb(n) { if (fx('orb', EFFECTS)) return; [0, 4, 7].forEach((s, i) => tone(523.3 * 2 ** ((s + n * 2) / 12), .9, .08, 'sine', 0, i * .06)); }, ready() { if (fx('ready', EFFECTS, .45)) return; [392, 523.3, 659.3, 784].forEach((f, i) => tone(f, .9, .08, 'triangle', 0, .25 + i * .08)); },
    crack() { tone(190, .14, .06, 'square', 70); },
    fall() { tone(520, .6, .13, 'triangle', 90); tone(120, .35, .14, 'sine', 45, .5); },
    win() { step = 0; if (bufs.vanish) return; [0, 2, 3, 5, 7, 8].forEach((i, n) => tone(scale[i], .9, .12, 'triangle', 0, n * .09)); },
    over() { [5, 3, 2, 0].forEach((i, n) => tone(scale[i] / 2, .8, .13, 'triangle', 0, n * .2)); },
    steam() { if (fx('vanish', EFFECTS)) return; if (!ac || ac.state !== 'running') return; const t = ac.currentTime + .5, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; f.type = 'bandpass'; f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(6500, t + 1.8); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.22, t + .25); g.gain.exponentialRampToValueAtTime(.0005, t + 1.9); n.connect(f).connect(g).connect(out); n.start(t); n.stop(t + 2); },
    spark(v = 1) { if (!ac || ac.state !== 'running') return; for (let i = 0; i < 5; i++) { const t = ac.currentTime + i * .07 + Math.random() * .04, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; f.type = 'highpass'; f.frequency.value = 2600 + Math.random() * 2600; g.gain.setValueAtTime(.2 * v, t); g.gain.exponentialRampToValueAtTime(.0005, t + .05); n.connect(f).connect(g).connect(out); n.start(t, Math.random() * 2, .06); } tone(95, .4, .05 * v, 'sawtooth', 140); },
    wind(v = 1, d = 3) { if (!ac || ac.state !== 'running') return; const t = ac.currentTime, n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noise; n.loop = true; f.type = 'bandpass'; f.Q.value = 1.6; f.frequency.setValueAtTime(320, t); f.frequency.linearRampToValueAtTime(980, t + d * .35); f.frequency.linearRampToValueAtTime(620, t + d * .6); f.frequency.linearRampToValueAtTime(260, t + d); g.gain.setValueAtTime(.0005, t); g.gain.linearRampToValueAtTime(.3 * v, t + d * .25); g.gain.linearRampToValueAtTime(.0005, t + d); n.connect(f).connect(g).connect(out); n.start(t); n.stop(t + d + .1); },
    zap() { this.spark(1.6); tone(1400, .3, .12, 'sawtooth', 60); tone(70, .5, .16, 'square', 38); },
    thunder() { tone(70, 1.8, .22, 'sawtooth', 28, .25, .08); }
  };
})();
