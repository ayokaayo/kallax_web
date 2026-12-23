// The 3D stage: one fixed canvas. The deck and mixer travel with the reader; the shelf and the bag are pinned to their sections.
window.Stage = function (canvas) {
  const T = THREE, Y = '#ffd53d', K = '#0f0f0f', W = '#f5f5f5', H = 10, FOV = 20, D = H / 2 / Math.tan(FOV / 2 * Math.PI / 180);
  const R = new T.WebGLRenderer({ canvas, alpha: true, antialias: true });
  R.setClearColor(0, 0); R.outputEncoding = T.sRGBEncoding; R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(FOV, 1, 5, 80); cam.position.z = D;
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, seg = (t, a, b) => clamp((t - a) / (b - a));
  const back = t => 1 + 2.2 * Math.pow(t - 1, 3) + 1.2 * Math.pow(t - 1, 2);

  /* materials: matte plastic, brushed metal and print, under one lamp and a small photo studio */
  const col = c => new T.Color(c).convertSRGBToLinear();
  const tex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.anisotropy = 8; t.encoding = T.sRGBEncoding; return t; };
  const std = (c, rough = .6, metal = 0) => new T.MeshStandardMaterial({ color: col(c), roughness: rough, metalness: metal, envMapIntensity: metal > .5 ? 1.05 : .5 });
  const flat = (c, map, see) => new T.MeshBasicMaterial({ color: col(c), map: map || null, transparent: !!see, polygonOffset: !!see, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  const mat = (c, map) => { const q = std(c, .7); if (map) q.map = map; return q; }, ink = new T.MeshBasicMaterial({ color: col(K), side: T.BackSide });
  const add = (g, m, x = 0, y = 0, z = 0) => { m.position.set(x, y, z); g.add(m); return m; };
  const box = (w, h, d, m, o = .025) => { const g = new T.Mesh(new T.BoxGeometry(w, h, d), m); g.castShadow = g.receiveShadow = true; if (o) g.add(new T.Mesh(new T.BoxGeometry(w + 2 * o, h + 2 * o, d + 2 * o), ink)); return g; };
  { const st = new T.Scene(), wall = (c, w, h, p) => { const q = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c, c, c), side: T.DoubleSide })); q.position.set(...p); q.lookAt(0, 0, 0); st.add(q); }; st.add(new T.Mesh(new T.BoxGeometry(40, 40, 40), new T.MeshBasicMaterial({ color: new T.Color(.42, .42, .43), side: T.BackSide }))); wall(5, 14, 7, [-9, 13, 4]); wall(2.4, 5, 16, [15, 6, 3]); wall(1.6, 18, 3, [0, 5, 16]); wall(.04, 40, 12, [0, -12, 6]); const pm = new T.PMREMGenerator(R); scene.environment = pm.fromScene(st, .03).texture; pm.dispose(); }
  const sun = new T.DirectionalLight(0xfffaf0, .74); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.radius = 3.2; sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; scene.add(sun, sun.target); scene.add(new T.AmbientLight(0xffffff, .06));

  /* ---------- turntable and mixer (rig.js) ---------- */
  const gear = Rig(T, { col, tex, flat, std, add, K, Y, W, R: '#ff4b2b' }), rig = gear.group; scene.add(rig);

  /* ---------- shelf ---------- */
  const shelf = new T.Group(); scene.add(shelf);
  const COLS = 5, ROWS = 3, CW = 3.62, CH = 3.62, board = mat(W), TH = .13, RIM = .3;
  const SW = COLS * CW + TH, SH = ROWS * CH + TH;
  const wall0 = add(shelf, new T.Mesh(new T.PlaneGeometry(SW, SH), mat('#2a2a2a')), 0, 0, -3.3); wall0.receiveShadow = true;
  for (let i = 0; i <= COLS; i++) { const e = i % COLS ? 0 : 1; add(shelf, box(e ? RIM : TH, SH + (e ? RIM * 2 - TH * 2 : 0), e ? 3.5 : 3.4, board, 0), -SW / 2 + TH / 2 + i * CW + (e ? (i ? 1 : -1) * (RIM - TH) / 2 : 0), 0, -1.6); };
  for (let j = 0; j <= ROWS; j++) { const e = j % ROWS ? 0 : 1; add(shelf, box(SW, e ? RIM : TH, e ? 3.49 : 3.39, board, 0), 0, -SH / 2 + TH / 2 + j * CH + (e ? (j ? 1 : -1) * (RIM - TH) / 2 : 0), -1.6); };
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const pal = ['#f1efe9', '#e6e3da', '#f7f6f2', '#d9d4c7', '#1d1d1d', '#2b2b2b', '#3a3a3a', '#eceae4', '#c9c4b6', '#141414', '#f1efe9', '#ffd53d', '#ffd53d', '#d8452a', '#28408f', '#8d8a82', '#b9b3a4', '#5b5a56'], recs = [], hot = [];
  const hotCells = [[2, 1], [3, 2], [1, 1], [4, 1], [3, 0], [2, 2], [3, 1], [1, 2], [2, 0], [1, 0]];
  for (let c = 0; c < COLS; c++) for (let j = 0; j < ROWS; j++) {
    const x0 = -SW / 2 + TH + c * CW, w = CW - TH, y0 = -SH / 2 + TH + j * CH, fill = 1;
    let x = .05, n = 0; const cell = [];
    while (x < w * fill - .12) { const t = .04 + rnd() * rnd() * .075, h = 3.08 + rnd() * .05; cell.push({ x: x0 + x + t / 2, y: y0 + h / 2 + .02, t, h, z: -1.62 + rnd() * .06, c: col(pal[rnd() * pal.length | 0]), n: n++ }); x += t + .006 + (rnd() > .97 ? .03 : 0); }
    recs.push(...cell);
    hotCells.forEach(([hc, hr], i) => { if (hc === c && hr === j) { const s = cell[Math.floor(cell.length * (.3 + .4 * rnd()))]; s.hot = i; s.c = col(SET[i].c === K ? Y : SET[i].c); hot[i] = s; } });
  }
  const spines = new T.InstancedMesh(new T.BoxGeometry(1, 1, 3), mat('#ffffff', tex(8, 512, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#8c8c8c'; let y = 34; [70, 26, 58, 14, 92, 30].forEach((n, i) => { c.fillRect(3, y, 2, n); y += n + (i === 2 ? 60 : 9); }); })), recs.length), off = col('#343434'), tmpC = new T.Color(), M = new T.Matrix4(), Q = new T.Quaternion(), P = new T.Vector3(), S3 = new T.Vector3();
  // every spine gets its own place for the title
  spines.material.map.wrapT = T.RepeatWrapping; spines.material.onBeforeCompile = q => { q.vertexShader = q.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\nvUv.y += fract(sin(instanceMatrix[3].x * 91.7 + instanceMatrix[3].y * 13.1) * 437.5);'); };
  recs.forEach((r, i) => spines.setColorAt(i, off)); shelf.add(spines); spines.castShadow = spines.receiveShadow = true; spines.frustumCulled = false;
  const beam = add(shelf, new T.Mesh(new T.BoxGeometry(.03, SH + .8, .03), flat(Y)), 0, 0, .5);

  /* ---------- the ten sleeves ---------- */
  const sleeves = SET.map((r, i) => {
    const g = new T.Group(), art = tex(1024, 1024, (c, S) => drawSleeve(c, S, r)), front = new T.MeshStandardMaterial({ color: col('#8a8a8a'), map: art, emissiveMap: art, emissive: col('#d6d6d6'), roughness: .85, envMapIntensity: .3 }), side = mat(r.c === K ? '#2a2a2a' : r.c);
    const b = new T.Mesh(new T.BoxGeometry(3.05, 3.05, .05), [side, side, side, side, front, side]); b.castShadow = b.receiveShadow = true; g.add(b);
    const tag = new T.Mesh(new T.BoxGeometry(.8, .36, .02), [0, 1, 2, 3, 4, 5].map(n => n === 4 ? flat('#ffffff', tex(256, 120, (c, w, h) => { c.fillStyle = K; c.fillRect(0, 0, w, h); c.fillStyle = Y; c.font = '700 84px Archivo'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(r.bpm, w / 2, h / 2 + 6); })) : mat(K))); tag.position.set(-1.125, 1.74, .015); g.add(tag);
    g.userData = { tag, order: i }; scene.add(g); return g;
  });
  /* on an upright phone nothing 3D may cross the header or leave its section: planes through the camera cut it off there */
  R.localClippingEnabled = true; const far = () => new T.Plane(new T.Vector3(0, 0, 1), 1000), cutRig = far(), cutTop = far(), cutLow = far(), eye = new T.Vector3(0, 0, D), cutN = new T.Vector3();
  const cut = (pl, px, up) => { if (px === null) { pl.normal.set(0, 0, 1); pl.constant = 1000; } else { cutN.set(0, -D, px * u - H / 2).normalize(); if (up) cutN.negate(); pl.setFromNormalAndCoplanarPoint(cutN, eye); } };
  const clipAll = (g, planes) => g.traverse(q => q.material && [].concat(q.material).forEach(n => {
    n.clippingPlanes = planes;
    if (n.isShadowMaterial) n.onBeforeCompile = s => { // three r128 leaves this one material out of clipping
      s.vertexShader = '#include <clipping_planes_pars_vertex>\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n#include <clipping_planes_vertex>');
      s.fragmentShader = s.fragmentShader.replace('void main() {', '#include <clipping_planes_pars_fragment>\nvoid main() {\n#include <clipping_planes_fragment>');
    };
  }));
  clipAll(rig, [cutRig]); clipAll(shelf, [cutTop, cutLow]); sleeves.forEach(g => clipAll(g, [cutTop]));
  const shuffled = [5, 9, 1, 7, 3, 0, 8, 6, 2, 4];

  /* ---------- layout ---------- */
  let vw = 1, vh = 1, WW = 16, u = 1, tall = false, low = false; // low: a phone held sideways
  function size() {
    if (canvas.clientWidth === vw && canvas.clientHeight === vh && tall === stacked()) return; // Safari's bars coming and going
    vw = canvas.clientWidth; vh = canvas.clientHeight; tall = stacked(); low = !tall && vh < 481;
    gear.setTall(tall); WW = H * vw / vh; u = H / vh;
    R.setPixelRatio(Math.min(devicePixelRatio || 1, tall ? 1.75 : 2)); R.setSize(vw, vh, false); cam.aspect = vw / vh; cam.updateProjectionMatrix();
  }
  const put = (g, x, y, px, s) => { g.position.set((x - .5) * WW, (.5 - y) * H - px * u, 0); g.scale.setScalar(s); };
  const api = { rot: 0, track: 2, vals: { low: .5, mid: .5, high: .5, level: .75 }, vu: 0, bpm: '0.0', beat: 0, wait: true, fast: false, pitch: 0, sorted: 0, armR: 1.5, play: false, mouse: [0, 0], size, frame, grab: null, count: recs.length, synced: 0, lamp: 0, scan: 0, phone: { x: 0, y: 0, r: 0, b: 0 }, fit: { hero: [0, 1], end: [0, 1], dock: [0, 0, 1], head: 0, svh: 1, vh: 1 } };
  const v3 = new T.Vector3(), e1 = new T.Euler(), qa = new T.Quaternion(), qb = new T.Quaternion(), pa = new T.Vector3(), pb = new T.Vector3();

  // a pose is [x, y, scale, tilt, turn] in world units on the page plane
  const mixPose = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
  const spot = (x, y, z, o = gear.deck) => { v3.set(x, y, z); o.localToWorld(v3); v3.project(cam); return { x: (v3.x + 1) / 2 * vw, y: (1 - v3.y) / 2 * vh }; };

  // st: {hero:{px}, shelf:{t,px}, bag:{t,px}, spin:{t,px}, end:{px}} with px = how far the section still is from its pinned place
  function frame(st, dt) {
    const m = api.mouse;
    /* the rig: large in the first screen, small in the corner while you read, large again to play */
    const W0 = 11.8, ds = clamp(WW / 66, .17, .26), yaw = tall ? -.05 : .16;
    // on a phone the deck belongs to the first and the last screen; in between a small one turns in the header
    const F = api.fit, inEnd = tall && st.end.px < F.vh * .9, inHero = tall && !inEnd && st.hero.px > F.head - F.svh, docked = tall && !inEnd && !inHero;
    const page = ([y0, y1], off, w, cap) => { const s = Math.min(WW / w, cap, (y1 - y0) * u / 8.1); return [0, H / 2 - ((y0 + y1) / 2 + off) * u + .2 * s, s]; };
    const pop = docked ? Math.max(.001, ease(Math.min(seg(F.head - F.svh - st.hero.px, 0, 70), seg(st.end.px / F.vh, .9, 1)))) : 1;
    const dock = tall ? [F.dock[0] * u - WW / 2, H / 2 - F.dock[1] * u, F.dock[2] * u / 7.2 * pop, .98, 0] : [WW / 2 - W0 * ds / 2 - .34, -H / 2 + .95 + (vh - innerHeight) * u, ds, .92, .1];
    if (!tall) dock[0] = lerp(dock[0], WW * .11 - W0 * ds / 2, api.aside || 0);
    const hero = low ? [WW * .26, -1.05, Math.min(WW * .46 / 11.8, H * .5 / 5.5), .8, yaw] : tall ? [...page(F.hero, st.hero.px, 7.9, .64), .86, yaw] : [WW * .046, vh < 780 ? -2 : -1.75, Math.min(WW * .8 / 11.8, H * (vh < 780 ? .52 : .585) / 5.5), .8, yaw];
    const end = low ? [WW * .13, -.95, H * .5 / 5.5, .98, .03] : tall ? [...page(F.end, st.end.px, 7.8, .66), .95, -.03] : [0, -.52, Math.min(WW * .8 / 11.8, H * .53 / 5.5), .98, .03];
    const a = tall ? +docked : ease(seg(-st.hero.px / vh, .04, .8)), e = tall ? +inEnd : ease(seg(1 - st.end.px / vh, .3, 1));
    const p = mixPose(mixPose(hero, dock, a), end, e); if (!tall && st.end.px < 0) p[1] -= st.end.px * u;
    const big = Math.max(1 - a, e), Zf = 7, kf = (D - Zf) / D; // drawn nearer the camera so nothing passes in front of it
    api.big = big; rig.position.set(p[0] * kf, p[1] * kf, Zf); rig.scale.setScalar(p[2] * kf); rig.rotation.set(p[3] + m[1] * .05 * big, p[4] + m[0] * .045 * big, 0);
    if (tall) { gear.dock(docked); cut(cutRig, docked ? null : F.head); cut(cutTop, F.head); cut(cutLow, st.bag.px, true); } else { cut(cutRig, null); cut(cutTop, null); cut(cutLow, null); }
    rig.visible = !docked || pop > .01;
    const needle = api.lift ? 0 : 1; api.needle = api.needle === undefined ? needle : api.needle + (needle - api.needle) * Math.min(1, dt * 6);
    gear.update({ lamp: api.lamp, rot: api.rot, track: api.track, pitch: api.pitch, play: api.play, fast: api.fast, wait: api.wait, beat: api.beat, bpm: api.bpm, name: api.name || '', vals: api.vals, vu: api.vu, lift: api.lift || 0, needle: clamp(api.needle), armR: api.armR, size: p[2] / u, sway: m[0] * .12, dark: st.dark });
    rig.updateMatrixWorld(true); const px = p[2] / u, c0 = spot(gear.PX, gear.TOP + .33, gear.PZ); api.grab = { x: c0.x, y: c0.y, r: gear.R * px }; api.hot = {}; api.corner = spot(gear.spots.go[0] - .27, gear.TOP + .12, gear.spots.go[2] - .27); // the start button's upper left corner
    for (const k in gear.spots) { const [x, y, z, w, d] = gear.spots[k]; api.hot[k] = { ...spot(x, y, z), w: w * px, h: d * px * .85 }; }
    for (const k in gear.mix.kn) { const [x, z, r] = gear.mix.L.knobs[k]; api.hot[k] = { ...spot(x, gear.mix.H + .3, z, gear.mix.g), w: r * 2.4 * px, h: r * 2.4 * px }; }
    /* the lamp hangs up and to the left; its shadow map follows whatever is large on screen */
    const near = big > .25, half = near ? 7.4 * p[2] * kf * (tall ? .95 : 1) : Math.max(WW * .56, 6.4), o = sun.shadow.camera, at = near ? rig.position : v3.set(0, 0, 0);
    sun.target.position.copy(at); sun.position.copy(at).add(pa.set(-.62, .78, .52).multiplyScalar(24)); if (o.right !== half) { o.left = o.bottom = -half; o.right = o.top = half; o.near = 4; o.far = 46; o.updateProjectionMatrix(); }
    if (api.near !== near) { api.near = near; rig.traverse(q => { if (q.isMesh && (q.userData.cast ?? (q.userData.cast = q.castShadow))) q.castShadow = near; }); }

    /* shelf */
    const s = st.shelf; shelf.visible = s.px < vh * .96 && s.px > -vh * 1.2;
    const sc = tall ? .5 : clamp(WW / 25.5, .45, .8), scan = api.scan, sx = -SW / 2 - 1 + (SW + 2) * scan;
    put(shelf, tall ? .5 : .705, tall ? .8 : .49, s.px < 0 && !tall ? s.px * 1.45 : s.px, sc); shelf.rotation.set(m[1] * .03, (tall ? -.2 : -.44) + m[0] * .06, 0); shelf.updateMatrixWorld();
    const b = st.bag, go = clamp(1 - b.px / vh), peek = api.peek = clamp((api.peek || 0) + (scan === 1 && s.px < vh * .3 ? dt / 1.1 : 0), 0, 1), lift = go > .02 || peek > 0; if (shelf.visible) {
      let n = 0;
      recs.forEach((r, i) => {
        const on = r.x < sx, near = Math.max(0, 1 - Math.abs(r.x - sx + .5) / 1.1), gone = r.hot !== undefined && lift; if (on) n++;
        P.set(r.x, r.y, r.z + near * near * .9); S3.set(gone ? 0 : r.t, r.h, 1); M.compose(P, Q, S3); spines.setMatrixAt(i, M); spines.setColorAt(i, tmpC.copy(off).lerp(r.c, on ? 1 : 0));
      });
      api.synced = n; spines.instanceMatrix.needsUpdate = true; spines.instanceColor.needsUpdate = true;
      beam.position.x = sx; beam.visible = scan > 0 && scan < 1;
    }

    /* sleeves: shelf -> bag */
    const out = seg(go, .02, .42), show = lift && (shelf.visible || go > .02) && b.px > -vh * 1.15, ph = api.phone;
    // on a computer the bag is two rows beside the phone, on a phone one stack that shows every title
    const L0 = WW * .036, cw = tall ? 0 : Math.min((WW * .592 - L0) / 5, H * .168), sz = tall ? Math.min(vw - ph.r - 18, (ph.b - ph.y - 128) * .4) * u : cw * .9, top0 = tall ? H / 2 - ph.y * u : H / 2 - Math.max(4, H * .405), stp = tall ? Math.max(.12, ((ph.b - ph.y - 128) * u - sz) / 9) : 0;
    sleeves.forEach((g, i) => {
      g.visible = show; if (!show) return;
      const h = hot[i], o = Math.max(ease(seg(peek, i * .05, .5 + i * .05)) * .42, tall ? 0 : ease(seg(out, i * .04, .62 + i * .04)));
      // on a phone the words sit between shelf and bag, so the records leave to the right and come back in below them
      const away = tall ? ease(seg(go, .02 + i * .008, .2 + i * .008)) : 0, land = tall ? ease(seg(go, .8 + i * .008, .92 + i * .008)) : 1, fly = tall ? +(go > .6) : ease(seg(go, .16 + i * .02, .74 + i * .02));
      pa.set(h.x, h.y, h.z + o * 4.4); shelf.localToWorld(pa); qa.setFromEuler(e1.set(0, lerp(Math.PI / 2, Math.PI / 2 - .9, o) + shelf.rotation.y, 0));
      g.userData.order += (lerp(shuffled.indexOf(i), i, api.sorted) - g.userData.order) * Math.min(1, dt * 6);
      const od = g.userData.order, row = clamp(od - 4, 0, 1), k = od <= 4 ? od : od >= 5 ? od - 5 : lerp(4, 0, row), hop = Math.abs(lerp(shuffled.indexOf(i), i, api.sorted) - g.userData.order), on = api.track === i ? 1 : 0, hv = api.hover === i ? 1 : 0;
      g.userData.hv = (g.userData.hv || 0) + (hv - (g.userData.hv || 0)) * Math.min(1, dt * 12); const q = g.userData.hv;
      if (tall) pb.set(-WW / 2 + (ph.r + (vw - ph.r) / 2) * u - on * .1, top0 - sz / 2 - od * stp - b.px * u, od * .1 + q * .4); else pb.set(-WW / 2 + L0 + cw * (k + .47), top0 - cw * .5 - row * cw * 1.26 - b.px * u + q * .08 + on * .05, Math.min(1.4, hop * .5) + q * .7);
      qb.setFromEuler(e1.set(tall ? -.2 : m[1] * .05, tall ? 0 : .2 + m[0] * .1 - q * .14, 0));
      pa.x += away * WW * 1.2; pa.y += away * 2.4; pb.x += (1 - land) * WW * .8;
      g.position.lerpVectors(pa, pb, fly); g.position.z += Math.sin(fly * Math.PI) * 2.2; g.quaternion.copy(qa).slerp(qb, fly);
      g.scale.setScalar(lerp(sc, sz / 3.05, fly)); g.userData.tag.visible = !tall && fly > .85;
    });
    R.render(scene, cam);
  }
  api.sleeveAt = i => { v3.set(0, -.9, .1); sleeves[i].localToWorld(v3); v3.project(cam); return { x: (v3.x + 1) / 2 * vw, y: (1 - v3.y) / 2 * vh }; };
  api.pick = (x, y) => { const rc = new T.Raycaster(); rc.setFromCamera({ x: x / vw * 2 - 1, y: 1 - y / vh * 2 }, cam); const h = rc.intersectObjects(sleeves.filter(g => g.visible).map(g => g.children[0]))[0]; return h ? sleeves.findIndex(g => g.children[0] === h.object) : -1; };
  size(); return api;
};
