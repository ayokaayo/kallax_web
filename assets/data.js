// true for the stacked layout; the same condition as in style.css
window.stacked = () => matchMedia('(max-aspect-ratio:4/5),(max-width:820px) and (min-height:481px)').matches;
// The set used across the page, in BPM order. Artists and titles are invented; the music was made for this page (music/).
window.SET = [
  { t: 'Paper Sun',     a: 'The Ferry Band', g: 'Disco',          f: 'disco',   s: 'B2', bpm: 116, len: 298, c: '#ffd53d', k: '#0f0f0f' },
  { t: 'Cassis',        a: 'Duo Verano',     g: 'Deep house',     f: 'deep',    s: 'A2', bpm: 120, len: 381, c: '#ff8fc7', k: '#0f0f0f' },
  { t: 'Night Bus 14',  a: 'Ilse & Omar',    g: 'House',          f: 'house',   s: 'A',  bpm: 123, len: 425, c: '#2b4bff', k: '#f5f5f5' },
  { t: 'Low Tide',      a: 'Costa Nera',     g: 'Dub techno',     f: 'dub',     s: 'A1', bpm: 125, len: 512, c: '#cfd3cf', k: '#0f0f0f' },
  { t: 'Eleven Dots',   a: 'Kleine Pause',   g: 'Minimal techno', f: 'minimal', s: 'B1', bpm: 127, len: 468, c: '#f5f5f5', k: '#0f0f0f' },
  { t: 'Wet Floor',     a: 'Nadia Volt',     g: 'Acid',           f: 'acid',    s: 'A1', bpm: 129, len: 394, c: '#b9f227', k: '#0f0f0f' },
  { t: 'Last Orders',   a: 'Harbour Sound',  g: 'Breaks',         f: 'breaks',  s: 'B1', bpm: 131, len: 340, c: '#ff4b2b', k: '#0f0f0f' },
  { t: 'Dial Tone',     a: 'Unit Four',      g: 'Electro',        f: 'electro', s: 'AA', bpm: 133, len: 350, c: '#0f0f0f', k: '#ffd53d' },
  { t: 'Second Floor',  a: 'Marble Room',    g: 'Techno',         f: 'techno',  s: 'A',  bpm: 136, len: 402, c: '#8a8a8a', k: '#0f0f0f' },
  { t: 'Canopy',        a: 'Deep Fern',      g: 'Jungle',         f: 'jungle',  s: 'B',  bpm: 164, len: 331, c: '#00a86b', k: '#f5f5f5' }
];
window.mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');

