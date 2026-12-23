// The turntable and the rotary mixer: modelled from measurements of real gear, lit by one lamp and a small photo studio.
// Units: the deck is 7.2 wide. Every control sits where a DJ expects it, with air around it.
window.Rig = function (T, kit) {
  const { col, tex, flat, std, add, K, Y, W, R: RED } = kit, PI = Math.PI;
  const INK = '#101010', CREAM = '#eceae4';
  const m = {
    cream: std(CREAM, .46, 0), dark: std('#1a1b1d', .62, .1), face: std('#1d1e20', .5, .25), rubber: std('#0c0c0d', .92, 0), yellow: std(Y, .38, 0), red: std(RED, .42, 0),
    metal: std('#d9dadb', .24, 1), satin: std('#c9cacc', .4, 1), knob: std('#17181a', .55, .3), black: std('#111213', .34, .5), well: std('#050506', .9, 0), white: std('#ffffff', .4, 0), gold: std('#e0a92a', .28, 1)
  };

  /* ---------- shapes ---------- */
  const rr = (w, h, r) => { const s = new T.Shape(), x = w / 2, y = h / 2; r = Math.min(r, x, y); s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, PI / 2, PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, PI, PI * 1.5); return s; };
  // a slab lying flat with soft edges: width x, height y (bottom at 0), depth z
  function slabGeo(w, h, d, r = .1, b = .035, grow = 0) {
    const g = new T.ExtrudeGeometry(rr(w - 2 * b + 2 * grow, d - 2 * b + 2 * grow, Math.max(.01, r - b + grow)), { depth: h - 2 * b + 2 * grow, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 10 });
    g.rotateX(-PI / 2); g.translate(0, b - grow, 0); return g;
  }
  const mesh = (g, mt, cast = true) => { const o = new T.Mesh(g, mt); o.castShadow = cast; o.receiveShadow = true; return o; };
  const slab = (w, h, d, mt, r, b, line = 0) => { const o = mesh(slabGeo(w, h, d, r, b), mt); return o; };
  const two = new Map(), both = q => { if (!two.has(q)) { const c = q.clone(); c.side = T.DoubleSide; two.set(q, c); } return two.get(q); };
  const lathe = (pts, mt, n = 72) => mesh(new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), n), both(mt));
  const disc = (r0, r1, mt, n = 96) => { const o = mesh(r0 ? new T.RingGeometry(r0, r1, n) : new T.CircleGeometry(r1, n), mt, false); o.rotation.x = -PI / 2; return o; };
  const cyl = (r, h, mt, n = 40, r2 = r) => mesh(new T.CylinderGeometry(r2, r, h, n), mt);
  // a knurled grip: a gear with many fine teeth
  function knurl(r, h, mt, teeth = 48, dep = .02) {
    const s = new T.Shape(); for (let i = 0; i <= teeth * 4; i++) { const a = i / (teeth * 4) * 2 * PI, q = r - dep * ((i % 4) < 2 ? 0 : 1); s.lineTo(q * Math.cos(a), q * Math.sin(a)); }
    const g = new T.ExtrudeGeometry(s, { depth: h - .04, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 2 }); g.rotateX(-PI / 2); g.translate(0, .02, 0); return mesh(g, mt);
  }
  const print = (w, d, px, draw) => { const o = new T.Mesh(new T.PlaneGeometry(w, d), flat('#ffffff', tex(Math.round(w * px), Math.round(d * px), (g, a, b) => { g.scale(px, px); g.translate(w / 2, d / 2); draw(g, a, b); }), true)); o.rotation.x = -PI / 2; return o; };
  const ledMat = c => new T.MeshBasicMaterial({ color: col(c) });
  const screw = (g, x, y, z) => { const s = add(g, cyl(.045, .02, m.satin, 24), x, y, z); const l = add(s, new T.Mesh(new T.BoxGeometry(.066, .01, .011), flat('#26272a')), 0, .011, 0); l.rotation.y = x * 3 + z; };

  const rig = new T.Group(), deck = new T.Group(); rig.add(deck);

  /* ---------- deck body ---------- */
  const DW = 7.2, DD = 5.6, TOP = .62, PX = -1.0, PZ = -.12;
  add(deck, slab(DW - .1, .3, DD - .1, m.dark, .12, .03), 0, .02, 0);
  add(deck, slab(DW - .12, .06, DD - .12, m.rubber, .16, .01), 0, .28, 0);
  add(deck, slab(DW, .26, DD, m.cream, .14, .03), 0, .36, 0);
  [[-3, -2.2], [3, -2.2], [-3, 2.2], [3, 2.2]].forEach(([x, z]) => { add(deck, cyl(.36, .2, m.rubber), x, -.12, z); add(deck, cyl(.37, .04, m.satin), x, -.04, z); });
  add(deck, print(DW, DD, 210, g => {
    g.fillStyle = INK; g.strokeStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle';
    const t = (s, x, z, k, w = 700) => { g.font = `${w} ${k}px Archivo`; g.fillText(s, x, z); };
    // pitch scale
    for (let i = -8; i <= 8; i++) { const z = 1.15 + i / 8 * .84, big = i % 4 === 0; g.fillRect(2.53, z - .008, big ? .13 : .07, big ? .014 : .008); if (big) t(i > 0 ? '+' + i : i < 0 ? '−' + -i : '0', 2.4, z + .005, .1); }
    t('Pitch', 3.05, 2.36, .095, 600); t('33', -1.98, 2.56 - .33, .001); t('Start / stop', -3.0, 2.59, .075, 600);
    // tonearm printing
    g.lineWidth = .009; g.beginPath(); g.arc(2.42, -1.62, .87, .2, 2.2); g.stroke(); for (let i = 0; i <= 10; i++) { const a = .2 + i * .2; g.beginPath(); g.moveTo(2.42 + .87 * Math.cos(a), -1.62 + .87 * Math.sin(a)); g.lineTo(2.42 + (i % 5 ? .91 : .95) * Math.cos(a), -1.62 + (i % 5 ? .91 : .95) * Math.sin(a)); g.stroke(); }
    // name plate
    g.save(); g.translate(1.27, 2.42); g.textAlign = 'left'; g.font = '800 .17px Archivo'; g.scale(1.12, 1); g.fillText('KALLAX', 0, 0); g.restore();
  }), 0, TOP + .004, 0);

  /* platter, mat, record */
  add(deck, disc(0, 2.44, m.well), PX, TOP + .006, PZ); add(deck, mesh(new T.TorusGeometry(2.44, .012, 8, 120), m.satin, false), PX, TOP + .004, PZ).rotation.x = PI / 2;
  const platter = new T.Group(); add(deck, platter, PX, TOP, PZ);
  const dots = tex(4096, 128, (g, w, h) => { g.fillStyle = '#b9babd'; g.fillRect(0, 0, w, h); g.fillStyle = '#141414'; [[256, 12, 9], [250, 40, 9], [240, 68, 9], [232, 96, 9]].forEach(([n, y, q]) => { for (let i = 0; i < n; i++) g.fillRect(i * w / n + 3, y, q, 17); }); });
  const rimMat = std('#ffffff', .3, .85); rimMat.map = dots;
  const wheel = new T.Group(); platter.add(wheel);
  const side = add(wheel, mesh(new T.CylinderGeometry(2.3, 2.36, .24, 144, 1, true), rimMat), 0, .17, 0); void side;
  add(wheel, lathe([[2.08, .27], [2.24, .3], [2.3, .29], [2.302, .27]], m.metal, 144));
  add(wheel, disc(0, 2.2, std('#ffffff', .85, 0)), 0, .285, 0).material.map = tex(1024, 1024, (g, S) => { g.fillStyle = Y; g.fillRect(0, 0, S, S); });
  const rec = new T.Group(); add(platter, rec, 0, .3, 0);
  const recMat = new T.ShaderMaterial({
    clipping: true, vertexShader: 'varying vec3 vP;varying vec3 vW;\n#include <clipping_planes_pars_vertex>\nvoid main(){vP=position;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vec4 mvPosition=viewMatrix*w;gl_Position=projectionMatrix*mvPosition;\n#include <clipping_planes_vertex>\n}',
    fragmentShader: `#include <clipping_planes_pars_fragment>
    varying vec3 vP;uniform float rot,fine,sway,lamp;
    float h(float n){return fract(sin(n)*43758.5453);}
    void main(){
#include <clipping_planes_fragment>
    float r=length(vP.xz)/2.12;float a=atan(vP.z,vP.x);
    float band=r*5.2+.1,id=floor(band),gap=smoothstep(.05,.0,abs(fract(band)-.5)-.475);gap=1.-smoothstep(.0,.03,min(fract(band),1.-fract(band)));
    if(r<.42||r>.955)gap=0.;
    float tone=mix(.8,1.15,h(id+3.));float gr=mix(.5,fract(r*96.),fine);float g2=mix(.5,fract(r*41.+.1*sin(a*3.+rot)),fine);
    float k=a+.62+sway;float s1=pow(abs(cos(k)),70.),s2=pow(abs(cos(k)),14.),s3=pow(abs(cos(k+1.15)),40.);
    vec3 c=vec3(.042,.042,.046)*tone;c+=vec3(.95,.97,1.)*s1*(.30+.22*gr)*(1.-gap*.7);c+=vec3(.75,.8,.9)*s2*(.07+.05*g2);c+=vec3(1.,.86,.45)*s3*(.06+.05*gr);
    c+=(gr-.5)*.016+gap*.035;if(r>.955)c=mix(vec3(.05),vec3(.34),s2);if(r<.42)c=vec3(.05)+s1*.18+s2*.05;
    // the deck lamp: a warm pool that falls off from the edge near the lamp, broken up by the grooves
    vec2 q=vP.xz-vec2(1.98,2.3);float d=length(q);float along=dot(normalize(q),normalize(vec2(-1.2,-1.75)));float cone=smoothstep(.8,1.,along)*exp(-d*.8)*2.7;
    float glint=pow(abs(dot(normalize(vP.xz),normalize(q))),18.);c+=lamp*vec3(1.,.6,.2)*cone*(.34+.4*gr+.8*glint)*(1.-gap*.5);
    gl_FragColor=vec4(c,1.);}`, uniforms: { rot: { value: 0 }, fine: { value: 1 }, sway: { value: 0 }, lamp: { value: 0 } }
  });
  const vinyl = add(rec, new T.Mesh(new T.CylinderGeometry(2.12, 2.12, .045, 160), recMat), 0, .022, 0); vinyl.castShadow = true;
  const labels = SET.map(r => tex(768, 768, (g, S) => {
    const c = r.c === K ? Y : r.c, C = S / 2; g.fillStyle = c; g.fillRect(0, 0, S, S); g.strokeStyle = g.fillStyle = INK; g.lineWidth = 2; [.485, .15, .062].forEach(q => { g.beginPath(); g.arc(C, C, S * q, 0, 7); g.stroke(); });
    g.textBaseline = 'alphabetic'; g.textAlign = 'center'; g.font = '700 74px Archivo'; g.fillText(r.t, C, S * .26, S * .66); g.font = '500 34px Archivo'; g.fillText(r.a, C, S * .325, S * .6);
    g.fillRect(S * .06, C - 1, S * .25, 2); g.fillRect(S * .69, C - 1, S * .25, 2); g.font = '600 27px Archivo'; g.textAlign = 'left'; g.fillText('Side ' + r.s, S * .08, S * .485); g.textAlign = 'right'; g.fillText('33⅓', S * .92, S * .485); g.textAlign = 'center';
    g.font = '700 92px Archivo'; g.fillText(r.bpm, C, S * .775); g.font = '500 30px Archivo'; g.fillText(r.g, C, S * .835, S * .5);
  }));
  const labMat = std('#ffffff', .7, 0), lab = add(rec, disc(0, .72, labMat), 0, .047, 0); labMat.map = labels[2];
  add(platter, lathe([[0, .62], [.03, .62], [.05, .58], [.055, .3]], m.metal, 24));

  /* start, speed, lamps */
  add(deck, slab(.8, .04, .8, m.black, .14, .01), -3.0, TOP - .025, 2.1);
  const go = add(deck, slab(.68, .12, .68, m.yellow, .1, .015), -3.0, TOP, 2.1);
  add(go, print(.66, .66, 320, g => { g.fillStyle = INK; g.beginPath(); g.moveTo(-.12, -.085); g.lineTo(.015, 0); g.lineTo(-.12, .085); g.fill(); g.fillRect(.05, -.085, .024, .17); g.fillRect(.098, -.085, .024, .17); }), 0, .122, 0);
  const goLed = add(deck, new T.Mesh(slabGeo(.745, .02, .745, .12, .005), ledMat(Y)), -3.0, TOP - .004, 2.1);
  const keys = [['33', -2.28], ['45', -1.82]].map(([n, x]) => {
    add(deck, slab(.42, .035, .24, m.black, .04, .008), x, TOP - .02, 2.37); const k = add(deck, slab(.36, .08, .18, m.satin, .025, .012), x, TOP, 2.37);
    add(k, print(.36, .18, 420, g => { g.fillStyle = INK; g.font = '700 .115px Archivo'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 0, .012); }), 0, .082, 0);
    const l = add(deck, new T.Mesh(new T.CylinderGeometry(.022, .022, .02, 16), ledMat(RED)), x, TOP + .01, 2.17); return { k, l };
  });
  add(deck, cyl(.12, .4, m.satin, 40), -3.2, TOP + .2, 1.2); add(deck, cyl(.121, .05, m.red, 40), -3.2, TOP + .3, 1.2); add(deck, lathe([[0, .43], [.09, .428], [.115, .415], [.12, .39]], m.metal, 40), -3.2, TOP, 1.2);
  add(deck, disc(0, .43, m.well, 48), -3.0, TOP + .006, -2.2); add(deck, lathe([[.05, .1], [.31, .1], [.35, .08], [.37, 0]], m.satin, 48), -3.0, TOP + .005, -2.2); add(deck, cyl(.06, .02, m.well, 20), -3.0, TOP + .11, -2.2);
  add(deck, cyl(.075, .13, m.satin, 24), 1.02, TOP + .08, 2.42); // pop-up target light: rises when it is on, and throws a warm beam across the grooves
  const lampG = add(deck, new T.Group(), 1.02, TOP, 2.42); add(lampG, cyl(.058, .3, m.metal, 24), 0, .05, 0); const lampM = new T.MeshBasicMaterial({ color: col('#4a4538') }), eye = add(lampG, new T.Mesh(new T.CylinderGeometry(.036, .036, .05, 18), lampM), -.036, .14, -.05); eye.rotation.set(PI / 2, 0, -.6);
  const spr = (c, w, h) => { const o = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: 0, map: c })); return o; };
  const halo = add(lampG, spr(tex(256, 256, (g, S) => { const q = g.createRadialGradient(S / 2, S / 2, 2, S / 2, S / 2, S / 2); q.addColorStop(0, '#fffbe6'); q.addColorStop(.1, '#ffe9a0'); q.addColorStop(.2, 'rgba(255,176,40,.75)'); q.addColorStop(.5, 'rgba(255,150,20,.25)'); q.addColorStop(1, 'rgba(255,150,20,0)'); g.fillStyle = q; g.fillRect(0, 0, S, S); }), 1.15, 1.15), -.06, .24, -.06); halo.rotation.x = -.75;
  const bulb = new T.PointLight(0xffb24a, 0, 3.4, 2); lampG.add(bulb); bulb.position.set(-.16, .34, -.24);

  /* pitch fader */
  add(deck, slab(.42, .025, 2.02, m.black, .05, .008), 3.05, TOP - .012, 1.15); add(deck, slab(.035, .012, 1.86, m.well, .017, .004), 3.05, TOP + .01, 1.15);
  const fader = new T.Group(); add(deck, fader, 3.05, TOP + .02, 1.15); add(fader, slab(.36, .07, .3, m.satin, .03, .014)); add(fader, slab(.36, .09, .08, m.metal, .02, .014), 0, .05, 0); add(fader, slab(.362, .01, .016, m.black, .006, .002), 0, .134, 0);
  const zero = add(deck, new T.Mesh(new T.CylinderGeometry(.022, .022, .02, 16), ledMat('#39e07a')), 2.76, TOP + .02, 1.15);

  /* tonearm: S-shaped tube, gimbal, counterweight, headshell and cartridge */
  const PIV = [2.42, -1.62], dC = [PX - PIV[0], PZ - PIV[1]], dL = Math.hypot(...dC), aC = Math.atan2(dC[0], dC[1]), ARM = dL + .12;
  add(deck, lathe([[0, .06], [.7, .06], [.73, .045], [.735, 0]], m.satin), PIV[0], TOP, PIV[1]); add(deck, knurl(.58, .12, m.satin, 140, .008), PIV[0], TOP + .06, PIV[1]); add(deck, cyl(.44, .06, m.black, 64), PIV[0], TOP + .21, PIV[1]);
  add(deck, cyl(.13, .4, m.metal, 40), PIV[0], TOP + .42, PIV[1]);
  add(deck, knurl(.12, .12, m.satin, 60, .006), 3.27, TOP, -.7); add(deck, cyl(.022, .3, m.metal, 16), 2.95, TOP + .15, -.6); add(deck, slab(.055, .035, .24, m.black, .02, .01), 2.95, TOP + .29, -.52); // cue lever and anti-skate dial
  add(deck, cyl(.032, .44, m.satin, 20), 2.2, TOP + .22, -.42); add(deck, slab(.17, .06, .06, m.black, .02, .01), 2.2, TOP + .44, -.42);
  const arm = new T.Group(); add(deck, arm, PIV[0], TOP + .62, PIV[1]);
  [-1, 1].forEach(s => add(arm, slab(.035, .32, .2, m.metal, .015, .008), s * .14, -.17, 0)); const pin = add(arm, cyl(.035, .38, m.satin, 20), 0, 0, 0); pin.rotation.z = PI / 2;
  const L = ARM, path = new T.CatmullRomCurve3([[0, -.95], [0, 0], [0, L * .3], [-.02, L * .48], [-.17, L * .64], [-.18, L * .72], [-.05, L * .82], [.02, L * .87]].map(([x, z]) => new T.Vector3(x, 0, z)));
  const tube = mesh(new T.TubeGeometry(path, 120, .038, 16), m.metal); arm.add(tube);
  const cw = add(arm, knurl(.19, .42, m.satin, 110, .005), 0, 0, -1.02); cw.rotation.x = PI / 2; cw.position.z = -1.12; const cw2 = add(arm, cyl(.194, .07, m.black, 48), 0, 0, -.66); cw2.rotation.x = PI / 2; const cw3 = add(arm, cyl(.196, .018, m.yellow, 48), 0, 0, -.71); cw3.rotation.x = PI / 2;
  const shell = new T.Group(); add(arm, shell, .02, 0, L * .87); shell.rotation.y = -.1; const col1 = add(shell, cyl(.062, .14, m.satin, 24), 0, 0, .05); col1.rotation.x = PI / 2;
  add(shell, slab(.235, .035, .5, m.black, .035, .012), 0, -.03, .39); add(shell, slab(.17, .11, .3, m.yellow, .02, .01), 0, -.14, .44); add(shell, slab(.09, .04, .1, m.white, .01, .008), 0, -.16, .61);
  [-.055, .055].forEach(x => add(shell, cyl(.018, .014, m.metal, 14), x, .012, .42)); const lift = add(shell, mesh(new T.TubeGeometry(new T.CatmullRomCurve3([[.1, 0, .5], [.2, .01, .52], [.27, .06, .57]].map(p => new T.Vector3(...p))), 16, .012, 8), m.metal)); void lift;
  const armAt = r => aC + Math.acos(Math.min(1, Math.max(-1, (dL * dL + ARM * ARM - r * r) / (2 * dL * ARM)))), armRest = -.045;

  /* ---------- counter ---------- */
  const DIG = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg'], lcd = document.createElement('canvas'); lcd.width = 900; lcd.height = 220;
  const lg = lcd.getContext('2d'), lcdTex = new T.CanvasTexture(lcd); lcdTex.encoding = T.sRGBEncoding; lcdTex.anisotropy = 8; let lcdOld = '';
  function counter(txt, beat, name) {
    const key = txt + beat + name; if (key === lcdOld) return; lcdOld = key; const g = lg, ON = '#ffce2e', OFF = '#2b2008'; g.fillStyle = '#0c0a06'; g.fillRect(0, 0, 900, 220);
    const hx = (x, y, l, t) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + t / 2, y - t / 2); g.lineTo(x + l - t / 2, y - t / 2); g.lineTo(x + l, y); g.lineTo(x + l - t / 2, y + t / 2); g.lineTo(x + t / 2, y + t / 2); g.fill(); };
    const vx = (x, y, l, t) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x + t / 2, y + t / 2); g.lineTo(x + t / 2, y + l - t / 2); g.lineTo(x, y + l); g.lineTo(x - t / 2, y + l - t / 2); g.lineTo(x - t / 2, y + t / 2); g.fill(); };
    const seg = (on, x, y, w, h, t) => { const q = 3, f = (k, fn) => { const lit = on.includes(k); g.fillStyle = lit ? ON : OFF; g.shadowColor = ON; g.shadowBlur = lit ? 16 : 0; fn(); g.shadowBlur = 0; }; f('a', () => hx(x + q, y, w - 2 * q, t)); f('g', () => hx(x + q, y + h / 2, w - 2 * q, t)); f('d', () => hx(x + q, y + h, w - 2 * q, t)); f('f', () => vx(x, y + q, h / 2 - 2 * q, t)); f('b', () => vx(x + w, y + q, h / 2 - 2 * q, t)); f('e', () => vx(x, y + h / 2 + q, h / 2 - 2 * q, t)); f('c', () => vx(x + w, y + h / 2 + q, h / 2 - 2 * q, t)); };
    g.setTransform(1, 0, -.07, 1, 20, 0); const t = txt.padStart(5); let x = 44; [t[0], t[1], t[2], t[4]].forEach((c, i) => { if (i === 3) { g.fillStyle = t[3] === '.' ? ON : OFF; g.fillRect(x - 12, 172, 18, 18); x += 26; } seg(c === '-' ? 'g' : c === ' ' ? '' : DIG[+c], x, 40, 74, 140, 17); x += 112; }); g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = beat ? '#ff4b2b' : '#30140d'; g.shadowColor = '#ff4b2b'; g.shadowBlur = beat ? 22 : 0; g.beginPath(); g.arc(560, 62, 17, 0, 7); g.fill(); g.shadowBlur = 0; g.fillStyle = ON; g.textBaseline = 'middle'; g.textAlign = 'left'; g.font = '800 44px Archivo'; g.fillText('BPM', 592, 65); g.fillStyle = '#d8a92a'; g.font = '700 38px Archivo'; g.fillText(name, 544, 158, 330); lcdTex.needsUpdate = true;
  }

  /* ---------- mixer ---------- */
  function mixer(w, d, L) {
    const g = new T.Group(), H = .86; add(g, slab(w - .16, H, d, m.face, .05, .02)); [-1, 1].forEach(s => add(g, slab(.075, H + .03, d + .03, m.yellow, .05, .012), s * (w / 2 - .035), -.015, 0));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { screw(g, a * (w / 2 - .22), H + .008, b * (d / 2 - .15)); add(g, cyl(.24, .12, m.rubber), a * (w / 2 - .5), -.05, b * (d / 2 - .5)); });
    add(g, print(w - .4, d, 190, c => {
      c.fillStyle = W; c.strokeStyle = W; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineCap = 'butt';
      Object.entries(L.knobs).forEach(([n, [x, z, r]]) => { const N = n === 'level' ? 30 : 20; for (let i = 0; i <= N; i++) { const a = (-135 + i * 270 / N - 90) * PI / 180, big = i % (N / 10) === 0, q = r + .1, e = q + (big ? .1 : .05); c.lineWidth = big ? .014 : .007; c.beginPath(); c.moveTo(x + q * Math.cos(a), z + q * Math.sin(a)); c.lineTo(x + e * Math.cos(a), z + e * Math.sin(a)); c.stroke(); } c.font = `600 ${n === 'level' ? .16 : .15}px Archivo`; c.fillText(n[0].toUpperCase() + n.slice(1), x, z + r + (n === 'level' ? .24 : .27)); });
      if (L.rule) { c.lineWidth = .012; c.globalAlpha = .5; c.beginPath(); c.moveTo(-w / 2 + .5, L.rule); c.lineTo(w / 2 - .5, L.rule); c.stroke(); }
    }), 0, H + .004, 0);
    const [dx, dz, dw] = L.lcd, dh = dw * 220 / 900; add(g, slab(dw + .1, .07, dh + .1, m.black, .04, .012), dx, H - .02, dz); const sc = add(g, new T.Mesh(new T.PlaneGeometry(dw, dh), new T.MeshBasicMaterial({ map: lcdTex })), dx, H + .053, dz); sc.rotation.x = -PI / 2;
    const needles = L.vu.map(([x, z]) => {
      const vw = L.vw || 1.5, vh = vw * .6; add(g, slab(vw + .09, .1, vh + .09, m.black, .04, .014), x, H - .02, z);
      const f = add(g, new T.Mesh(new T.PlaneGeometry(vw, vh), flat('#ffffff', tex(600, 360, (c, a, b) => {
        const q = c.createRadialGradient(300, 330, 40, 300, 300, 420); q.addColorStop(0, '#fff6d6'); q.addColorStop(.6, '#ffe9a8'); q.addColorStop(1, '#f2c65a'); c.fillStyle = q; c.fillRect(0, 0, a, b); c.lineWidth = 5; c.strokeStyle = INK; c.beginPath(); c.arc(300, 350, 232, (-48 - 90) * PI / 180, (18 - 90) * PI / 180); c.stroke(); c.strokeStyle = '#e2341a'; c.lineWidth = 16; c.beginPath(); c.arc(300, 350, 238, (18 - 90) * PI / 180, (48 - 90) * PI / 180); c.stroke();
        c.textAlign = 'center'; c.textBaseline = 'middle'; [['20', -48], ['10', -31], ['5', -11], ['0', 18], ['+3', 48]].forEach(([s, k], i) => { const e = (k - 90) * PI / 180; c.strokeStyle = c.fillStyle = i > 2 ? '#e2341a' : INK; c.lineWidth = 6; c.beginPath(); c.moveTo(300 + 232 * Math.cos(e), 350 + 232 * Math.sin(e)); c.lineTo(300 + 262 * Math.cos(e), 350 + 262 * Math.sin(e)); c.stroke(); c.font = '700 34px Archivo'; c.fillText(s, 300 + 288 * Math.cos(e), 350 + 288 * Math.sin(e)); });
        for (let k = -48; k < 18; k += 6) { const e = (k - 90) * PI / 180; c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.moveTo(300 + 232 * Math.cos(e), 350 + 232 * Math.sin(e)); c.lineTo(300 + 248 * Math.cos(e), 350 + 248 * Math.sin(e)); c.stroke(); } c.fillStyle = INK; c.font = '900 52px Archivo'; c.fillText('VU', 300, 238);
      }))), x, H + .092, z); f.rotation.x = -PI / 2;
      const n = add(g, new T.Group(), x, H + .108, z + vh * .47); n.line = add(n, new T.Mesh(new T.BoxGeometry(.011, .006, vh * .8), flat(INK)), 0, 0, -vh * .41); add(g, slab(vw + .02, .04, vh * .16, m.black, .01, .006), x, H + .09, z + vh * .44); return n;
    });
    const kn = {}; Object.entries(L.knobs).forEach(([n, [x, z, r]]) => {
      const big = n === 'level', k = add(g, new T.Group(), x, H, z), h = big ? .46 : .44; add(g, disc(0, r + .05, m.well, 48), x, H + .008, z);
      k.add(lathe([[r + .015, 0], [r + .015, .025], [r * .95, .04]], m.black, 64)); add(k, knurl(r * .93, h - .04, big ? m.yellow : m.knob, big ? 120 : 84, big ? .011 : .009), 0, .04, 0); k.add(lathe([[0, h + .03], [r * .7, h + .03], [r * .76, h + .02], [r * .78, h - .02]], big ? m.yellow : m.satin, 64));
      add(k, slab(big ? .03 : .024, .014, r * .6, flat(INK), .01, .003), 0, h + .022, -r * .5); kn[n] = k;
    });
    if (L.jack) { const [x, z] = L.jack; add(g, lathe([[.055, .02], [.06, .04], [.1, .04], [.115, 0]], m.metal, 32), x, H, z); add(g, disc(0, .058, m.well, 24), x, H + .015, z); }
    return { g, kn, needles, L, H };
  }
  const wide = mixer(4.1, 5.6, { vu: [[-.92, -2.03], [.92, -2.03]], vw: 1.62, lcd: [0, -.95, 3.5], knobs: { low: [-1.15, .2, .34], mid: [0, .2, .34], high: [1.15, .2, .34], level: [0, 1.88, .52] }, jack: [1.42, 2.1] });
  const low = mixer(7.2, 3.1, { vu: [[-2.62, .62], [-1.0, .62]], vw: 1.36, lcd: [-1.81, -.72, 3.0], knobs: { low: [.55, -.82, .32], mid: [1.62, -.82, .32], high: [2.69, -.82, .32], level: [2.2, .8, .42] }, jack: [.75, .9] });
  rig.add(wide.g, low.g);

  /* the table: a real cast shadow, plus a soft contact shadow that also works when the rig is tiny */
  const ground = add(rig, new T.Mesh(new T.PlaneGeometry(40, 30), new T.ShadowMaterial({ opacity: .34 })), 0, -.23, 0); ground.rotation.x = -PI / 2; ground.receiveShadow = true;
  const blob = (w, d) => { const o = new T.Mesh(new T.PlaneGeometry(w + 5, d + 5), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, map: tex(512, 512, (g, S) => { const p = 2.5, sx = S / (w + 5), sz = S / (d + 5); g.shadowColor = '#000'; g.shadowBlur = 58; g.shadowOffsetX = S * 2; g.globalAlpha = .55; g.fillStyle = '#000'; g.fillRect(-2 * S + p * sx, p * sz, w * sx, d * sz); }) })); o.rotation.x = -PI / 2; rig.add(o); return o; };
  const blobW = blob(11.7, 5.6), blobT = blob(7.2, 9.1);

  const spots = { lamp: [1.02, TOP + .15, 2.42, .42, .5], go: [-3.0, TOP + .1, 2.1, .86, .92], r33: [-2.28, TOP + .06, 2.37, .46, .5], r45: [-1.82, TOP + .06, 2.37, .46, .5], pitch: [3.05, TOP + .1, 1.15, .9, 2.0] };
  return {
    group: rig, deck, rec, PX, PZ, spots, R: 2.12, TOP, W: { wide: 11.7, tall: 7.2 }, mix: wide,
    // the small deck in a phone's header travels without its mixer
    dock(on) { low.g.visible = blobT.visible = !on; deck.position.z = on ? 0 : -1.72; },
    setTall(t) { this.mix = t ? low : wide; wide.g.visible = blobW.visible = !t; low.g.visible = blobT.visible = t; if (t) { deck.position.set(0, 0, -1.72); low.g.position.set(0, -.06, 2.84); blobT.position.set(.15, -.22, .1); } else { deck.position.set(-2.22, 0, 0); wide.g.position.set(3.78, -.06, 0); blobW.position.set(.15, -.22, .15); } },
    // s: rot, track, pitch, play, fast, wait, beat, bpm, name, vals, vu, lift, needle, armR, size (pixels per unit), sway, dark
    update(s) {
      wheel.rotation.y = lab.rotation.z = 0; wheel.rotation.y = -s.rot; lab.rotation.z = -s.rot; recMat.uniforms.rot.value = -s.rot; recMat.uniforms.fine.value = Math.min(1, Math.max(0, (s.size - 38) / 50)); recMat.uniforms.sway.value = s.sway; labMat.map = labels[s.track];
      rec.position.y = .3 + s.lift * 2.8; const n = s.needle < .5 ? 2 * s.needle * s.needle : 1 - Math.pow(-2 * s.needle + 2, 2) / 2; arm.rotation.y = armRest + (armAt(s.armR) - armRest) * n; arm.rotation.x = -.05 + n * .062 - Math.sin(n * PI) * .05;
      fader.position.z = 1.15 + s.pitch / 8 * .84; zero.material.color.copy(col(Math.abs(s.pitch) < .1 ? '#39e07a' : '#173a24')); go.position.y = TOP - (s.play ? .045 : 0); goLed.material.color.copy(col(s.play ? '#39e07a' : s.wait ? '#ffffff' : '#c9a227'));
      keys.forEach((k, i) => { const on = !!i === s.fast; k.k.position.y = TOP - (on ? .03 : 0); k.l.material.color.copy(col(on ? '#ff3a1a' : '#4a1810')); });
      counter(s.bpm, s.beat, s.name); this.mix.needles.forEach((q, i) => { q.rotation.y = .84 - 1.6 * Math.min(1, s.vu * (i ? .96 : 1)); q.line.scale.x = Math.max(1, 1.2 / (.011 * s.size)); }); // never thinner than 1.2 pixels: a hairline breaks up and blinks as it turns
      for (const k in this.mix.kn) this.mix.kn[k].rotation.y = -(s.vals[k] - .5) * 1.5 * PI;
      const la = s.lamp; recMat.uniforms.lamp.value = la; lampG.position.y = TOP + la * .1; halo.material.opacity = la * .95; halo.visible = bulb.visible = true; bulb.intensity = la * 2.6; lampM.color.copy(col('#4a4538')).lerp(col('#fff4d0'), la);
      ground.material.opacity = s.dark ? .5 : .36;
    }
  };
};
