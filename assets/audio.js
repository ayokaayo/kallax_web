// The sound of the page: one platter into a rotary mixer (three-band isolator, level). It never stops because of scrolling.
window.Deck = (() => {
  let ctx, out, level, iso = [], an, buf, send = null, want = -1, starting = null; const bytes = {}, loops = {};
  const api = { goal: 0, pos: 0, loaded: -1, start, load, speed, knob, blip, meter, preload: i => fetchTrack(i).catch(() => {}), beat, get ready() { return !!send && api.loaded >= 0; } };
  const fetchTrack = i => bytes[i] || (bytes[i] = fetch('assets/music/' + SET[i].f + '.mp3').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(e => { delete bytes[i]; throw e; }));
  async function loop(i) {
    if (loops[i]) return loops[i];
    const b = await ctx.decodeAudioData((await fetchTrack(i)).slice(0)), sr = b.sampleRate, L = b.getChannelData(0);
    // each file holds 32 bars plus a little of the start again, so any 32-bar stretch loops without a seam
    return loops[i] = { L, R: b.numberOfChannels > 1 ? b.getChannelData(1) : L, n: Math.min(32 * 4 * 60 / SET[i].bpm * sr, L.length - .06 * sr), off: Math.round(.05 * sr) };
  }
  function start() { // must be called from a click
    if (!starting) starting = (async () => {
      ctx = new (window.AudioContext || window.webkitAudioContext)(); ctx.resume();
      level = ctx.createGain(); level.gain.value = .75; an = ctx.createAnalyser(); an.fftSize = 1024; buf = new Float32Array(1024);
      iso = [['lowshelf', 220], ['peaking', 1000], ['highshelf', 4200]].map(([t, f]) => { const q = ctx.createBiquadFilter(); q.type = t; q.frequency.value = f; if (t === 'peaking') q.Q.value = .5; return q; });
      const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -4; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .12;
      iso[0].connect(iso[1]).connect(iso[2]).connect(level).connect(lim).connect(an).connect(ctx.destination);
      let node; try { await ctx.audioWorklet.addModule('assets/platter.js'); node = new AudioWorkletNode(ctx, 'platter', { numberOfInputs: 0, outputChannelCount: [2] }); node.port.onmessage = e => { api.pos = e.data; }; send = m => node.port.postMessage(m); }
      catch (e) { const p = new Platter(); node = ctx.createScriptProcessor(2048, 0, 2); node.onaudioprocess = e => { p.render(e.outputBuffer.getChannelData(0), e.outputBuffer.getChannelData(1)); api.pos = p.pos; }; send = m => p.message(m); }
      node.connect(iso[0]); send({ goal: api.goal });
    })(); else if (ctx) ctx.resume();
    return starting;
  }
  async function load(i) { // the old record keeps playing until the new one is ready
    want = i; if (!starting) { api.preload(i); return; } await starting;
    try { const l = await loop(i); if (want === i) { send({ loop: l }); api.loaded = i; } } catch (e) { /* offline: the page still works, silently */ }
  }
  function speed(v) { if (Math.abs(v - api.goal) < 1e-4) return; api.goal = v; if (send) send({ goal: v }); }
  function knob(k, v) { if (!ctx) return; const t = ctx.currentTime; if (k === 'level') level.gain.setTargetAtTime(v * v * 1.33, t, .02); else iso[k].gain.setTargetAtTime(v < .5 ? -34 * Math.pow(1 - v * 2, 1.4) : (v - .5) * 14, t, .02); }
  function meter() { if (!an) return 0; an.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x; return Math.sqrt(s / buf.length); }
  function beat() { // where we are inside the current beat, 0 to 1, as heard (the sound card adds a little delay)
    const l = loops[api.loaded]; if (!l || !send) return 1; const b = l.n / 128, x = (api.pos + l.off - ((ctx.outputLatency || ctx.baseLatency || .02) + .012) * ctx.sampleRate * api.goal) / b; return x - Math.floor(x);
  }
  function blip(f) { if (!ctx) return; const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime; o.type = 'square'; o.frequency.value = f; g.gain.setValueAtTime(.04, t); g.gain.exponentialRampToValueAtTime(.0001, t + .06); o.connect(g).connect(ctx.destination); o.start(); o.stop(t + .07); }
  return api;
})();