// Draws one sleeve front: each genre gets its own graphic language. Used for the 3D sleeves and the phone.
window.drawSleeve = function (g, S, r) {
  const f = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x * S, y * S, w * S, h * S); };
  const disc = (c, x, y, d) => { g.fillStyle = c; g.beginPath(); g.arc(x * S, y * S, d * S, 0, 7); g.fill(); };
  const poly = (c, p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x * S, y * S)); g.fill(); };
  const type = (t, x, y, z, w, c = r.k, wt = 900) => { g.fillStyle = c; g.textBaseline = 'top'; g.textAlign = 'left'; g.font = `${wt} ${z * S}px Archivo`; g.fillText(t, x * S, y * S, w * S); };
  const line = (c, w, p) => { g.strokeStyle = c; g.lineWidth = w * S; g.beginPath(); p.forEach(([x, y]) => g.lineTo(x * S, y * S)); g.stroke(); };
  const head = (c = r.k, y = .06) => { type(r.t, .06, y, .088, .7, c, 700); type(r.a, .06, y + .1, .046, .7, c, 500); g.textAlign = 'right'; g.font = `500 ${.046 * S}px Archivo`; g.fillText(r.s, .94 * S, (y + .012) * S); };
  const B = '#0f0f0f', W = '#f5f5f5', Y = '#ffd53d', R = '#ff4b2b', U = '#2b4bff', P = '#ff8fc7';
  g.save(); g.beginPath(); g.rect(0, 0, S, S); g.clip(); f(r.c, 0, 0, 1, 1);
  ({
    disco() { // a low sun, drawn in fine rays
      for (let i = 0; i <= 90; i++) { const a = Math.PI * (1 + i / 90); line(i % 3 ? B : R, i % 3 ? .0025 : .009, [[.5 + .3 * Math.cos(a), .98 + .3 * Math.sin(a)], [.5 + .66 * Math.cos(a), .98 + .66 * Math.sin(a)]]); } disc(R, .5, .98, .27); head();
    },
    deep() { // two discs, one overlap
      disc(B, .38, .64, .27); disc(W, .67, .64, .27); g.save(); g.beginPath(); g.arc(.38 * S, .64 * S, .27 * S, 0, 7); g.clip(); disc(R, .67, .64, .27); g.restore(); head();
    },
    house() { // street lights from a moving bus
      const q = n => (n * 7919 % 101) / 101; for (let i = 0; i < 46; i++) { const y = .36 + i * .0128, x = q(i + 3) * .8 - .1, l = .12 + q(i * 5 + 1) * .7; line(i % 4 === 1 ? Y : i % 7 === 2 ? P : W, .003 + (i % 5 === 0 ? .005 : 0), [[x, y], [x + l, y]]); } head(W);
    },
    dub() { // one line, echoing away
      for (let i = 0; i < 13; i++) { g.strokeStyle = B; g.lineWidth = S * (.026 - i * .0018); g.beginPath(); for (let x = 0; x <= 60; x++) { const u = x / 60; g.lineTo(u * S, (.36 + i * .047 + Math.exp(-Math.pow((u - .62) * 6, 2)) * -.2 * Math.exp(-i * .16) * Math.sin(u * 40 + i * .5) - .02) * S); } g.stroke(); }
      head();
    },
    minimal() { // eleven dots, one of them wrong
      for (let i = 0; i < 11; i++) disc(i === 7 ? R : B, .12 + (i % 4) * .2 + (i === 7 ? .05 : 0), .4 + Math.floor(i / 4) * .2, i === 7 ? .075 : .055);
      head();
    },
    acid() { // a floor that will not lie flat
      g.fillStyle = B; for (let i = 0; i < 15; i += 1) { const o = -.12 + i * .086, w = .043, p = []; const X = v => .11 * Math.sin(v * 7.5 + 1) * (1 - Math.abs(v - .65)) + .05 * Math.sin(v * 17); for (let k = 0; k <= 50; k++) { const v = .28 + k / 50 * .74; p.push([o + X(v), v]); } for (let k = 50; k >= 0; k--) { const v = .28 + k / 50 * .74; p.push([o + X(v) + w * (.55 + .45 * Math.sin(v * 9 + i * .4)), v]); } poly(B, p); } f(r.c, 0, 0, 1, .28); head();
    },
    breaks() { // one circle, cut and shifted
      for (let i = 0; i < 9; i++) { const y = .3 + i * .072; g.save(); g.beginPath(); g.rect(0, y * S, S, .0725 * S); g.clip(); disc(i % 3 === 1 ? W : B, .5 + [0, .1, -.06, .03, -.13, .07, 0, -.09, .05][i], .62, .31); g.restore(); } head();
    },
    electro() { // a dial
      for (let k = 0; k < 26; k++) for (let i = 0; i < 72; i++) { const a = i / 72 * 2 * Math.PI, d = .05 + k * .0118, on = (i * 5 + k * 3) % 72 < 40 - k; if (k % 2 === 0) disc(on ? Y : U, .5 + d * Math.cos(a), .63 + d * Math.sin(a), on ? .0045 : .0026); } head(Y);
    },
    techno() { // looking up a stairwell
      for (let i = 0; i < 17; i++) { const k = 1 - i / 17, h = .4 * k; g.save(); g.translate(.5 * S, .64 * S); g.rotate(i * .075); g.strokeStyle = B; g.lineWidth = S * (.002 + .013 * k); g.strokeRect(-h * S * .78, -h * S * .78, h * 1.56 * S, h * 1.56 * S); g.restore(); } f(r.c, 0, 0, 1, .22); head();
    },
    jungle() { // leaves in layers
      const leaf = (c, x, y, l, a, n = 6) => { g.save(); g.translate(x * S, y * S); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * .5 * S, -l * .42 * S, l * S, 0); g.quadraticCurveTo(l * .5 * S, l * .42 * S, 0, 0); g.fill(); g.strokeStyle = B; g.lineWidth = S * .012; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * .92 * S, 0); for (let i = 1; i < n; i++) { const u = l * i / n; g.moveTo(u * S, 0); g.lineTo((u + .06) * S, -.075 * S); g.moveTo(u * S, 0); g.lineTo((u + .06) * S, .075 * S); } g.stroke(); g.restore(); };
      f('#063d29', 0, .3, 1, .7); disc(R, .64, .56, .17);
      leaf('#00a86b', -.05, 1.02, .75, -.95); leaf(Y, .3, 1.08, .62, -1.5); leaf('#00a86b', 1.05, 1.02, .72, -2.25); leaf('#b9f227', .02, .7, .42, -.35); leaf(P, 1.02, .72, .4, -2.8); leaf('#b9f227', .55, 1.1, .5, -1.1);
      f(r.c, 0, 0, 1, .29); head(W);
    }
  })[r.f]();
  g.restore();
};
