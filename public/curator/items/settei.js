/* Inspiration · Settei. Flavour: an animation model sheet. Night palette, registration marks, numbered cels, a tint dial. */
Kit.register({
  meta: {
    id: 'settei', title: 'Settei', category: 'inspiration', version: 4, status: 'revised',
    horizon: { kind: 'someday', value: 'Someday' }, by: 'curator',
    gist: '19 saved model-sheet images, still unread. Sources read Dec 23, 2026; unblock reading them.',
    origin: 'Future › Settei (visual board, 19 saved images, no notes)',
    theme: { '--bg': '#1B1F2E', '--card': '#252B3F', '--ink': '#F1EBDD', '--mute': '#C3B89F', '--line': '#3A4260', '--accent': '#E0A67E', '--soft': '#2F3752', '--on': '#1B1F2E',
      '--serif': '"Shippori Mincho", Georgia, serif', '--sans': '"Zen Kaku Gothic New", system-ui, sans-serif' },
  },
  flavour: `
.it-settei{color-scheme:dark;position:relative}
.it-settei .glyph{position:absolute;right:6px;top:72px;font:800 84px/1 "Shippori Mincho",serif;color:var(--soft);pointer-events:none;user-select:none;letter-spacing:-.05em}
.it-settei .blk{border:1px solid var(--line);background:var(--card);position:relative}
.it-settei .blk::before,.it-settei .blk::after{content:"";position:absolute;width:14px;height:14px;border:1.5px solid var(--accent);opacity:.8}
.it-settei .blk::before{left:-1px;top:-1px;border-right:0;border-bottom:0;border-top-left-radius:20px}
.it-settei .blk::after{right:-1px;bottom:-1px;border-left:0;border-top:0;border-bottom-right-radius:20px}
.it-settei .slot{background:var(--soft);color:var(--mute);font:500 12px "DM Mono",monospace;letter-spacing:.1em;position:relative}
.it-settei .slot::after{content:"";position:absolute;inset:8px;border:1px dashed var(--line);border-radius:8px;pointer-events:none}
.it-settei .cut{font:500 12px "DM Mono",monospace;color:var(--accent);letter-spacing:.1em;min-width:34px}
.it-settei .dial{display:flex;gap:8px}
.it-settei .dial button{flex:1;min-height:46px;border-radius:14px;border:1.5px solid var(--line);background:transparent;color:var(--ink);font-weight:500;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}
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
        h('div', { class: 'eyebrow' }, 'Inspiration · 19 saved images, unread'),
        h('h1', { class: 't', style: { fontSize: '34px', fontWeight: 800 } }, m.title),
        K.c.chips(['Visuals', 'No dates'])),

      K.c.section('What I can and cannot see', [
        h('p', { class: 'p' }, 'I cannot open your 19 images, so I will not guess at what is in them or pull a palette from them. Everything on this page comes from text: your notes, your other saves and the web.'),
        K.c.pending('Images stay unread until you choose a way below'),
        K.c.options(id, 'unblock', ['Let the curator read the board', 'I will describe it by voice', 'Keep it as a feeling'], { multi: false }),
        h('div', { class: 'hint' }, 'The first needs a small read-only step I would build and you would approve. It would also unlock image reading for every other item.'),
      ], { by: 'curator', v: 2 }),

      K.c.section('Why a settei', [
        K.c.takeaways('A settei is the model sheet a production keeps so a character looks the same in every scene.', [
          { text: 'It records front, side and back views, usual expressions and poses, colours and key details on one page, so anyone can draw the character right, including you in six months.', src: 'Adobe (read Dec 23, 2026)' },
          { text: 'A drawing that matches is on model; one that drifts is off model. The sheet matters more as a project grows and more hands draw it.', src: 'Adobe and Wikipedia (both read Dec 23, 2026)' },
          { text: 'In anime production the settei is drawn at the start, after the character designer iterates to a settled design: blueprints for each character and important object, then templates the animators draw from. Storyboards and layouts are separate steps, not part of the sheet.', src: 'Atrium, Decoding Anime Production (read Dec 23, 2026)' },
          { text: 'A complete sheet can hold a turnaround, height line-up, expression sheet, poses, colour palette, detail callouts and a shape breakdown, but Adobe is clear you rarely need every part on one page.', src: 'Adobe (read Dec 23, 2026)' },
          { text: 'My read: your board is a mood reference, and your Wings stars are the nearest thing you have to a settei. A one-page Wings sheet (shapes, colours, type, states) would make that look repeatable. Say if you want it as a plan.', src: 'curator · suggestion' },
        ]),
      ], { by: 'curator · sources read Dec 23, 2026', v: 4 }),

      K.c.section('Tint', [h('div', { class: 'dial' }, Object.keys(TINTS).map((k) =>
        h('button', { type: 'button', 'aria-pressed': String(k === tint), onClick: () => K.setState(id, 'tint', k) }, h('i', { style: { background: TINTS[k]['--accent'] } }), k)))], { by: 'curator', v: 1 }),

      K.c.section('Pairs with', [h('div', {}, [
        ['01', '10 posters on Japanese architecture, picture book style', 'Saved Dec 12 from X. Said to save as refs for a graphic project.'],
        ['02', 'Wings design', 'Your star rectangle titles and PR-day stars.'],
        ['03', 'New project vibes', 'Same Visuals folder.'],
        ['04', 'Marshadow, Gholdengo', 'Same Visuals folder.'],
      ].map(([c, t, w]) => h('div', { class: 'li', style: { flexDirection: 'row', gap: '12px', alignItems: 'baseline' } }, h('span', { class: 'cut' }, c), h('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px' } }, h('b', {}, t), h('span', {}, w)))))],
        { by: 'curator · your saves', v: 1 }),

      K.c.section('Open questions', [K.c.questions(id, [
        { key: 'for', q: 'What are these for?', options: ['Wings look', 'Poster', 'New project', 'Just the feeling'] },
        { key: 'which', q: 'Which two or three of the 19 matter most, and why?', why: 'Even a line each gives me something real to build on.' },
      ])], { by: 'curator', v: 2 }),

      K.c.section('Sources', [K.c.sources([
        { title: '10 posters on Japanese architecture, picture book style', site: 'x.com · @avikshithrao', url: 'https://x.com/avikshithrao/status/2131419797909131762', state: 'read', note: 'text and 4 photos saved in the app' },
        { title: 'What is a character design sheet?', site: 'adobe.com', url: 'https://www.adobe.com/uk/products/firefly/discover/character-design-sheet.html', state: 'read', note: 'read Dec 23, 2026' },
        { title: 'Model sheet', site: 'wikipedia.org', url: 'https://en.wikipedia.org/wiki/Model_sheets', state: 'read', note: 'read Dec 23, 2026; link fixed to the plural article title' },
        { title: 'Decoding anime production: settei, storyboards, layouts', site: 'atriumdotart.substack.com', url: 'https://atriumdotart.substack.com/p/decoding-anime-production', state: 'read', note: 'read Dec 23, 2026' },
        { title: 'Your 19 saved images', site: 'Future › Settei', state: 'blocked', note: 'not readable by the curator yet' },
      ])], { by: 'curator · checked Dec 23, 2026', v: 4 }),
    );
  },
});
