'use strict';
/* Twin Tides — tiny WebAudio chimes, no assets needed. */
const TTAudio = (() => {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
      catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, at, dur, type, gain) {
    const c = ensure();
    if (!c) return;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, c.currentTime + at);
    g.gain.exponentialRampToValueAtTime(gain || 0.14, c.currentTime + at + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + at + dur);
    o.connect(g).connect(c.destination);
    o.start(c.currentTime + at);
    o.stop(c.currentTime + at + dur + 0.05);
  }
  return {
    found(combo) {
      const base = 660 + Math.min(combo, 6) * 60;
      tone(base, 0, 0.22, 'sine', 0.16);
      tone(base * 1.5, 0.07, 0.3, 'sine', 0.13);
    },
    wrong() { tone(196, 0, 0.2, 'triangle', 0.12); tone(165, 0.08, 0.24, 'triangle', 0.1); },
    hint() { tone(880, 0, 0.16, 'sine', 0.1); tone(1175, 0.1, 0.22, 'sine', 0.09); },
    win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.13, 0.42, 'sine', 0.15)); },
    click() { tone(520, 0, 0.07, 'triangle', 0.07); },
  };
})();
