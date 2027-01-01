/* Seven singing bowls, one for each chakra, rubbed by its turning. Made here, with no recordings.
   What a real bowl does, and what this keeps:
   - its pitch belongs to the bowl. Turning faster never bends it.
   - rubbing wakes the lowest tone together with whole multiples of it (mode lock-in, Terwagne and Bush 2011); striking wakes the bowl's own uneven tones instead.
   - the sound has a pattern of four loud sides that follows the rubbing round, so someone standing still hears four swells for every turn (after Inacio, Henrique and Antunes).
   - it takes time to wake, and it rings on after the turning stops, the high tones fading first.
   Two pairs of neighbouring notes sit too close to sound well together (sacral with solar plexus, throat with third eye). When both of a pair are awake they trade places over one slow breath,
   so what is heard is always five notes that agree: first one five, then its mirror about the heart.
   Use: const b = Bowls(audioContext, output); each frame b.spin([seven turning speeds in radians a second]); b.tap(level, 0 to 1); b.quiet() is true once all have rung out; b.stop().
   Bowls.push and Bowls.slow are the spin itself. b.tune({ over: 1.25 }) tries a trait; b.deepen(0 to 1) is how well this browser knows its visitor. */
(root => {
  const TAU = Math.PI * 2, LOW = 261.62, SCALE = [1, 9 / 8, 32 / 27, 4 / 3, 3 / 2, 128 / 81, 16 / 9], RING = [1.1, 1.05, .9, 1, 1.15, .9, 1.25];
  const BREATH = 7.28, MATE = [-1, 2, 1, -1, 5, 4, -1], FIRST = [0, 1, 0, 0, 1, 0, 0];                 // the pairs that trade, and who leads
  const WHOLE = [1, 2, 3, 4, 5], FULL = [1, .5, .3, .13, .06], SHOW = [0, .25, .6, 1.05, 1.6];           // whole multiples, how strong each may get, and how much speed it needs
  const OWN = [[1, 1, 2.4], [2.83, .32, .8], [5.42, .1, .3]];                                            // a struck ring's own tones: ratio, strength, seconds
  /* what may be tuned. 1 is as built; nothing leaves its limits, and none of them can bend a bowl's pitch or put two clashing notes together.
     push and top are the feel of the spin, ring is both, the rest are the sound */
  const TRAITS = { push: [.6, 1.5, 'How much speed each bit of a drag adds.'], top: [.6, 1.1, 'The fastest a chakra can turn.'], ring: [.6, 1.6, 'How long a bowl rings on, and how long its chakra keeps turning.'], loud: [.5, 1.15, 'How loud the bowls are beside the other sounds.'],
    over: [.4, 1.6, 'How much of the high tones comes in with speed.'], waver: [.3, 1.5, 'How deep the slow wavering goes.'], warm: [0, 1.8, 'How much of a soft tone an octave below is laid under each bowl.'], chord: [.5, 2, 'How long five notes stay before they turn into their mirror.'] };
  const MOST = 12, FADE = .5, PUSH = 3.4;                                                                // radians a second at the top, share of speed lost each second, and speed per drag of one radius
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => (t = clamp(t, 0, 1)) * t * (3 - 2 * t);
  // turns a second -> how loud it wants to be (0 to 1), how bright, how many swells a second, how deep they are
  const wish = turns => { const u = Math.abs(turns); return u < .01 ? 0 : (u / (u + .4)) ** 1.25; };
  const tone = (k, turns) => k === 0 ? 1 : FULL[k] * (.3 * (k === 1) + (1 - .3 * (k === 1)) * (1 - Math.exp(-((Math.abs(turns) / SHOW[k]) ** 1.3))));
  const swells = turns => clamp(4 * Math.abs(turns), .45, 7.6), depth = turns => .3 / (1 + (4 * Math.abs(turns) / 6) ** 2) + .05;
  const note = i => LOW * SCALE[i];

  function Bowls(ac, out, { loud = .26, clockNow, tune = {} } = {}) {
    let T = {}, deep = 0; const set = (t = {}) => { tune = { ...tune, ...t }; for (const k in TRAITS) T[k] = clamp(tune[k] ?? 1, TRAITS[k][0], TRAITS[k][1]); }; set();
    // as someone returns and takes part (0 to 1) the bowls deepen for them: warmer, longer, richer. Louder never
    const t3 = k => T[k] * (1 + deep * ({ ring: .45, over: .3, warm: 1 }[k] || 0));
    const bus = ac.createGain(), now = clockNow || (() => ac.currentTime); bus.gain.value = loud; bus.connect(out);
    const all = SCALE.map((_, i) => ({ i, turns: 0, swell: 0, parts: WHOLE.map(() => 0), net: null, struck: 0 })); let last = now();
    const wakeUp = b => {
      const o = b.net = { trem: ac.createGain(), low: ac.createGain(), lfo: ac.createOscillator(), deep: ac.createGain(), v: [], osc: [] }, t = now();
      o.trem.gain.value = .9; o.deep.gain.value = 0; o.lfo.frequency.value = .45; o.lfo.connect(o.deep).connect(o.trem.gain); o.trem.connect(bus); o.lfo.start(t);
      o.low.gain.value = 0; o.low.connect(o.trem); const u = ac.createOscillator(); u.frequency.value = note(b.i) / 2; u.connect(o.low); u.start(t); o.osc.push(u);
      WHOLE.forEach((k, n) => { const v = ac.createGain(); v.gain.value = 0; v.connect(o.trem); o.v.push(v);
        for (const off of n ? [0] : [0, .31]) { const s = ac.createOscillator(), g = ac.createGain(); s.frequency.value = note(b.i) * k + off; g.gain.value = n ? 1 : off ? .22 : .78; s.connect(g).connect(v); s.start(t); o.osc.push(s); } });      // no bowl is perfectly round: its lowest tone is two tones a hair apart
    };
    const rest = b => { const o = b.net, t = now(); b.net = null; for (const s of [...o.osc, o.lfo]) s.stop(t + .3); o.trem.gain.setTargetAtTime(0, t, .05); setTimeout(() => o.trem.disconnect(), 700); };
    function spin(speeds) {
      const t = now(), dt = clamp(t - last, 0, .2); last = t; if (speeds) all.forEach((b, i) => b.turns = (speeds[i] || 0) / TAU); if (!dt) return;
      const side = .5 + .5 * Math.sin(t * TAU / BREATH / T.chord); let sum = 0;
      for (const b of all) {
        const u = Math.abs(b.turns), want = wish(b.turns), up = clamp(.9 / (.45 + u), .28, 1.5), down = 2.7 * RING[b.i] * t3('ring');
        b.swell += (want - b.swell) * (1 - Math.exp(-dt / (want > b.swell ? up : down)));
        b.parts = b.parts.map((v, k) => { const to = want * tone(k, b.turns); return v + (to - v) * (1 - Math.exp(-dt / (to > v ? up * (1 + .25 * k) : down / (1 + .55 * k)))); });
      }
      for (const b of all) {
        const mate = all[MATE[b.i]]; let share = 1;
        if (mate) { const turn = ease((FIRST[b.i] ? side : 1 - side) * 1.7 - .35), both = ease(mate.swell / Math.max(.02, b.swell) * 1.6 - .1); share = 1 - both * (1 - turn); }
        b.share = share; sum += (b.swell * share) ** 2;
        if (!b.net && b.swell > .002) wakeUp(b); else if (b.net && b.swell < .0012 && !wish(b.turns)) rest(b);
        if (b.net) { const o = b.net, d = Math.min(.5, depth(b.turns) * T.waver); b.parts.forEach((v, k) => o.v[k].gain.setTargetAtTime(v * share * (k ? t3('over') : 1), t, .045)); o.low.gain.setTargetAtTime(b.swell * share * .13 * t3('warm'), t, .09); o.lfo.frequency.setTargetAtTime(swells(b.turns) * (1 + .03 * (b.i - 3)), t, .25); o.deep.gain.setTargetAtTime(d, t, .15); o.trem.gain.setTargetAtTime(1 - d, t, .15); }
      }
      bus.gain.setTargetAtTime(loud * T.loud / (1 + .1 * deep + .12 * Math.max(0, t3('over') - 1)) / Math.sqrt(1 + .85 * Math.max(0, sum - .35)), t, .12);                // seven together are fuller than one, not seven times louder
    }
    function tap(i, hard = .6) {
      const b = all[i], t = now() + .005, h = clamp(hard, .05, 1); b.struck = t;
      OWN.forEach(([k, g, d]) => { const s = ac.createOscillator(), v = ac.createGain(), long = d * RING[i] * t3('ring'); s.frequency.value = note(i) * k; v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(.5 * h * g * (k > 1 ? h : 1), t + .012); v.gain.setTargetAtTime(0, t + .012, long / 1.6); s.connect(v).connect(bus); s.start(t); s.stop(t + long * 5); s.onended = () => v.disconnect(); });
    }
    return { spin, tap, tune: set, deepen: v => deep = clamp(v || 0, 0, 1), levels: () => all.map(b => b.swell * (b.share ?? 1)), quiet: () => all.every(b => !b.net) && all.every(b => now() - b.struck > 9 || !b.struck), stop: () => { for (const b of all) { b.turns = b.swell = 0; b.parts.fill(0); if (b.net) rest(b); } } };
  }
  Object.assign(Bowls, { note, SCALE, wish, tone, swells, depth, MATE, TRAITS, MOST, FADE, PUSH,
    /* the spin itself, so page and sound agree. v is the speed now, d the sideways drag and far the whole drag so far, both in radii of the chakra, t the tuned traits */
    push: (v, d, far, t = {}) => { const g = k => clamp(t[k] ?? 1, TRAITS[k][0], TRAITS[k][1]), top = MOST * g('top'), room = v * d > 0 ? Math.max(0, 1 - (v / top) ** 2) : 1; return clamp(v + d * PUSH * g('push') * (1 + 1.6 * Math.min(1, Math.abs(far) / 2)) * room, -top, top); },
    slow: (v, dt, t = {}) => Math.abs(v) < .03 ? 0 : v * Math.exp(-dt * FADE / clamp(t.ring ?? 1, TRAITS.ring[0], TRAITS.ring[1])) });
  if (typeof module !== 'undefined') module.exports = Bowls; else root.Bowls = Bowls;
})(this);
