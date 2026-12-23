/* Pages made from chats. They hold personal details, so nothing of theirs lives in this (public) folder: each one is a private
   database row at path pages/<id> = {meta, blocks, off?} and this file only knows how to draw it. Text only, never HTML. */
(function () {
  const K = window.Kit, h = K.h, C = K.c;
  const https = (u) => typeof u === 'string' && u.startsWith('https://');
  const link = (u, t) => (https(u) ? h('a', { href: u, target: '_blank', rel: 'noopener' }, t) : t);
  const day = (iso) => new Date(iso + 'T00:00:00');
  const iso = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const md = (s) => day(s).toLocaleDateString('en', { month: 'short', day: 'numeric' });
  /* a picture that will not load takes its whole figure with it: no empty frames */
  const pic = (x) => { if (!https(x.src)) return null; const f = C.fig(x); f.querySelector('img').addEventListener('error', () => f.remove()); return f; };

  const B = {
    ticket: (b) => { const n = K.daysTo(b.date); return h('div', { class: 'tkt' },
      h('div', { class: 'tkt-r' }, h('div', {}, h('b', {}, b.from), h('span', {}, b.fromSub || '')), h('i', {}, '→'), h('div', {}, h('b', {}, b.to), h('span', {}, b.toSub || ''))),
      h('div', { class: 'tkt-n' }, h('b', {}, n > 0 ? String(n) : '✓'), h('span', {}, n > 0 ? (n === 1 ? 'day' : 'days') : 'off you go'))); },
    text: (b) => [b.lead ? h('p', { class: 'lead' }, b.lead) : null, (b.p || []).map((t) => h('p', { class: 'p' }, t))],
    said: (b) => h('p', { class: 'said' }, '“' + b.text + '”'),
    pics: (b) => h('div', { class: 'picrow' }, b.items.map(pic)),
    status: (b) => h('div', { class: 'stgrid' }, b.items.map((x) => h('div', { class: 'stp' + (b.done ? ' in' : '') }, h('b', {}, x.b), h('span', {}, x.s)))),
    dates: (b) => h('div', {}, b.items.map((x) => h('div', { class: 'dt' }, h('div', { class: 'dt-d' }, x.when), h('div', {}, h('b', {}, x.b), x.s ? h('span', {}, x.s) : null)))),
    calendar: (b) => {
      const s = day(b.from), e = day(b.to), at = (d) => b.marks.findIndex((m) => iso(d) >= m.from && iso(d) <= (m.to || m.from)), cells = [];
      for (let i = 0; i < s.getDay(); i++) cells.push(h('i', {}));
      for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) { const k = at(d); cells.push(h('div', { class: 'cd' + (k >= 0 ? ' t' + (b.marks[k].tone || 1) : '') }, String(d.getDate()))); }
      return [h('div', { class: 'cal' }, ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((x) => h('div', { class: 'cw' }, x)), cells),
        h('div', {}, b.marks.map((m) => h('div', { class: 'ck2' }, h('i', { class: 'cd t' + (m.tone || 1) }), h('div', {}, h('b', {}, m.b), h('span', {}, md(m.from) + (m.to ? ' to ' + md(m.to) : '') + (m.s ? ' · ' + m.s : ''))))))];
    },
    views: (b) => h('div', { class: 'vws' }, b.items.map((x) => h('div', { class: 'vw' }, h('div', { class: 'eyebrow' }, x.side), h('p', { class: 'vwc' }, x.claim), x.p ? h('p', { class: 'p' }, x.p) : null, x.src ? h('div', { class: 'hint' }, link(x.url, x.src)) : null))),
    list: (b) => h('div', {}, b.items.map((x) => h('div', { class: 'li' }, h('b', {}, x.b), x.s ? h('span', {}, x.s) : null))),
    reads: (b) => h('div', {}, b.items.filter((x) => https(x.url)).map((x) => h('a', { class: 'li', href: x.url, target: '_blank', rel: 'noopener' }, h('b', {}, x.title), h('span', {}, x.site + (x.why ? ' · ' + x.why : ''))))),
    questions: (b, id) => C.questions(id, b.items),
    sources: (b) => C.sources(b.items),
  };
  const BARE = { ticket: 1, pics: 1, said: 1, views: 1 };

  const THEME = { '--serif': 'Lora, Georgia, serif', '--sans': 'Inter, system-ui, sans-serif' };
  const seen = {};
  /* Called with every batch of rows from the app. Returns the ids that are new. */
  K.syncPages = (rows) => {
    const fresh = [];
    Object.entries(rows).forEach(([p, d]) => {
      if (!p.startsWith('pages/') || !d || !d.meta) return;
      const id = p.slice(6), key = JSON.stringify(d);
      if (seen[id] === key) return;
      seen[id] = key;
      if (d.off) { delete K.items[id]; K.order = K.order.filter((x) => x !== id); return; }
      const meta = Object.assign({ version: 1, status: 'proposed' }, d.meta, { id, theme: Object.assign({}, THEME, d.meta.theme) });
      const known = K.order.includes(id);
      K.items[id] = { meta, render(root) {
        root.append(h('div', { class: 'stack', style: { gap: '4px', paddingTop: '6px' } }, h('h1', { class: 't' }, meta.title), meta.gist ? h('div', { class: 'tag' }, meta.gist) : null));
        (d.blocks || []).forEach((b) => { const f = B[b.t]; if (f) root.append(BARE[b.t] && !b.title ? h('div', {}, f(b, id)) : C.section(b.title, f(b, id))); });
      } };
      if (!known) { K.order.unshift(id); fresh.push(id); }
    });
    return fresh;
  };
})();
