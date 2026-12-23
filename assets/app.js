document.fonts.load('900 40px Archivo').catch(() => {}).then(() => {
  const $ = s => document.querySelector(s), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const A = '<svg viewBox="0 0 24 28" aria-hidden="true"><path fill="currentColor" d="M19.700 14.900c0-3 2.400-4.400 2.500-4.500-1.400-2-3.500-2.300-4.300-2.300-1.800-.2-3.500 1.100-4.400 1.100-.9 0-2.300-1.100-3.800-1C7.700 8.200 5.900 9.300 4.900 11c-2.100 3.600-.5 9 1.500 11.900 1 1.400 2.200 3 3.700 3 1.500-.1 2.100-1 3.900-1s2.300 1 3.900.9c1.600 0 2.600-1.400 3.600-2.900 1.100-1.600 1.600-3.200 1.600-3.300 0 0-3.300-1.300-3.400-4.700zM16.800 6.100c.8-1 1.400-2.400 1.200-3.800-1.200.1-2.600.8-3.500 1.800-.8.9-1.400 2.300-1.300 3.600 1.400.1 2.700-.7 3.600-1.600z"/></svg>';
  const P = '<svg viewBox="0 0 22 24" aria-hidden="true"><path fill="currentColor" d="M2 1.500v21L20.500 12z"/></svg>';
  const ios = `<a href="https://apps.apple.com/app/kallax/id6758233437">${A}App Store</a>`, gp = `<a href="https://play.google.com/store/apps/details?id=com.kallax.app&amp;referrer=utm_source%3Dkallax.app%26utm_medium%3Dwebsite">${P}Google Play</a>`;
  const ua = navigator.userAgent, only = /iPhone|iPod/.test(ua) ? ios.replace('App Store', 'Get Kallax free') : /Android/.test(ua) ? gp.replace('Google Play', 'Get Kallax free') : ios + gp;
  if (only !== ios + gp) document.querySelectorAll('.stores').forEach(e => e.innerHTML = only); // the page already holds both buttons

  let stage; try { stage = Stage($('#stage')); } catch (e) { document.body.classList.add('flat'); $('#synced').textContent = 768; }
  let vel = 0, play = false, next = 2, drag = null, cur = 2, active = '', lift = 0, pitch = 0, fast = false, covered = false, started = false, solved = -1, lamp = false, scan = calm.matches ? 1 : 0;
  const vals = { low: .5, mid: .5, high: .5, level: .75 }, name = i => SET[i].t + ', ' + SET[i].g.toLowerCase();
  const secs = ['hero', 'shelf', 'bag', 'hot', 'spin'].map(id => [id, document.getElementById(id)]);
  Deck.load(cur);

  /* phone */
  const art = SET.map(r => { const c = document.createElement('canvas'); c.width = c.height = 240; drawSleeve(c.getContext('2d'), 240, r); return c; });
  const pic = i => { const c = document.createElement('canvas'); c.width = c.height = 240; c.getContext('2d').drawImage(art[i], 0, 0); return c; };
  // each section shows its own part of the app; the three steps under the text move on by themselves until you take over
  const STEPS = { hot: ['shelf', 'record', 'hot'], bag: ['add', 'set', 'bpm'], spin: ['spin', 'live', 'queue'] }, tour = { sec: '', at: 0, t: 0, held: {} }, bars = {};
  document.querySelectorAll('.act:not(#shelf)').forEach(e => { bars[e.id] = [...e.querySelectorAll('.steps button')]; bars[e.id].forEach((b, i) => b.onclick = () => { tour.held[e.id] = 1; step1(e.id, i); }); });
  const setSort = (on, own) => { app.sort(on); if (stage) stage.sorted = +on; if (play && own) Deck.blip(on ? 880 : 440); };
  const app = Phone({
    el: $('#screen'), pop: $('#popout'), art, next: () => { used.next = 1; tour.held.spin = 1; put((cur + 1) % SET.length); if (!play) setPlay(true); }, onSort: on => { setSort(on, 1); mark('bag', on ? 2 : 1); },
    onUse: () => { tour.held[tour.sec] = 1; }, onTab: t => { if (t === 'shelf' || t === tour.sec) app.show(t); else document.getElementById(t).scrollIntoView(); }
  });
  const mark = (id, i) => { tour.at = i; tour.t = 0; bars[id].forEach((b, k) => { b.classList.toggle('on', k === i); b.classList.toggle('did', k < i); b.setAttribute('aria-pressed', k === i); }); };
  let later = 0; const PACE = 2.4;
  function step1(id, i) {
    const v = STEPS[id][i], back = i < tour.at && tour.sec === id; mark(id, i); clearTimeout(later); if (id === 'bag') { if (stage && (v === 'bpm') !== !!stage.sorted) setSort(v === 'bpm'); else app.sort(v === 'bpm'); }
    if (v === 'record') { app.open(cur); app.cool(); later = setTimeout(() => app.flame(), 850); } if (v === 'hot') app.flame();
    if (v === 'bpm') { if (app.name !== 'set') app.show('set', 'push'); } else app.show(v, v === 'record' ? 'rise' : back ? 'pop' : 'push');
  }
  app.show('shelf'); if (scan === 1) app.sync(1);
  if (!stage) { const d = document.createElement('div'); d.className = 'flatbag'; d.append(...SET.map((_, i) => pic(i))); $('#bag .pin').append(d); }
  /* one player for the whole page: putting a record on never stops the music until the new one is ready */
  let busy = false;
  function put(i) {
    if (busy || i === cur) return; busy = true; lift = 1; next = i; Deck.load(i); Deck.preload((i + 1) % SET.length);
    setTimeout(() => { cur = i; if (stage) stage.track = i; app.track(i); }, calm.matches ? 0 : 330); setTimeout(() => { lift = 0; busy = false; }, calm.matches ? 1 : 420);
  }
  function setPlay(p) {
    if (p) { Deck.start(); Deck.load(next); Object.entries(vals).forEach(([k, v]) => tone(k, v)); if (!started) { started = true; Deck.preload((next + 1) % SET.length); } }
    if (p && !used.lamp) lamp = true; play = p; $('#sound').setAttribute('aria-pressed', p); $('#sound span').textContent = p ? 'Stop' : 'Play'; $('[data-k=go]').setAttribute('aria-pressed', p);
  }
  $('#sound').onclick = () => setPlay(!play);
  function tone(k, v) { vals[k] = v; Deck.knob(k === 'level' ? k : { low: 0, mid: 1, high: 2 }[k], v); }

  const speed = () => (1 + pitch / 100) * (fast ? 1.35 : 1);

  /* everything on the deck and the mixer can be played */
  const used = {}, grab = $('#grab'), hots = [...document.querySelectorAll('.hot[data-k]')];
  $('[data-k=go]').onclick = () => setPlay(!play);
  $('[data-k=lamp]').onclick = e => { used.lamp = 1; lamp = !lamp; e.currentTarget.setAttribute('aria-pressed', lamp); };
  $('[data-k=r33]').onclick = () => { fast = false; }; $('[data-k=r45]').onclick = () => { fast = true; };
  hots.filter(e => e.getAttribute('role') === 'slider').forEach(el => {
    const k = el.dataset.k, isP = k === 'pitch', get = () => isP ? pitch : vals[k], home = isP ? 0 : k === 'level' ? .75 : .5;
    const set = v => { if (isP) { pitch = clamp(v, -8, 8); if (Math.abs(pitch) < .12) pitch = 0; } else tone(k, clamp(v)); el.setAttribute('aria-valuenow', isP ? pitch.toFixed(1) : Math.round(vals[k] * 100)); };
    let from = null;
    el.onpointerdown = e => { el.setPointerCapture(e.pointerId); from = { x: e.clientX, y: e.clientY, v: get() }; };
    el.onpointermove = e => { if (!from) return; const dx = e.clientX - from.x, dy = e.clientY - from.y; set(isP ? from.v - dy / (el.offsetHeight * .72) * 16 * -1 : from.v + (dx - dy) / 170); };
    el.onpointerup = el.onpointercancel = () => { from = null; }; el.ondblclick = () => set(home);
    el.onkeydown = e => { const d = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); set(get() + d * (isP ? .2 : .05)); } };
  });

  /* scratching */
  const ang = e => { const g = stage.grab; return Math.atan2((e.clientY - g.y) / .74, e.clientX - g.x); };
  grab.onpointerdown = e => { grab.setPointerCapture(e.pointerId); drag = { a: ang(e), t: performance.now(), v: 0 }; grab.classList.add('on'); if (!play) setPlay(true); used.scratch = 1; };
  grab.onpointermove = e => { if (!drag) return; let d = ang(e) - drag.a; d = Math.atan2(Math.sin(d), Math.cos(d)); const n = performance.now(), dt = Math.max(4, n - drag.t) / 1000; drag.a += d; drag.t = n; drag.v = clamp(d / dt / 3.49, -7, 7); stage.rot += d; };
  grab.onpointerup = grab.onpointercancel = () => { drag = null; grab.classList.remove('on'); };
  let mx = [0, 0]; const over = e => stage && active === 'bag' && !e.target.closest('button,a,.hot,.phone') ? stage.pick(e.clientX, e.clientY) : -1;
  addEventListener('pointermove', e => { if (!stage || e.pointerType !== 'mouse') return; if (!calm.matches) mx = [e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1]; const h = over(e); if (h !== stage.hover) { stage.hover = h; document.body.style.cursor = h >= 0 ? 'pointer' : ''; if (h >= 0) Deck.preload(h); } });
  addEventListener('click', e => { const h = over(e); if (h >= 0) { used.pick = 1; put(h); if (!play) setPlay(true); } });

  /* the BPM wheel pulses with the record that is already playing; tap along to read its BPM */
  const pad = $('#pad'), read = $('#read'), say = $('#say'), ticks = $('#ticks'); ticks.innerHTML = '<li></li>'.repeat(8);
  let taps = [], done = false, padState = '';
  const show = (r, t, n) => { read.textContent = r; say.textContent = t; [...ticks.children].forEach((l, i) => l.classList.toggle('on', i < n)); };
  const reset = () => { taps = []; done = false; pad.classList.remove('won'); show('--', play ? 'Tap the beat' : 'Press play', 0); };
  const hit = () => {
    if (!play) return setPlay(true);
    const n = performance.now(); if (done || (taps.length && n - taps[taps.length - 1] > 2000)) { taps = []; done = false; pad.classList.remove('won'); }
    if (taps.length && n - taps[taps.length - 1] < 200) return; taps.push(n); used.tap = 1;
    const c = taps.length, est = c > 1 ? 60000 * (c - 1) / (n - taps[0]) : 0, ph = Deck.beat(), ms = (ph > .5 ? ph - 1 : ph) * 60000 / (SET[cur].bpm * speed());
    if (c < 9) return show(c > 1 ? Math.round(est) : '--', Math.abs(ms) < 60 ? 'On the beat' : ms < 0 ? 'A bit early' : 'A bit late', c - 1);
    done = true; solved = cur; const b = Math.round(est), real = Math.round(SET[cur].bpm * speed()), off = Math.abs(b - real);
    show(b, off === 0 ? 'Dead on' : `${off === 1 ? 'One' : off} off. It’s ${real}`, 8); pad.classList.add('won');
  };
  pad.onpointerdown = hit; pad.onkeydown = e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); hit(); } };

  /* one loop drives everything */
  let last = performance.now(), m = [0, 0], vu = 0, vuV = 0, lastY = scrollY;
  const hand = $('#hand'), handTag = $('#hand b'), top = $('#top');
  // space plays and stops the record while the big deck is on screen; elsewhere it scrolls the page as usual
  const keys = matchMedia('(hover:hover) and (pointer:fine)');
  addEventListener('keydown', e => {
    if (e.code !== 'Space' || e.defaultPrevented || e.shiftKey || e.ctrlKey || e.altKey || e.metaKey || !stage || !(stage.big > .9) || e.target.closest('button,input,textarea,select,summary,[role=slider]')) return;
    e.preventDefault(); if (!e.repeat) setPlay(!play);
  });
  // the pointer shows one thing to press on each screen, and leaves once you have done it
  function point(st, vh) {
    const mid = (el, fx, fy) => { const r = el.getBoundingClientRect(); return r.width ? { x: r.left + r.width * fx, y: r.top + r.height * fy } : null; };
    const deckAt = () => { const g = stage.grab; return !play ? [stage.corner.x, stage.corner.y, keys.matches ? 'Press space to play' : '', 1] : !used.scratch && [g.x - g.r * .45, g.y + g.r * .3, 'Scratch it']; };
    if (stage && !stage.hot) return; let t = null, e; const endOn = st.end.px < vh * .12 && st.end.px > -vh * .3;
    if (stage && active === 'hero' && st.hero.px > -vh * .06) t = deckAt(); else if (stage && endOn) t = deckAt();
    else if (stage && active === 'bag' && !used.pick && Math.abs(st.bag.px) < vh * .12) { e = stage.sleeveAt(stacked() ? 7 : 5); t = [e.x, e.y, stacked() ? '' : 'Play this one']; }
    else if (active === 'spin' && !used.next && Math.abs(st.spin.px) < vh * .12) { const f = $('.v-spin .first .start'); e = $('#popout > *'); if (e) { e = mid(e, f ? .88 : .86, .62); t = [e.x, e.y, f || stacked() ? '' : 'Next record']; } }
    else if (!used.tap) { const r = pad.getBoundingClientRect(); if (r.top > 0 && r.bottom < vh + r.height * .35) { e = mid(pad, .5, .7); t = [e.x, e.y, '']; } }
    hand.classList.toggle('on', !!t); if (t) { hand.classList.toggle('corner', !!t[3]); hand.classList.toggle('tight', t[0] < 215); hand.classList.toggle('bare', t[0] < 155); hand.style.left = t[0] + 'px'; hand.style.top = t[1] + 'px'; if (handTag.textContent !== t[2]) handTag.textContent = t[2]; }
  }
  const tapSec = $('#tap'), endSec = $('#end'), ring = $('#ring'), ph0 = $('.phone'), tk = $('#track > div'), cv = $('#stage');
  const foot = $('footer'), cue = $('#cue');
  /* phones: measure the room between the words, so the deck and the app preview always fit in it */
  const HEAD = 60, bar = document.createElement('i'); bar.id = 'bar'; $('#stage').before(bar);
  function measure() {
    if (!stacked()) return document.documentElement.style.removeProperty('--top');
    const box = q => $(q).getBoundingClientRect(), hero = box('#hero'), end = box('#end'), snd = $('#sound').getBoundingClientRect();
    if (stage) stage.fit = { hero: [box('#hero .lead').bottom - hero.top + 14, hero.height - 62], end: [box('#end h2').bottom - end.top + 28, box('#end .stores').top - end.top - 16], dock: [snd.left - 42, HEAD / 2, 58], head: HEAD, svh: hero.height, vh: innerHeight };
    const low = Math.max(...['#bag', '#hot', '#spin'].map(q => box(q + ' .steps').bottom - box(q).top)); document.documentElement.style.setProperty('--top', Math.ceil(low + 20) + 'px');
  }
  // the header's ground repeats the colours of the page behind it, so words slide away under it instead of through the logo
  const light = c => c !== '#111', paint = [['#hero', '#ffd53d'], ['#shelf', '#111'], ['#bag', '#f3f2ee', '#ffd53d'], ['#hot', '#ff5a36', '#f3f2ee'], ['#spin', '#111', '#ffd53d'], ['#tap', '#ffd53d'], ['#price', '#f3f2ee'], ['#faq', '#111'], ['#end', '#ffd53d'], ['footer', '#111']].map(([q, a, b]) => [$(q), a, b]); let ground = '';
  function backdrop() {
    if (!stacked()) return; const s = []; let under = '';
    for (const [el, a, b] of paint) { const r = el.getBoundingClientRect(); if (r.bottom <= 0 || r.top >= HEAD) continue; const cut = b ? r.top + r.height * .46 : r.bottom; s.push(`${a} ${r.top}px ${cut}px`); if (b) s.push(`${b} ${cut}px ${r.bottom}px`); if (r.top <= HEAD / 2 && r.bottom > HEAD / 2) under = b && cut <= HEAD / 2 ? b : a; }
    const g = `linear-gradient(${s.join()})`; if (s.length && g !== ground) bar.style.background = ground = g;
    top.classList.toggle('dk', !light(under));
  }
  const darks = ['#shelf', '#spin', '#faq', 'footer'].map(q => $(q));
  /* the phone: slides in from the right, turns over like a record between sections, and never sits still on the same angle */
  const ease = x => x * x * (3 - 2 * x), mixv = (a, b, t) => a + (b - a) * t, slab0 = $('.phone'), shade = $('.shade'), popw = $('.popwrap'); let poseOld = '';
  function poseSmall(st) {
    // one preview per section: it leaves to the left with its own words and comes in from the right under the next ones, never across them
    const id = ['bag', 'hot', 'spin'].reduce((a, b) => Math.abs(st[b].px) < Math.abs(st[a].px) ? b : a), px = id === 'spin' ? Math.max(0, st.spin.px) : st[id].px, still = calm.matches;
    const away = Math.abs(px) / slab0.parentNode.offsetHeight, side = px > 0 ? 1 : -1, out = ease(clamp(side > 0 ? (away - .06) / .4 : (away - .3) / .19)), x = side * out * (side > 0 ? innerWidth - slab0.offsetLeft + 60 : slab0.offsetLeft + slab0.offsetWidth + 60);
    const [ry, rx, rz] = still ? [0, 0, 0] : id === 'bag' ? [-4.5 - out * 38 * side, 1.4, 0] : id === 'hot' ? [5 - out * 70 * side, 2.4, -1] : [-1.4, out * 50, out * 8 * side];
    const v = `translate3d(${x.toFixed(1)}px,${px.toFixed(1)}px,0) rotateZ(${rz.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`; if (stage) stage.aside = 0; if (v === poseOld) return;
    poseOld = v; slab0.style.transform = v; popw.style.transform = v + ' translateZ(34px)'; shade.style.transform = `translate(${x.toFixed(1)}px,${px.toFixed(1)}px)`;
    slab0.style.opacity = shade.style.opacity = out < .999 ? 1 : 0; slab0.inert = out > .5; const up = clamp(1 - out * 8); popw.style.opacity = up; slab0.classList.toggle('turning', up < .5);
  }
  function pose(st, vh) {
    if (stacked()) return poseSmall(st);
    const p = id => clamp(1 - st[id].px / vh), inn = ease(clamp((p('bag') - .25) / .7)), h = ease(clamp((p('hot') - .15) / .7)), s = ease(clamp((p('spin') - .15) / .7)), turn = e => e < .5 ? -180 * e : 180 * (1 - e);
    const still = calm.matches, ry = (still ? 0 : m[0] * 4 + mixv(mixv(-13, 15, h), -4, s) + turn(h) + (1 - inn) * -38), rx = still ? 0 : -m[1] * 3 + mixv(mixv(4, 7, h), 0, s) + turn(s), rz = still ? 0 : mixv(mixv(0, -3, h), 0, s);
    const zoom = still ? 0 : h * (1 - s), x = ((1 - inn) * (innerWidth - slab0.offsetLeft + 80)).toFixed(1), y = (zoom * slab0.offsetHeight * .115).toFixed(1), sc = (1 + zoom * .24).toFixed(3);
    const v = `translate3d(${x}px,${y}px,0) scale(${sc}) rotateZ(${rz.toFixed(2)}deg) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
    if (v !== poseOld) { poseOld = v; slab0.style.transform = v; popw.style.transform = v + ` translateZ(58px)`; const flat = Math.abs(Math.cos(ry / 57.3) * Math.cos(rx / 57.3));
      shade.style.transform = `translate(${x}px,${y}px) scale(${sc}) rotate(${rz.toFixed(2)}deg) scale(${Math.max(.08, Math.abs(Math.cos(ry / 57.3))).toFixed(3)},${Math.max(.08, Math.abs(Math.cos(rx / 57.3))).toFixed(3)})`;
      // opacity, not visibility: Safari never finishes the screen's entrance on a hidden phone
      slab0.style.opacity = shade.style.opacity = inn > .001 ? 1 : 0; slab0.inert = inn <= .001; const up = clamp((flat - .8) / .12) * (inn > .9 ? 1 : 0); popw.style.opacity = up; slab0.classList.toggle('turning', up < .5); }
    if (stage) stage.aside = ease(clamp((p('bag') - .2) / .7)) * (1 - ease(clamp(-st.spin.px / vh / .8)));
  }
  function step(now) {
    requestAnimationFrame(step); const dt = Math.min(.05, (now - last) / 1000); last = now;
    const vh = innerHeight, st = {};
    for (const [id, el] of secs) { const r = el.getBoundingClientRect(); st[id] = { t: clamp(-r.top / vh), px: r.top }; }
    st.end = { px: endSec.getBoundingClientRect().top };
    const past = st.spin.px < -vh * .4, now0 = past ? 'past' : st.spin.px < vh * .5 ? 'spin' : st.hot.px < vh * .5 ? 'hot' : st.bag.px < vh * .5 ? 'bag' : st.shelf.px < vh * .5 ? 'shelf' : 'hero';
    active = now0;
    if (!STEPS[active] && active !== 'shelf' && st.spin.px < 0 && tour.sec !== 'spin') { tour.sec = 'spin'; step1('spin', 0); } // arriving from below or by a menu link
    if (active !== tour.sec && STEPS[active]) { tour.sec = active; step1(active, 0); }
    if (scan < 1 && st.shelf.px < vh * .72) { scan = Math.min(1, scan + dt / (st.bag.px > vh * .5 ? 2.2 : .5)); app.sync(scan); }
    if (STEPS[active]) {
      const id = active; 
      if (!tour.held[id] && !calm.matches && !document.hidden && Math.abs(st[id].px) < vh * .45 && !(stage && stage.hover >= 0) && !slab0.matches(':hover')) { tour.t += dt; if (tour.t > PACE) step1(id, (tour.at + 1) % 3); }
      bars[id][tour.at].style.setProperty('--p', tour.held[id] || calm.matches ? 1 : clamp(tour.t / PACE));
    }
    st.dark = active === 'shelf' || active === 'spin';
    const tr = tapSec.getBoundingClientRect(), inTap = tr.top < vh * .6 && tr.bottom > vh * .4; covered = inTap && play && solved !== cur;
    const ps = play + '/' + cur; if (ps !== padState) { padState = ps; if (!done || solved !== cur) reset(); }
    top.classList.toggle('sp', !stacked() && st.spin.px <= 38 && st.spin.px > 38 - vh);
    top.classList.toggle('dk', darks.some(e => { const r = e.getBoundingClientRect(); return r.top <= 38 && r.bottom > 38; }));
    const y = scrollY; top.classList.toggle('away', y > 40); cue.classList.toggle('off', y > 24); if (Math.abs(y - lastY) > 4) { top.classList.toggle('up', !stacked() && past && y > lastY && st.end.px > vh * .5); lastY = y; }
    if (foot.getBoundingClientRect().top < (stacked() ? HEAD : 90)) top.classList.add('up'); // the footer carries its own name and links
    bar.style.visibility = top.classList.contains('up') ? 'hidden' : ''; backdrop(); point(st, vh); pose(st, vh);
    const goal = drag ? drag.v : play ? speed() : 0;
    if (drag) { vel += (goal - vel) * .5; if (now - drag.t > 40) drag.v = 0; } else vel += (goal - vel) * Math.min(1, dt * (goal ? 5 : 3.2));
    if (!goal && !drag && Math.abs(vel) < .002) vel = 0; Deck.speed(vel);
    const ph = play && Deck.ready ? Deck.beat() : 1, beat = ph < .18;
    if (inTap) { pad.classList.toggle('beat', beat); pad.style.setProperty('--p', play && Deck.ready ? Math.pow(1 - ph, 2).toFixed(3) : 0); ring.style.transform = `scale(${1 + ph * .2})`; ring.style.opacity = play && Deck.ready ? 1 - ph : 0; }
    vuV += (196 * (Math.min(1, Deck.meter() * 2.6) - vu) - 25 * vuV) * dt; vu = Math.max(0, vu + vuV * dt); // the weight of a real VU needle: about 0.3 s to swing up
    if (stage) {
      if (!drag) stage.rot += vel * 3.49 * dt;
      m = m.map((v, i) => v + (mx[i] - v) * Math.min(1, dt * 5)); Object.assign(stage, { mouse: m, pitch, lamp: calm.matches ? +lamp : stage.lamp + (lamp - stage.lamp) * Math.min(1, dt * 7), play, fast, vals, vu, beat: beat ? 1 : 0, name: covered ? 'Tap it' : SET[cur].t, wait: !started && now % 900 < 450, bpm: covered ? '---.-' : (Math.abs(SET[cur].bpm * vel)).toFixed(1), armR: 1.52 - (now / 1000 % 240) / 240 * .75 });
      stage.lift += (lift - (stage.lift || 0)) * Math.min(1, dt * 11); if (!lift && stage.lift < .004) stage.lift = 0;
      stage.phone = { x: ph0.offsetLeft, y: ph0.offsetTop, r: ph0.offsetLeft + ph0.offsetWidth, b: ph0.offsetTop + ph0.offsetHeight }; stage.scan = scan;
      stage.frame(st, dt); $('#synced').textContent = stage.synced;
      const g = stage.grab, box = (el, x, y, w, h) => { el.style.display = 'block'; el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.transform = `translate(${x - w / 2}px,${y - h / 2}px)`; };
      box(grab, g.x, g.y, g.r * 2, g.r * 1.55); const live = stage.big > .9;
      hots.forEach(el => { const h = stage.hot[el.dataset.k]; if (live && h) box(el, h.x, h.y, Math.max(26, h.w), Math.max(26, h.h)); else el.style.display = 'none'; });
    }
  }
  setPlay(false); reset(); measure(); addEventListener('resize', () => { if (stage) stage.size(); measure(); });
  requestAnimationFrame(step);
});
