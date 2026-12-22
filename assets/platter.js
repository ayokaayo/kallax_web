// Plays a loop at the speed of the platter, one sample at a time, so scratching, braking and pitch act like vinyl.
// Loaded twice: as the audio thread's module, and as a plain script for browsers without AudioWorklet.
class Platter {
  constructor() { this.v = 0; this.goal = 0; this.pos = 0; this.gain = 0; this.loop = null; this.next = null; }
  message(m) { if (m.goal !== undefined) this.goal = m.goal; if (m.loop) this.next = m.loop; }
  render(L, R) {
    for (let i = 0; i < L.length; i++) {
      if (this.next) { this.gain -= .0016; if (this.gain <= 0 || !this.loop) { this.loop = this.next; this.next = null; this.pos = 0; this.gain = 0; } } else if (this.gain < 1) this.gain = Math.min(1, this.gain + .002);
      const l = this.loop; if (!l) { L[i] = R[i] = 0; continue; }
      this.v += (this.goal - this.v) * .0035; this.pos += this.v;
      if (this.pos >= l.n) this.pos -= l.n; else if (this.pos < 0) this.pos += l.n;
      const p = this.pos + l.off, a = p | 0, f = p - a, g = this.gain * Math.min(1, Math.abs(this.v) * 6);
      L[i] = (l.L[a] * (1 - f) + l.L[a + 1] * f) * g; R[i] = (l.R[a] * (1 - f) + l.R[a + 1] * f) * g;
    }
  }
}
if (typeof registerProcessor === 'function') registerProcessor('platter', class extends AudioWorkletProcessor {
  constructor() { super(); this.p = new Platter(); this.k = 0; this.port.onmessage = e => this.p.message(e.data); }
  process(_, o) { const c = o[0]; this.p.render(c[0], c[1] || new Float32Array(c[0].length)); if (++this.k % 6 === 0) this.port.postMessage(this.p.pos); return true; }
}); else window.Platter = Platter;
