// The Kallax app, rebuilt screen by screen from the real one, filled with the page's invented records.
// Phone({ el, art, cur, next, toggle }) returns { show(name), sync(k), sort(on), track(i), order }
window.Phone = function ({ el, pop, art, next, onSort, onUse, onTab }) {
  const esc = s => String(s).replace(/&/g, '&amp;'), up = s => esc(s).toUpperCase();
  const I = (d, z = 20, x = '') => `<svg width="24" height="24" viewBox="0 0 24 24" style="--z:${z}" ${x}>${d}</svg>`;
  const ic = {
    shelf: I('<path d="M4 4h4v16H4zM8 4h4v16H8zM13.500 5l3.800-1 4.200 15-3.800 1z"/>', 23), bag: I('<path d="M5 3h14l1.500 4v14h-17V7zM3.500 7h17M16 11a4 4 0 01-8 0"/>', 23), spin: I('<circle cx="12" cy="12" r="9.500"/><circle cx="12" cy="12" r="2.500"/><path d="M6 12a6 6 0 016-6M18 12a6 6 0 01-6 6"/>', 23),
    menu: I('<path d="M3 6h18M3 12h18M3 18h18"/>', 24), back: I('<path d="M15 5l-7 7 7 7"/>', 24), dots: I('<path d="M12 5v.1M12 12v.1M12 19v.1"/>', 24, 'class="fat"'), down: I('<path d="M6 9l6 6 6-6"/>', 15), left: I('<path d="M20 12H4M10 6l-6 6 6 6"/>', 14),
    list: I('<path d="M3 6h18M3 12h10M3 18h6M17 11v7M17 11l4 2"/><circle cx="15" cy="18" r="2"/>', 23), plus: I('<path d="M12 4v16M4 12h16"/>', 24), skip: I('<path d="M5 5l10 7-10 7zM19 5v14"/>', 17), x: I('<path d="M5 5l14 14M19 5L5 19"/>', 22), arrow: I('<path d="M12 4v16M6 14l6 6 6-6"/>', 15),
    flame: I('<path d="M12 2c1 4 6 6.500 6 12a6 6 0 01-12 0c0-2 1-3.500 2-4.500.3 1.800 1 2.700 2 3C10 9 10.500 5 12 2z"/>', 19, 'class="flame"')
  };
  const pic = i => `<div class="art" data-a="${i}"></div>`, bpm = (b, c = '') => `<i class="bpm ${b ? c : 'no0'}">${b || '--'}</i>`, side = r => `<i class="side">${r.s}</i>`;
  const meta = [['2019', 'Ferry Tapes', 'Disco'], ['2016', 'Verano', 'Deep House'], ['2021', 'Night Service', 'House'], ['2008', 'Marea', 'Dub Techno'], ['2012', 'Pause', 'Minimal'], ['1998', 'Slip', 'Acid'], ['2023', 'Quayside', 'Breakbeat'], ['2004', 'Switchboard', 'Electro'], ['2017', 'Concrete', 'Techno'], ['1995', 'Understory', 'Jungle']];
  const extra = [['Long Shadow', 'Ferry Dub'], ['Kir', 'Cassis (Dub)'], ['Last Stop', 'Night Bus 14 (Dub)'], ['High Tide', 'Undertow'], ['Twelve Dots', 'Ten Dots'], ['Dry Floor', 'Mop Tool'], ['Closing Time', 'Orders Dub'], ['Engaged', 'Hold Music'], ['Third Floor', 'Lift Tool'], ['Undergrowth', 'Canopy (VIP)']];
  const SIDES = { B2: ['A', 'B1', 'B2'], A2: ['A1', 'A2', 'B'], A: ['A', 'B1', 'B2'], A1: ['A1', 'A2', 'B'], B1: ['A', 'B1', 'B2'], AA: ['A', 'AA', 'B'], B: ['A1', 'A2', 'B'] };
  const tracks = i => { const r = SET[i]; let n = 0; return SIDES[r.s].map(s => s === r.s ? { s, t: r.t, bpm: r.bpm, len: r.len, main: 1 } : { s, t: extra[i][n], bpm: n++ ? 0 : r.bpm - 2, len: r.len - 40 * n - 13 }); };
  const manual = [5, 9, 1, 7, 3, 0, 8, 6, 2, 4], byBpm = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9], hot = new Set([0, 2, 3, 5, 6, 7, 9]), mins = Math.round(SET.reduce((s, r) => s + r.len, 0) / 60);
  let cur = 2, open = 2, sorted = false, name = '', live = 'Friday, 1 am';

  const tabs = on => `<div class="tabbar">${[['shelf', 'Shelf'], ['bag', 'Bag'], ['spin', 'Spin']].map(([k, n]) => `<button type="button" tabindex="-1" data-tab="${k}" class="${k === on ? 'on' : ''}">${ic[k]}${n}</button>`).join('')}</div>`;
  const head = (t, right = '') => `<div class="top">${ic.back.replace('<svg', '<svg data-go="back"')}<b>${t}</b>${right}${ic.dots}</div>`;
  const shelfTop = (on, sub) => `<div class="title"><span class="${on === 'shelf' ? 'on' : ''}" data-go="shelf">SHELF</span><span class="${on === 'hot' ? 'on' : ''}" data-go="hot">HOT</span>${ic.menu}</div><p class="sub">${sub}</p>`;
  const list = (n, info, btn, go, c = '') => `<div class="pl ${c}" data-go="${go}">${ic.list}<div><b>${n}</b><span>${info}</span></div>${btn}</div>`;
  const V = {
    shelf: () => shelfTop('shelf', '<u id="phsub"></u>') + `<div class="search">Search albums...</div><div class="grid">${[2, 5, 0, 7, 3, 9, 6, 1].map(i => `<div class="alb" data-go="record" data-i="${i}">${pic(i)}<div><b>${esc(SET[i].t)}</b><span>${esc(SET[i].a)}</span><small>${meta[i][0]}</small></div></div>`).join('')}</div><div class="sync"><b>FETCHING COLLECTION</b><div class="bar"><i></i></div><span></span></div>` + tabs('shelf'),
    record: () => { const r = SET[open], q = meta[open]; return `<div class="under">${V.shelf()}</div><div class="sheet"><i class="grip"></i><h4>${up(r.t)}</h4><h5>${esc(r.a)}</h5><div class="info">${pic(open)}<dl><dt>DATE</dt><dd>${q[0]}</dd><dt>LABEL</dt><dd>${q[1]}</dd><dt>GENRES</dt><dd>${q[2]}</dd></dl></div><h6>TRACKLIST</h6>${tracks(open).map(t => `<div class="trk ${t.main && hot.has(open) ? 'lit' : ''}" ${t.main ? 'data-flame' : ''}>${ic.flame}<em>${t.s}</em><b>${esc(t.t)}</b><span>${mmss(t.len)}</span>${bpm(t.bpm)}</div>`).join('')}</div>`; },
    hot: () => shelfTop('hot', 'Your hot tracks working crate') + `<div class="find"><div class="search">Search hot tracks...</div><button type="button" tabindex="-1">${ic.arrow}BPM</button></div>${[...hot].sort((a, b) => SET[b].bpm - SET[a].bpm).slice(0, 9).map(i => `<div class="row" data-go="record" data-i="${i}">${pic(i)}<div><b>${esc(SET[i].t)}</b><span>${esc(SET[i].a)}</span></div><span>${mmss(SET[i].len)}</span>${bpm(SET[i].bpm)}</div>`).join('')}` + tabs('shelf'),
    bag: () => `<div class="title"><span class="on big">PLAYLISTS</span><button type="button" tabindex="-1" class="add" data-go="add">${ic.plus}</button></div><p class="sub">3 playlists</p>` + list(live, `10 tracks · ~${mins} min`, '', 'set') + list('Sunday closing', '14 tracks · ~1h 32m', '', 'set') + list('Warm-up', '8 tracks · ~54 min', '', 'set') + tabs('bag'),
    add: () => `<div class="top l">${ic.back.replace('<svg', '<svg data-go="set"')}<b>Add to ${live}</b></div><div class="title s"><span class="on">HOT</span><span>ALL TRACKS</span></div><div class="search">Search by title or artist</div>${[9, 1, 7, 2, 6, 3, 0, 5].map((i, k) => { const n = [0, 2, 3].indexOf(k); return `<div class="row chk ${n < 0 ? '' : 'yes'}" style="--d:${.7 + n * .5}s">${pic(i)}<div><b>${esc(SET[i].t)}</b><span>${esc(SET[i].a)}</span></div><span>${mmss(SET[i].len)}</span>${bpm(SET[i].bpm)}</div>`; }).join('')}<div class="foot" data-go="set">ADD 3 TRACKS</div>`,
    set: () => head(live) + `<div class="info2"><span>10 tracks · ~${mins} min</span><button type="button" tabindex="-1" data-sort><u>${sorted ? 'BPM' : 'Manual'}</u>${ic.down}</button></div><div class="tracks">${SET.map((r, i) => `<div class="num" data-n="${i}"><i class="no"></i><b>${esc(r.t)}</b><span>${mmss(r.len)}</span>${bpm(r.bpm)}</div>`).join('')}</div><button type="button" tabindex="-1" class="fab" data-go="add">${ic.plus}</button>`,
    spin: () => `<div class="title"><span class="on big">SPIN</span></div><small class="lab">YOUR PLAYLISTS</small>` + [[live, `10 tracks · ~${mins} min`], ['Sunday closing', '14 tracks · ~1h 32m'], ['Warm-up', '8 tracks · ~54 min']].map(([n, t], i) => list(n, t, `<button type="button" tabindex="-1" class="start">START <svg viewBox="0 0 10 10" style="--z:9"><path d="M1 0l9 5-9 5z" fill="#000" stroke="none"/></svg></button>`, i ? 'spin' : 'live', i ? '' : 'first')).join('') + tabs('spin'),
    live: () => { const at = k => (cur + k) % 10, card = (i, c) => `<div class="card ${c}" ${c === 'now' ? 'data-next' : ''}>${pic(i)}<div><b>${esc(SET[i].t)}</b><span>${esc(SET[i].a)}</span><div class="tags">${side(SET[i])}${bpm(SET[i].bpm)}<u>${mmss(SET[i].len)}</u></div></div></div>`;
      return `<div class="top"><svg data-go="spin" viewBox="0 0 24 24" style="--z:24"><path d="M15 5l-7 7 7 7"/></svg><b>${live} <em>NOW LIVE</em></b>${ic.dots}</div><div class="flow"><small class="lab y">NOW PLAYING<q>${ic.left}Swipe Left for Next Song</q></small>${card(at(0), 'now')}<small class="lab">UP NEXT</small>${card(at(1), 'nxt')}<small class="lab">QUEUE <em>8</em></small><div class="q">${[2, 3, 4, 5, 6, 7, 8, 9].map(k => { const i = at(k), r = SET[i]; return `<div class="row qrow" data-k="${k}"><s></s>${pic(i)}<div><b>${esc(r.t)}</b><span>${esc(r.a)}</span></div>${side(r)}${bpm(r.bpm, 'g')}${ic.skip}</div>`; }).join('')}</div><div class="endset">END SET</div></div>`; }
  };
  V.queue = V.live;
  const order = () => sorted ? byBpm : manual;
  function place() { el.querySelectorAll('.num').forEach(n => { const k = order().indexOf(+n.dataset.n); n.style.transform = `translateY(${k * 100}%)`; n.firstChild.textContent = k + 1; }); const u = el.querySelector('[data-sort] u'); if (u) u.textContent = sorted ? 'BPM' : 'Manual'; }
  // the detail that matters on each screen is lifted off the glass, larger, a moment after the screen settles
  const LIFT = { add: '.chk.yes:nth-of-type(6)', record: '.trk.lit', hot: '.row', spin: '.first', live: '.now' }; let timer = 0, from = null;
  const paint = root => root.querySelectorAll('[data-a]').forEach(d => { const c = document.createElement('canvas'); c.width = c.height = 200; c.getContext('2d').drawImage(art[+d.dataset.a], 0, 0, 200, 200); d.replaceChildren(c); });
  function raise() {
    const src = LIFT[name] && el.querySelector(name === 'add' ? '.chk.yes ~ .chk.yes' : LIFT[name]); pop.innerHTML = ''; if (!src) return;
    let x = 0, y = 0; for (let e = src; e && e !== el; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; }
    const c = src.cloneNode(true); pop.className = 'screen v-' + name; c.style.cssText = `left:${x / el.offsetWidth * 100}%;top:${y / el.offsetHeight * 100}%;width:${src.offsetWidth / el.offsetWidth * 100}%`; c.classList.add('lifted'); paint(c); pop.append(c); from = src; src.classList.add('gone');
  }
  const lift = ms => { clearTimeout(timer); if (from) from.classList.remove('gone'); from = null; pop.innerHTML = ''; timer = setTimeout(raise, ms); };
  function show(n, how = '') {
    name = n; lift(n === 'record' ? 1250 : 480); el.className = 'screen v-' + n; el.innerHTML = `<div class="view ${how}">${V[n]()}</div>`;
    paint(el);
    place(); sync(sk);
  }
  let sk = 0, sOld = '';
  function sync(k) { // 0 to 1: the collection arriving
    sk = k; const g = el.querySelector('.grid'); if (!g) return; const n = Math.round(768 * k), sub = el.querySelector('#phsub'), box = el.querySelector('.sync'), key = n + name; if (key === sOld && sub.textContent) return; sOld = key;
    sub.textContent = `${n} releases · ${Math.round(n * 6.9).toLocaleString('en')} tracks`; [...g.children].forEach((a, i) => a.classList.toggle('in', k > (i + .5) / 9));
    box.classList.toggle('off', k >= 1); box.querySelector('i').style.width = k * 100 + '%'; box.querySelector('span').textContent = `Fetching ${n} of 768 releases...`;
  }
  let sw = null;
  el.addEventListener('pointerdown', e => { sw = e.target.closest('[data-next]') ? e.clientX : null; });
  el.addEventListener('click', e => {
    const t = q => e.target.closest(q); let a; onUse(name);
    if (a = t('[data-tab]')) return onTab(a.dataset.tab);
    if (t('[data-flame]')) { hot.has(open) ? hot.delete(open) : hot.add(open); t('[data-flame]').classList.toggle('lit'); return lift(120); }
    if (t('[data-sort]')) return onSort(!sorted); if (t('[data-next]')) return next();
    if (a = t('.under')) return show('shelf'); if (t('.chk')) return t('.chk').classList.toggle('yes');
    if (a = t('[data-go]')) { const g = a.dataset.go; if (a.dataset.i) open = +a.dataset.i; return show(g === 'back' ? 'bag' : g, g === 'record' ? 'rise' : g === 'back' || g === 'spin' ? 'pop' : 'push'); }
  });
  el.addEventListener('pointerup', e => { if (sw !== null && e.clientX - sw < -30) { next(); el.addEventListener('click', x => x.stopImmediatePropagation(), { capture: true, once: true }); setTimeout(() => {}, 0); } sw = null; });
  return {
    show, sync, get name() { return name; }, get sorted() { return sorted; }, sort(on) { sorted = on; place(); }, open(i) { open = i; },
    track(i) { cur = i; if (name === 'live' || name === 'queue') { show(name); el.classList.add('go'); } },
    flame() { hot.add(open); const f = el.querySelector('[data-flame]'); if (f) f.classList.add('lit', 'pop'); }, cool() { hot.delete(open); }
  };
};
