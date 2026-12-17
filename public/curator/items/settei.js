/* Inspiration · Settei. Flavour: an animation model sheet. Night palette, registration marks, numbered cels, a tint dial. */
Kit.register({
  meta: {
    id: 'settei', title: 'Settei', category: 'inspiration', version: 1, status: 'proposed',
    horizon: { kind: 'someday', value: 'Someday' }, by: 'curator',
    origin: 'Future › Settei (visual board, 19 saved images, no notes)',
    theme: { '--bg': '#1B1F2E', '--card': '#252B3F', '--ink': '#F1EBDD', '--mute': '#C3B89F', '--line': '#3A4260', '--accent': '#E0A67E', '--soft': '#2F3752', '--on': '#1B1F2E',
      '--serif': '"Shippori Mincho", Georgia, serif', '--sans': '"Zen Kaku Gothic New", system-ui, sans-serif' },
  },
  flavour: `
.it-settei{color-scheme:dark;position:relative}
.it-settei .glyph{position:absolute;right:6px;top:96px;font:800 120px/1 "Shippori Mincho",serif;color:var(--soft);pointer-events:none;user-select:none;letter-spacing:-.05em}
.it-settei .blk{border:1px solid var(--line);background:var(--card);position:relative}
.it-settei .blk::before,.it-settei .blk::after{content:"";position:absolute;width:14px;height:14px;border:1.5px solid var(--accent);opacity:.8}
.it-settei .blk::before{left:-1px;top:-1px;border-right:0;border-bottom:0;border-top-left-radius:20px}
.it-settei .blk::after{right:-1px;bottom:-1px;border-left:0;border-top:0;border-bottom-right-radius:20px}
.it-settei .slot{background:var(--soft);color:var(--mute);font:500 12px "DM Mono",monospace;letter-spacing:.1em;position:relative}
.it-settei .slot::after{content:"";position:absolute;inset:8px;border:1px dashed var(--line);border-radius:8px;pointer-events:none}
.it-settei .cut{font:500 12px "DM Mono",monospace;color:var(--accent);letter-spacing:.1em;min-width:34px}
.it-settei .dial{display:flex;gap:8px}
.it-settei .dial button{flex:1;min-height:56px;border-radius:14px;border:1.5px solid var(--line);background:transparent;color:var(--ink);font-weight:500;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}
.it-settei .dial button[aria-pressed=true]{border-color:var(--accent)}
.it-settei .dial i{width:26px;height:12px;border-radius:6px;display:block}
.it-settei .btn.pri{background:var(--accent);color:var(--on);border-color:var(--accent)}
.it-settei .chip.on{background:var(--accent);border-color:var(--accent);color:var(--on)}
`,
  render(root, { id, K }) {
    const h = K.h, m = K.items[id].meta;
    const TINTS = {
      Night: { '--bg': '#1B1F2E', '--card': '#252B3F', '--soft': '#2F3752', '--line': '#3A4260', '--accent': '#E0A67E' },
      Dusk: { '--bg': '#261F36', '--card': '#31294A', '--soft': '#3B3159', '--line': '#4A3F70', '--accent': '#F0A0A8' },
      'Red hour': { '--bg': '#2A1318', '--card': '#3A1B22', '--soft': '#4A2530', '--line': '#6A3340', '--accent': '#FF7A6B' },
    };
    const tint = K.getState(id, 'tint', 'Night');
    setTimeout(() => { const s = document.querySelector('.screen'); if (s) Object.entries(TINTS[tint] || TINTS.Night).forEach(([k, v]) => s.style.setProperty(k, v)); }, 0);

    root.append(
      h('div', { class: 'glyph', 'aria-hidden': 'true' }, '設定'),
      h('div', { class: 'stack', style: { gap: '10px', paddingTop: '8px', position: 'relative' } },
        h('div', { class: 'eyebrow' }, 'Inspiration · 19 saved images'),
        h('h1', { class: 't', style: { fontSize: '56px', fontWeight: 800 } }, m.title),
        K.c.chips(['Visuals', 'No dates'])),

      K.c.section('Cels', [
        K.c.slots(['CEL 01', 'CEL 02', 'CEL 03', 'CEL 04', 'CEL 05', 'CEL 06'], ['3 / 4', '4 / 3', '4 / 3', '3 / 4', '1 / 1', '3 / 4']),
        h('div', { class: 'hint' }, '13 more in the board. Images appear here when the next run copies them in.')], { by: 'curator', v: 1 }),

      K.c.section('Colour key', [
        K.c.pending('Waiting for the image read'),
        h('div', { class: 'sw' }, ['A', 'B', 'C', 'D', 'E'].map((k) => h('button', { type: 'button', disabled: true, style: { opacity: .6 } }, h('i', { style: { background: 'var(--soft)' } }), 'Key ' + k)))], { by: 'curator', v: 1 }),

      K.c.section('Tint', [h('div', { class: 'dial' }, Object.keys(TINTS).map((k) =>
        h('button', { type: 'button', 'aria-pressed': String(k === tint), onClick: () => K.setState(id, 'tint', k) }, h('i', { style: { background: TINTS[k]['--accent'] } }), k)))], { by: 'curator', v: 1 }),

      K.c.section('Pairs with', [h('div', {}, [
        ['01', '10 posters on Japanese architecture, picture book style', 'Saved Dec 12 from X. Said to save as refs for a graphic project.'],
        ['02', 'Wings design', 'Your star rectangle titles and PR-day stars.'],
        ['03', 'New project vibes', 'Same Visuals folder.'],
        ['04', 'Marshadow, Gholdengo', 'Same Visuals folder.'],
      ].map(([c, t, w]) => h('div', { class: 'li', style: { flexDirection: 'row', gap: '12px', alignItems: 'baseline' } }, h('span', { class: 'cut' }, c), h('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px' } }, h('b', {}, t), h('span', {}, w)))))],
        { by: 'curator · your saves', v: 1 }),

      K.c.section('What are these for?', [K.c.options(id, 'for', ['Wings look', 'Poster', 'New project', 'Just the feeling'])], { by: 'curator', v: 1 }),

      K.c.section('Sources', [K.c.sources([
        { title: '10 posters on Japanese architecture, picture book style', site: 'x.com · @avikshithrao', url: 'https://x.com/avikshithrao/status/2131419797909131762', state: 'read', note: 'text and 4 photos saved in the app' },
        { title: 'Your 19 saved images', site: 'Future › Settei', state: 'blocked', note: 'not read yet' },
      ])], { by: 'curator', v: 1 }),
    );
  },
});
