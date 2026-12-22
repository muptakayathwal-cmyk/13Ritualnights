// Everything you hear is synthesised here, so the page needs no audio files.
const Sound = (() => {
  let ac, master, music, amb, sfx, wet, noise, vibe = null, on = true, run = 0, live = [], vol = { music: .7, amb: .7 };
  const now = () => ac.currentTime, R = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
  const node = (g, to) => { const n = ac.createGain(); n.gain.value = g; n.connect(to); return n; };

  function init() {
    if (ac) { if (ac.state !== 'running') ac.resume(); return true; }
    const A = window.AudioContext || window.webkitAudioContext; if (!A) return false;
    ac = new A(); const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
    master = node(on ? .9 : 0, comp);
    const len = ac.sampleRate * 3.6, ir = ac.createBuffer(2, len, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    const cv = ac.createConvolver(); cv.buffer = ir; cv.connect(node(.55, master)); wet = node(1, cv);
    music = node(vol.music, master); music.connect(wet); amb = node(vol.amb, master); sfx = node(.9, master); sfx.connect(node(.25, wet));
    const nb = ac.createBuffer(1, ac.sampleRate * 5, ac.sampleRate), d = nb.getChannelData(0); let b = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; b = b * .97 + w * .03; d[i] = w * .35 + b * 3; } noise = nb;
    document.addEventListener('visibilitychange', () => document.hidden ? ac.suspend() : ac.resume());
    if (vibe) start(vibe);
    return true;
  }
  const env = (to, peak, a, dur, t = now()) => { const g = ac.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); g.connect(to); return g; };
  function osc(f, to, dur, type = 'sine', t = now()) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(to); o.start(t); if (dur) o.stop(t + dur); return o; }
  function hiss(to, type, f, q, dur, t = now()) { const s = ac.createBufferSource(); s.buffer = noise; s.loop = true; const b = ac.createBiquadFilter(); b.type = type; b.frequency.setValueAtTime(f, t); b.Q.value = q; s.connect(b); b.connect(to); s.start(t, Math.random() * 4); if (dur) s.stop(t + dur); return { s, b }; }
  // singing bowl: inharmonic partials in detuned pairs so they slowly beat
  const bowl = (f, v, dur = 10, to = music) => [[1, 1], [2.71, .42], [5.15, .16], [8.3, .05]].forEach(([m, a], i) => { const g = env(to, v * a, .03, dur / (1 + i * .55)); osc(f * m, g, dur); osc(f * m * 1.0035, g, dur); });
  const pluck = (f, v, to = music) => { osc(f, env(to, v, .004, 1.7), 1.8); osc(f * 5.4, env(to, v * .16, .002, .18), .3); osc(f * 2, env(to, v * .2, .004, .7), .8); };
  const box = (f, v, to = music) => { osc(f, env(to, v, .003, 2.4), 2.5); osc(f * 3.01, env(to, v * .28, .002, .9), 1); osc(f * 6.2, env(to, v * .08, .002, .3), .4); };

  function loop(id, a, b, fn) { const go = () => { if (id !== run) return; if (ac.state === 'running' && on) fn(); setTimeout(go, R(a, b) * 1000); }; setTimeout(go, R(a, b) * 400); }
  function drone(fs, v) { fs.forEach((f, i) => { const g = node(0, music); g.gain.linearRampToValueAtTime(v / (i + 1), now() + 5); const o = osc(f, g, 0, i > 1 ? 'triangle' : 'sine'), l = osc(.05 + i * .031, node(v / (i + 1) * .4, g.gain)); live.push(o, l, g); }); }
  function bed(type, f, q, v, wob) { const g = node(0, amb); g.gain.linearRampToValueAtTime(v, now() + 3); const h = hiss(g, type, f, q); live.push(h.s, g); if (wob) { live.push(osc(wob[0], node(wob[1], h.b.frequency)), osc(wob[0] * .63, node(v * .5, g.gain))); } }
  const OM = 136.1, PENT = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3, 2];
  const crackle = (n, v) => { for (let i = 0; i < n; i++) { const t = now() + Math.random() * .5; hiss(env(amb, v * R(.3, 1), .001, R(.012, .05), t), 'bandpass', R(1200, 5200), 1.4, .08, t); } };

  function start(k) {
    vibe = k; if (!ac) return; stop(); const id = ++run;
    if (k === 'candle') {
      drone([OM / 2, OM, OM * 1.5], .1); bed('lowpass', 210, .5, .1, [.13, 60]);
      loop(id, .3, 1.1, () => crackle(1 + Math.random() * 4 | 0, .22));
      loop(id, 6, 12, () => bowl(OM * pick([1, 1.5, 2, 2, 3, 2.25]), .13, 11));
    } else if (k === 'plant') {
      drone([98, 196, 294], .05); bed('bandpass', 1050, .5, .09, [.21, 260]); bed('lowpass', 420, .4, .06, [.07, 120]);
      loop(id, 1.6, 5.5, () => { const f = R(2300, 3900), n = 2 + Math.random() * 4 | 0, kind = Math.random(); for (let i = 0; i < n; i++) { const t = now() + i * R(.11, .19), o = osc(f, env(amb, R(.02, .055), .015, .12, t), .14, 'sine', t); o.frequency.exponentialRampToValueAtTime(f * (kind > .5 ? 1.35 : .74), t + .1); } });
      loop(id, 1.3, 4.2, () => { pluck(196 * pick(PENT) * pick([1, 2, 2]), .12); if (Math.random() > .6) setTimeout(() => id === run && pluck(392 * pick(PENT), .08), 260); });
      loop(id, 14, 24, () => bowl(196, .07, 10));
    } else {
      drone([110, 164.8, 220], .055); bed('bandpass', 420, 1.6, .2, [.09, 210]); bed('lowpass', 160, .5, .1, [.05, 40]);
      const tune = [0, 2, 4, 2, 5, 4, 2, 0, 1, 3, 4, 1]; let i = 0;
      loop(id, .75, 1.9, () => { if (Math.random() < .26) return; box(440 * PENT[tune[i++ % 12]] * pick([1, 1, 2]), .075); });
      loop(id, 9, 17, () => { for (let j = 0; j < 7; j++) { const t = now() + j * .2; hiss(env(amb, j % 2 ? .02 : .04, .004, .09, t), 'highpass', 7800, 3, .12, t); } });
      loop(id, 12, 20, () => bowl(220, .06, 9));
    }
  }
  function stop() { run++; const old = live; live = []; old.forEach(n => { try { if (n.gain) { n.gain.cancelScheduledValues(now()); n.gain.setTargetAtTime(0, now(), .4); } else n.stop(now() + 1.6); } catch (e) {} }); }
  const play = fn => (...a) => { if (ac && on && ac.state === 'running') fn(...a); };

  return {
    init, start, get on() { return on; },
    toggle(v = !on) { on = v; if (ac) master.gain.setTargetAtTime(on ? .9 : 0, now(), .15); return on; },
    volume(which, v) { vol[which] = v; if (ac) (which === 'music' ? music : amb).gain.setTargetAtTime(v, now(), .1); },
    fold: play(() => [0, .16].forEach(o => { const t = now() + o, h = hiss(env(sfx, .3, .02, .16, t), 'bandpass', 2400, .8, .2, t); h.b.frequency.exponentialRampToValueAtTime(5200, t + .14); })),
    rustle: play(() => hiss(env(sfx, .16, .01, .1), 'bandpass', 3400, .9, .14)),
    shake: play(() => [0, .09, .17, .28].forEach(o => { const t = now() + o; hiss(env(sfx, .24, .008, .08, t), 'bandpass', R(1800, 3600), 1, .12, t); osc(R(170, 240), env(sfx, .06, .003, .09, t), .1, 'triangle', t); })),
    burn: play(() => { const t = now(), h = hiss(env(sfx, .5, .5, 2.6), 'bandpass', 260, .6, 2.7); h.b.frequency.exponentialRampToValueAtTime(1900, t + .6); h.b.frequency.exponentialRampToValueAtTime(320, t + 2.5); for (let i = 0; i < 46; i++) { const q = t + .15 + Math.random() * 2.1; hiss(env(sfx, R(.08, .36), .001, R(.012, .05), q), 'bandpass', R(1400, 6000), 1.6, .08, q); } }),
    chime: play(n => { const s = [1, 9 / 8, 5 / 4, 3 / 2, 5 / 3], f = 272.2 * s[n % 5] * (1 + Math.floor(n / 5)); bowl(f, .24, 7, sfx); box(f * 2, .1, sfx); }),
    nope: play(() => { osc(196, env(sfx, .2, .004, .16), .2, 'triangle'); osc(147, env(sfx, .2, .004, .2, now() + .12), .3, 'triangle', now() + .12); }),
    tap: play(() => osc(520, env(sfx, .07, .003, .08), .1, 'triangle')),
    blow: play(() => hiss(env(sfx, .3, .06, .5), 'bandpass', 900, .7, .55)),
    purr: play(() => { const g = env(sfx, .5, .2, 1.8), a = node(.5, g); hiss(a, 'lowpass', 240, 1, 1.8); osc(24, node(.5, a.gain), 1.8); }),
    meow: play(() => { const t = now(), g = env(sfx, .11, .06, .5), b = ac.createBiquadFilter(); b.type = 'bandpass'; b.frequency.value = 1300; b.Q.value = 1.6; b.connect(g); const o = osc(520, b, .5, 'sawtooth'); o.frequency.linearRampToValueAtTime(820, t + .14); o.frequency.linearRampToValueAtTime(430, t + .46); }),
    boom: play(() => { const o = osc(120, env(sfx, .3, .005, .5), .6); o.frequency.exponentialRampToValueAtTime(40, now() + .4); for (let i = 0; i < 16; i++) { const q = now() + .15 + Math.random() * .8; hiss(env(sfx, R(.02, .08), .001, .03, q), 'highpass', 4200, 1, .05, q); } })
  };
})();
