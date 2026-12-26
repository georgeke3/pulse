/* Future curator kit. Shared shell, feedback loop and components.
   Each item lives in items/<id>.js and calls Kit.register(). Read DIRECTION.md first. */
(function () {
  const K = (window.Kit = Object.assign(window.Kit || {}, { items: {}, order: [], c: {} }));
  const SVGNS = 'http://www.w3.org/2000/svg';

  /* ---------- tiny DOM helper ---------- */
  function h(tag, props, ...kids) {
    const svg = /^(svg|g|path|circle|rect|line|text|defs|use)$/.test(tag);
    const el = svg ? document.createElementNS(SVGNS, tag) : document.createElement(tag);
    for (const [k, v] of Object.entries(props || {})) {
      if (v == null || v === false) continue;
      if (k === 'class') el.setAttribute('class', v);
      else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
      else if (k.startsWith('on')) el.addEventListener(k.slice(2).toLowerCase(), v);
      else if (k === 'text') el.textContent = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    const add = (x) => {
      if (x == null || x === false) return;
      if (Array.isArray(x)) return x.forEach(add);
      el.append(x.nodeType ? x : document.createTextNode(String(x)));
    };
    kids.forEach(add);
    return el;
  }
  K.h = h;
  const ico = (d) => h('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, h('path', { d }));
  K.ico = {
    back: () => ico('M15 5l-7 7 7 7'),
    mic: () => ico('M12 3a3 3 0 00-3 3v6a3 3 0 006 0V6a3 3 0 00-3-3zM6 11a6 6 0 0012 0M12 17v4'),
    code: () => ico('M9 7l-5 5 5 5M15 7l5 5-5 5'),
    note: () => ico('M5 5h14v10H9l-4 4z'),
    check: () => ico('M5 12l5 5 9-10'),
  };
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  };
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const DAY = 864e5;
  const day0 = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
  K.daysTo = (iso) => Math.round((day0(iso + 'T00:00:00') - day0(Date.now())) / DAY);
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  K.horizonText = (hz) => {
    if (!hz) return 'Someday';
    if (hz.kind === 'someday') return hz.value || 'Someday';
    if (hz.kind === 'date') {
      const d = new Date(hz.value + 'T00:00:00'), n = K.daysTo(hz.value);
      const rel = n === 0 ? 'today' : n > 0 ? n + (n === 1 ? ' day' : ' days') : Math.abs(n) + 'd ago';
      return DOW[d.getDay()] + ' ' + MON[d.getMonth()] + ' ' + d.getDate() + ' · ' + rel;
    }
    return hz.value;
  };
  const CAT = { plan: 'Plan', inspiration: 'Inspiration', idea: 'Idea', want: 'Want' };

  /* ---------- registry ---------- */
  K.register = (def) => { K.items[def.meta.id] = def; K.order.push(def.meta.id); };

  /* ---------- store: artifact database when available, else this browser ---------- */
  const S = { db: null, live: false, meta: {}, fb: {}, runs: {}, state: {} };
  const local = LS.get('kit_local', { meta: {}, fb: {}, state: {} });
  const saveLocal = () => LS.set('kit_local', local);
  const subs = new Set();
  const poke = () => subs.forEach((f) => f());
  K.onChange = (f) => subs.add(f);
  K.status = (id) => (S.meta[id] && S.meta[id].status) || K.items[id].meta.status || 'proposed';
  K.fbList = (id) => Object.values(S.fb[id] || {}).sort((a, b) => b.at - a.at);
  K.runs = (id) => Object.values(S.runs[id] || {}).sort((a, b) => b.at - a.at);
  K.getState = (id, key, d) => { const s = (S.state[id] || {}); return s[key] === undefined ? d : s[key]; };
  K.setState = (id, key, val) => {
    S.state[id] = Object.assign({}, S.state[id], { [key]: val });
    if (S.live) S.db.doc('dossiers/' + id + '/state/main').set(S.state[id]).catch(() => {});
    else { local.state[id] = S.state[id]; saveLocal(); }
    poke();
  };
  function addFeedback(id, fb) {
    const doc = Object.assign({ id: uid(), at: Date.now(), version: K.items[id].meta.version, handled: false }, fb);
    S.fb[id] = Object.assign({}, S.fb[id], { [doc.id]: doc });
    const st = { keep: 'kept', change: 'changing', no: 'declined' }[doc.decision];
    if (st) S.meta[id] = Object.assign({}, S.meta[id], { status: st });
    if (S.live) {
      S.db.doc('dossiers/' + id + '/feedback/' + doc.id).set(doc).catch(() => {});
      if (st) S.db.doc('dossiers/' + id).set(Object.assign({}, S.meta[id], { status: st, updatedAt: Date.now() })).catch(() => {});
    } else {
      local.fb[id] = S.fb[id]; if (st) local.meta[id] = S.meta[id]; saveLocal();
    }
    poke();
    return doc;
  }
  function hydrateLocal() {
    S.meta = Object.assign({}, local.meta); S.fb = Object.assign({}, local.fb); S.state = Object.assign({}, local.state);
  }
  /* Inside the Omokage app the page sits in a frame: the app owns the database and the microphone and we talk to it by messages. */
  const HOST = window.parent !== window && /[?&]host=1/.test(location.search);
  if (HOST) document.documentElement.classList.add('host');
  K.focused = HOST && /^#doss-/.test(location.hash); // opened straight onto a page from the app: back returns there, not to the queue
  const dictH = {};
  function bridge() {
    let rows = {}; const regs = [];
    const send = (m) => window.parent.postMessage(Object.assign({ kit: 1 }, m), location.origin);
    window.addEventListener('message', (e) => {
      const m = e.data; if (e.source !== window.parent || !m || !m.kit) return;
      if (m.rows) { rows = m.rows; if (K.syncPages) K.syncPages(rows).forEach((id) => K.watch && K.watch(id)); regs.forEach((r) => r.fire()); }
      if (m.show) { K.only = m.show.only && m.show.only.length ? m.show.only : null; K.focused = !!m.show.focus; K.fresh = m.show.fresh ? m.show.focus : null; const hh = m.show.focus ? 'doss-' + m.show.focus : ''; closeSheet();
        // replaced, never added to history: a back swipe must leave the page, not step to the one before it
        if (location.hash.replace('#', '') !== hh) { history.replaceState(null, '', location.pathname + location.search + (hh ? '#' + hh : '')); scrollMem.last = null; } render(); }
      if (m.dict && dictH[m.dict.type]) dictH[m.dict.type]({ text: m.dict.text, state: m.dict.state });
    });
    const docs = (path) => Object.entries(rows).filter(([p]) => p.startsWith(path + '/') && !p.slice(path.length + 1).includes('/')).map(([p, d]) => ({ id: p.slice(path.length + 1), data: () => d }));
    const db = {
      doc: (path) => ({ set: (data) => { rows[path] = data; regs.forEach((r) => r.fire()); send({ op: 'set', path, data }); return Promise.resolve(); } }),
      collection: (path) => ({ onSnapshot: (cb) => { const r = { fire: () => cb({ docs: docs(path) }) }; regs.push(r); send({ op: 'list' }); r.fire(); } }),
    };
    const dict = {
      start: () => { send({ op: 'dictStart' }); return Promise.resolve(); },
      stop: () => { send({ op: 'dictStop' }); return Promise.resolve(); },
      onPartial: (f) => { dictH.partial = f; }, onFinal: (f) => { dictH.final = f; }, onState: (f) => { dictH.state = f; },
    };
    /* The app draws the real microphone over each .mic slot (same component and tap as everywhere else); we only report where the slots are. */
    let lastR = '';
    setInterval(() => {
      const r = [];
      document.querySelectorAll('.mic').forEach((el) => { const b = el.getBoundingClientRect(); if (b.width < 4) return;
        const top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); if (top !== el && !el.contains(top)) return;
        r.push({ x: Math.round(b.left), y: Math.round(b.top), w: Math.round(b.width) }); });
      const j = JSON.stringify(r); if (j !== lastR) { lastR = j; send({ op: 'mics', rects: r }); }
    }, 120);
    return { db, dict, close: () => send({ op: 'close' }), pieces: () => send({ op: 'pieces' }), open: (item) => send({ op: 'open', item }) };
  }
  K.close = null;
  async function connect() {
    hydrateLocal();
    let db = null;
    if (HOST) { const b = bridge(); db = b.db; K.dict = b.dict; K.close = b.close; K.bridge = b; wireDictation(); }
    else if (window.claude && window.claude.use) {
      try { db = await window.claude.use('db'); } catch {}
      try { K.dict = await window.claude.use('dictation'); wireDictation(); } catch {}
    } else return;
    if (!db) { poke(); return; }
    S.db = db; S.live = true; S.meta = {}; S.fb = {}; S.runs = {}; S.state = {};
    const feed = (path, fn) => { try { db.collection(path).onSnapshot((snap) => { fn(snap.docs.map((d) => [d.id, d.data()])); poke(); }, () => {}); } catch {} };
    feed('dossiers', (rows) => { rows.forEach(([id, d]) => { S.meta[id] = d; }); });
    const watched = new Set();
    K.watch = (id) => {
      if (watched.has(id)) return; watched.add(id);
      feed('dossiers/' + id + '/feedback', (rows) => { S.fb[id] = Object.fromEntries(rows); });
      feed('dossiers/' + id + '/runs', (rows) => { S.runs[id] = Object.fromEntries(rows); });
      feed('dossiers/' + id + '/state', (rows) => { const m = rows.find((r) => r[0] === 'main'); if (m) S.state[id] = m[1]; });
    };
    K.order.forEach(K.watch);
  }

  /* ---------- dictation ---------- */
  let sheetEl = null;
  function wireDictation() {
    const d = K.dict; if (!d) return;
    d.onPartial(({ text }) => { if (sheetEl) sheetEl.live.textContent = text || ''; });
    d.onFinal(({ text }) => {
      if (!sheetEl) K.ask(currentId, null);
      if (!sheetEl) return;
      const ta = sheetEl.ta; ta.value = (ta.value ? ta.value.replace(/\s*$/, ' ') : '') + text; sheetEl.live.textContent = '';
    });
    d.onState(({ state }) => { document.querySelectorAll('.mic').forEach((m) => m.classList.toggle('live', state === 'listening')); });
  }
  K.micBtn = (label) => {
    if (!K.dict) return null;
    if (HOST) return h('button', { class: 'mic hostslot', 'aria-hidden': 'true', tabindex: '-1', type: 'button' });
    const b = h('button', { class: 'mic', 'aria-label': label || 'Dictate', type: 'button', onClick: () => {
      if (b.classList.contains('live')) { K.dict.stop().catch(() => {}); return; }
      if (!sheetEl) K.ask(currentId, null);
      K.dict.start().catch(() => {});
    } }, K.ico.mic());
    return b;
  };

  /* ---------- feedback sheet ---------- */
  let currentId = null;
  function closeSheet() { if (K.dict) K.dict.stop().catch(() => {}); const r = document.getElementById('sheet'); r.replaceChildren(); sheetEl = null; }
  K.ask = (id, target, decision) => {
    currentId = id || currentId;
    const root = document.getElementById('sheet'); root.replaceChildren();
    let dec = decision || 'note';
    const ta = h('textarea', { id: 'fb-text', 'aria-label': 'Feedback', placeholder: 'Say what to change, add or explore next run' });
    const live = h('div', { class: 'hint', 'aria-live': 'polite' });
    const chipRow = h('div', { class: 'chips' });
    const paint = () => { chipRow.replaceChildren(...[['keep', 'Keep'], ['change', 'Change'], ['no', 'No'], ['note', 'Just a note']].map(([k, l]) =>
      h('button', { class: 'chip' + (dec === k ? ' on' : ''), type: 'button', onClick: () => { dec = k; paint(); } }, l))); };
    paint();
    const send = h('button', { class: 'btn pri', type: 'button', onClick: () => {
      const text = ta.value.trim();
      if (!text && dec === 'note') { ta.focus(); return; }
      addFeedback(currentId, { text, decision: dec, target: target || null });
      closeSheet(); K.toast(dec === 'keep' ? 'Kept' : dec === 'no' ? 'Passed' : 'Saved for the next run');
    } }, 'Send');
    const cancel = h('button', { class: 'btn sub', type: 'button', onClick: closeSheet }, 'Close');
    const mic = K.micBtn('Dictate feedback');
    const sheet = h('div', { class: 'sheet', role: 'dialog', 'aria-label': 'Feedback' },
      h('div', { class: 'eyebrow' }, target ? 'On: ' + target : currentId ? 'On: ' + K.items[currentId].meta.title : 'General feedback'),
      chipRow, ta, live,
      h('div', { class: 'dock', style: { position: 'static', padding: '0' } }, mic, cancel, send));
    root.append(h('div', { class: 'sheet-bg', onClick: (e) => { if (e.target === e.currentTarget) closeSheet(); } }, sheet));
    sheetEl = { ta, live }; ta.focus();
  };
  K.toast = (msg, action) => {
    const t = h('div', { class: 'toast', role: 'status' }, msg, action ? h('button', { type: 'button', onClick: () => { t.remove(); action.fn(); } }, action.label) : null);
    document.body.append(t); setTimeout(() => t.remove(), 4500);
  };

  /* ---------- components ---------- */
  const C = K.c;
  C.section = (title, kids, opt = {}) => h('section', { class: 'blk' + (opt.bare ? ' bare' : ''), style: opt.style },
    title ? h('div', { class: 'bh' }, h('h2', { class: 't' }, title),
      currentId && K.items[currentId] && K.items[currentId].meta.feedback === false ? null :
      h('button', { class: 'ib', style: { width: '34px', height: '34px' }, type: 'button', 'aria-label': 'Note on ' + title, onClick: () => K.ask(currentId, title) }, K.ico.note())) : null,
    kids,
    opt.by ? h('div', { class: 'meta' }, h('b', {}, opt.by), opt.v ? 'v' + opt.v : null) : null);
  C.chips = (list) => h('div', { class: 'chips' }, list.map((x) => h('span', { class: 'chip' + (x.date ? ' date' : '') }, x.label || x)));
  C.ring = (pct, { size = 72, stroke = 8, color = 'var(--accent)', track = 'var(--line)', label } = {}) => {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r;
    return h('svg', { class: 'ring', viewBox: `0 0 ${size} ${size}`, role: 'img', 'aria-label': label || Math.round(pct * 100) + '%', style: { width: size + 'px', height: size + 'px' } },
      h('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', stroke: track, 'stroke-width': stroke }),
      h('circle', { cx: size / 2, cy: size / 2, r, fill: 'none', stroke: color, 'stroke-width': stroke, 'stroke-linecap': 'round',
        'stroke-dasharray': c, 'stroke-dashoffset': c * (1 - pct), transform: `rotate(-90 ${size / 2} ${size / 2})` }),
      h('text', { x: size / 2, y: size / 2 + 6, 'text-anchor': 'middle', fill: 'var(--ink)', style: { font: '600 16px var(--sans)' } }, Math.round(pct * 100) + '%'));
  };
  C.dayStrip = (startIso, endIso) => {
    const s = day0(startIso + 'T00:00:00'), e = day0(endIso + 'T00:00:00'), n = Math.max(1, Math.round((e - s) / DAY) + 1), today = day0(Date.now());
    const cells = [];
    for (let i = 0; i < n; i++) {
      const d = new Date(+s + i * DAY), past = d < today, isT = +d === +today;
      cells.push(h('div', { style: { flex: 1, minWidth: 0, height: isT ? '34px' : '24px', alignSelf: 'flex-end', borderRadius: '8px', background: past ? 'var(--accent)' : isT ? 'var(--ink)' : 'var(--line)' }, title: DOW[d.getDay()] + ' ' + d.getDate() }));
    }
    const labels = [];
    for (let i = 0; i < n; i++) { const d = new Date(+s + i * DAY); labels.push(h('div', { class: 'hint', style: { flex: 1, textAlign: 'center', minWidth: 0 } }, DOW[d.getDay()][0] + d.getDate())); }
    return h('div', { class: 'stack', style: { gap: '6px' } }, h('div', { style: { display: 'flex', gap: '4px', height: '38px', alignItems: 'flex-end' } }, cells), h('div', { style: { display: 'flex', gap: '4px' } }, labels));
  };
  C.sources = (list) => h('div', {}, list.map((s) => {
    const inner = [h('b', {}, s.title), h('span', {}, s.site + (s.note ? ' · ' + s.note : ''))];
    const st = h('span', { class: 'st ' + (s.state || '') }, { read: 'Read', snippet: 'Snippet only', blocked: 'Could not open' }[s.state] || 'Saved');
    const ok = typeof s.url === 'string' && s.url.startsWith('https://');
    return ok ? h('a', { class: 'li', href: s.url, target: '_blank', rel: 'noopener' }, h('div', { class: 'bh' }, inner[0], st), inner[1])
      : h('div', { class: 'li' }, h('div', { class: 'bh' }, inner[0], st), inner[1]);
  }));
  /* Open questions answered in the page (saved to this item's state, never into feedback). q: [{key, q, why?, options?}] */
  C.questions = (id, list) => h('div', { class: 'stack', style: { gap: '14px' } }, list.map((q) => {
    const ta = h('textarea', { class: 'qans', rows: '2', placeholder: 'Your answer', 'aria-label': q.q });
    ta.value = K.getState(id, 'q_' + q.key, '');
    ta.addEventListener('change', () => K.setState(id, 'q_' + q.key, ta.value));
    return h('div', { class: 'stack', style: { gap: '6px' } }, h('p', { class: 'p', style: { fontWeight: '600', margin: 0 } }, q.q), q.why ? h('div', { class: 'hint' }, q.why) : null,
      q.options ? C.options(id, 'q_' + q.key + '_opt', q.options, { multi: false }) : null, ta);
  }));
  /* A short read: one-sentence gist, then numbered takeaways. points: [{text, src}] */
  C.takeaways = (gist, points) => h('div', { class: 'stack', style: { gap: '8px' } },
    h('p', { class: 'lead', style: { margin: 0 } }, gist),
    h('div', {}, points.map((x, i) => h('div', { class: 'li', style: { flexDirection: 'row', gap: '12px', alignItems: 'baseline' } },
      h('span', { class: 'cut', style: { fontFamily: 'var(--serif)', fontWeight: '600', minWidth: '22px' } }, String(i + 1)),
      h('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px' } }, h('b', {}, x.text), x.src ? h('span', {}, x.src) : null)))));
  /* Real picture with caption + source link. img: {src, alt, cap, href, credit} */
  C.fig = (img) => h('figure', { class: 'fig' },
    h('img', { src: img.src, alt: img.alt || '', loading: 'lazy' }),
    h('figcaption', { class: 'cap' }, img.cap || '', img.href ? [' ', h('a', { href: img.href, target: '_blank', rel: 'noopener' }, img.credit || 'Source')] : null));
  C.figs = (list) => h('div', { class: 'figs' }, list.map((x) => C.fig(x)));
  C.pending = (text) => h('div', { class: 'pend' }, h('div', { class: 'sh' }), h('span', {}, text));
  C.slots = (labels, aspect) => h('div', { class: 'gal' }, labels.map((l, i) => h('div', { class: 'slot', 'data-picture-slot': '', style: { aspectRatio: aspect ? aspect[i % aspect.length] : '3 / 4' } }, l)));
  C.options = (id, key, opts, { multi = true } = {}) => {
    const cur = K.getState(id, key, []);
    return h('div', { class: 'qa' }, opts.map((o) => {
      const on = cur.includes(o);
      return h('button', { class: 'chip' + (on ? ' on' : ''), type: 'button', 'aria-pressed': String(on), style: { minHeight: '40px' },
        onClick: () => K.setState(id, key, multi ? (on ? cur.filter((x) => x !== o) : cur.concat(o)) : (on ? [] : [o])) }, o);
    }));
  };
  C.timeline = (events) => h('div', { class: 'tl' }, events.map((e) => h('div', { class: 'te' },
    h('div', { class: 'y' }, e.when), h('div', { class: 'n' + (e.conflict ? ' c' : '') }),
    h('div', {}, h('p', {}, e.text), e.conflict ? h('small', {}, 'Sources disagree on this date') : null, e.src ? h('small', {}, e.src) : null))));

  /* ---------- views ---------- */
  const app = () => document.getElementById('app');
  const seenKey = 'kit_seen';
  const ver = (id) => K.items[id].meta.version;
  function theme(id) { const t = id ? K.items[id].meta.theme : {}; return Object.entries({ '--bg': '#F4EFE6', '--card': '#FBF8F2', '--ink': '#2B3247', '--mute': '#5B5F72', '--line': '#E1D8C6', '--accent': '#8F4A2E', '--soft': '#EBDDCB', '--on': '#F4EFE6', ...t }).map(([k, v]) => k + ':' + v).join(';'); }
  function renderQueue() {
    const seen = LS.get(seenKey, {}), groups = [['proposed', 'New'], ['revised', 'Updated'], ['changing', 'Changing'], ['kept', 'Kept'], ['declined', 'Passed']];
    const kids = [];
    groups.forEach(([st, label]) => {
      const ids = K.order.filter((id) => K.status(id) === st && (!K.only || K.only.includes(id))); if (!ids.length) return;
      kids.push(h('div', { class: 'eyebrow', style: { marginTop: '6px' } }, label + ' · ' + ids.length));
      kids.push(h('div', { class: 'cards' }, ids.map((id) => {
        const m = K.items[id].meta, t = m.theme || {}, fresh = (seen[id] || 0) < m.version;
        return h('button', { class: 'card', type: 'button', style: { background: t['--bg'] || 'var(--card)', border: '1px solid ' + (t['--line'] || 'var(--line)'), color: t['--ink'] || 'var(--ink)', fontFamily: t['--sans'] }, onClick: () => { location.hash = 'doss-' + id; } },
          h('div', { class: 'qrow' },
            m.thumb ? h('img', { class: 'qthumb', src: m.thumb, alt: '', loading: 'lazy' }) : null,
            h('div', { class: 'qmain' },
              h('div', { class: 'bh' }, h('div', { class: 'ct', style: { fontFamily: t['--serif'] } }, m.title), fresh ? h('span', { class: 'dot', style: { background: t['--accent'] } }) : null),
              m.gist ? h('div', { class: 'qgist', style: { color: t['--mute'] || 'var(--mute)' } }, m.gist) : null,
              h('div', { class: 'qmeta', style: { color: t['--mute'] || 'var(--mute)' } }, CAT[m.category] + ' · ' + K.horizonText(m.horizon) + ' · v' + m.version))));
      })));
    });
    app().replaceChildren(h('div', { class: 'screen', style: theme(null) }, h('div', { class: 'wrap' },
      h('div', { class: 'top' }, K.close ? h('button', { class: 'ib', type: 'button', 'aria-label': 'Close', onClick: () => K.close() }, K.ico.back()) : null, h('h1', { class: 't', style: { fontSize: '24px', margin: 0, flex: 1 } }, 'Future queue'),
        h('button', { class: 'ib', type: 'button', 'aria-label': 'How this works', onClick: openDirection }, K.ico.code())),
      h('div', { class: 'stack' }, kids),
      h('div', { class: 'dock' }, K.micBtn('Dictate feedback'), h('button', { class: 'btn pri', type: 'button', onClick: () => K.ask(null, null) }, 'Give feedback')))));
  }
  /* opened with something new on it: say what, and end with one clear way to be done */
  const freshNote = (id) => { const run = K.runs(id).find((r) => r.version === K.items[id].meta.version) , up = K.items[id].meta.version > 1; return h('p', { class: 'whatsnew' }, h('b', {}, up ? 'Updated' : 'New'), up && run && run.summary ? ' ' + run.summary : null); };
  function renderDoss(id) {
    const it = K.items[id], m = it.meta, isNew = K.focused && K.fresh === id;
    currentId = id;
    const seen = LS.get(seenKey, {}); seen[id] = m.version; LS.set(seenKey, seen);
    const body = h('div', { class: 'stack' }); it.render(body, { id, K });
    const fbs = K.fbList(id).filter((f) => !K.focused || f.text || f.decision !== 'keep'), runs = K.runs(id), st = K.status(id);
    const notes = C.section('Your notes', [
      fbs.length ? h('div', {}, fbs.map((f) => { const run = runs.find((r) => (r.handles || []).includes(f.id));
        return h('div', { class: 'fl' }, h('div', { class: 'meta' }, h('span', { class: 'st' }, { keep: 'Keep', change: 'Change', no: 'No', note: 'Note' }[f.decision]), f.target ? 'on ' + f.target : null, 'v' + f.version,
          h('span', { class: 'st ' + (run ? 'read' : '') }, run ? 'Handled in v' + run.version : 'Waiting for next run')), f.text ? h('p', {}, f.text) : null, run && run.summary ? h('div', { class: 'hint' }, run.summary) : null); })) : h('div', { class: 'hint' }, 'Nothing yet')], { bare: false });
    app().replaceChildren(h('div', { class: 'screen it-' + id, style: theme(id) + ';font-family:' + (m.theme['--sans'] || 'var(--sans)') }, h('div', { class: 'wrap' },
      h('div', { class: 'top' }, h('button', { class: 'ib', type: 'button', 'aria-label': 'Back to queue', onClick: () => { if (K.focused && K.close) K.close(); else location.hash = ''; } }, K.ico.back()),
        K.focused && K.bridge ? h('button', { class: 'quiet', type: 'button', onClick: () => K.bridge.pieces() }, 'Pieces') : h('div', { class: 'chips' }, HOST && m.item && K.bridge ? h('button', { class: 'chip', type: 'button', onClick: () => K.bridge.open(m.item) }, 'Open source') : null, h('span', { class: 'chip' }, 'v' + m.version), h('span', { class: 'chip' + (st === 'changing' ? ' on' : '') }, { proposed: 'New', revised: 'Updated', changing: 'Changing', kept: 'Kept', declined: 'Passed' }[st]))),
      isNew ? freshNote(id) : null, body, m.feedback === false && !fbs.length ? null : K.focused && !fbs.length ? null : notes,
      isNew ? h('div', { class: 'dock two' }, h('button', { class: 'btn', type: 'button', onClick: () => K.ask(id, null, 'change') }, 'Change something'), h('button', { class: 'btn pri', type: 'button', onClick: () => { addFeedback(id, { decision: 'keep', text: '' }); K.fresh = null; K.close(); } }, 'Got it')) : m.feedback === false ? null : K.focused ? h('button', { class: 'quiet end', type: 'button', onClick: () => K.ask(id, null, 'change') }, 'Change something') : h('div', { class: 'dock' }, K.micBtn('Dictate feedback'),
        h('button', { class: 'btn pri', type: 'button', onClick: () => { addFeedback(id, { decision: 'keep', text: '' }); K.toast('Kept', { label: 'Add a note', fn: () => K.ask(id, null, 'keep') }); } }, 'Keep'),
        h('button', { class: 'btn', type: 'button', onClick: () => K.ask(id, null, 'change') }, 'Change…'),
        h('button', { class: 'btn sub', type: 'button', onClick: () => { addFeedback(id, { decision: 'no', text: '' }); K.toast('Passed', { label: 'Say why', fn: () => K.ask(id, null, 'no') }); } }, 'No')))));
    if (it.flavour && !document.getElementById('fl-' + id)) document.head.append(h('style', { id: 'fl-' + id, text: it.flavour }));
  }
  function openDirection() {
    const root = document.getElementById('sheet'); root.replaceChildren();
    root.append(h('div', { class: 'sheet-bg', onClick: (e) => { if (e.target === e.currentTarget) closeSheet(); } },
      h('div', { class: 'sheet', role: 'dialog', 'aria-label': 'How this works' },
        h('div', { class: 'eyebrow' }, 'Direction for any agent adding or iterating an item'),
        h('pre', { class: 'code' }, K.direction),
        h('div', { class: 'eyebrow' }, 'Components in the kit'),
        h('pre', { class: 'code' }, Object.keys(K.c).join('\n')),
        h('button', { class: 'btn pri', type: 'button', onClick: closeSheet }, 'Close'))));
  }
  /* inside a capsule: the left edge goes back, a sideways swipe goes to the pieces */
  let sw = null;
  document.addEventListener('touchstart', (e) => { const t = e.touches[0]; let n = e.target, side = false; while (n && n !== document.body) { if (n.scrollWidth > n.clientWidth + 4 && /auto|scroll/.test(getComputedStyle(n).overflowX)) side = true; n = n.parentElement; } sw = K.focused && e.touches.length === 1 && !document.getElementById('sheet').firstChild ? { x: t.clientX, y: t.clientY, side } : null; }, { passive: true });
  document.addEventListener('touchend', (e) => { const a = sw; sw = null; if (!a || !K.bridge) return; const t = e.changedTouches[0], dx = t.clientX - a.x, dy = Math.abs(t.clientY - a.y);
    if (a.x < 28 && dx > 64 && dx > dy * 1.5) K.close(); else if (!a.side && dx < -80 && -dx > dy * 2) K.bridge.pieces(); }, { passive: true });
  let scrollMem = {};
  function render() {
    const hash = location.hash.replace('#', ''), id = hash.startsWith('doss-') ? hash.slice(5) : null;
    const key = id || 'q'; scrollMem.cur && (scrollMem[scrollMem.cur] = window.scrollY);
    if (id && K.items[id]) renderDoss(id); else if (HOST) app().replaceChildren(); else renderQueue();   // in the app every page belongs to a capsule: there is no queue screen
    scrollMem.cur = key; if (scrollMem[key] != null && scrollMem.last === key) window.scrollTo(0, scrollMem[key]); else window.scrollTo(0, 0);
    scrollMem.last = key;
    document.title = id && K.items[id] ? K.items[id].meta.title + ' · Future queue' : 'Future queue';
  }
  K.boot = () => { window.addEventListener('hashchange', () => { scrollMem.last = null; render(); }); K.onChange(() => { if (!document.getElementById('sheet').firstChild) render(); }); render(); connect(); };
})();
