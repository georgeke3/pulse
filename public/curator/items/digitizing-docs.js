/* Plan · Digitizing Docs. Flavour: a clerk's desk. Graph paper, mono numerals, a scanner sweep and a SCANNED stamp. */
Kit.register({
  meta: {
    id: 'digitizing-docs', title: 'Digitizing Docs', category: 'plan', version: 2, status: 'proposed',
    horizon: { kind: 'date', value: '2026-12-19' }, by: 'curator',
    origin: 'Future › Digitizing Docs (capsule, dated Dec 19, no notes inside)',
    theme: { '--bg': '#EFEFE6', '--card': '#FBFBF5', '--ink': '#1D2B2A', '--mute': '#4F5F5C', '--line': '#D3D8CC', '--accent': '#0F6B66', '--soft': '#D3E6E0', '--on': '#F4F8F4',
      '--serif': 'Fraunces, Georgia, serif', '--sans': '"DM Sans", system-ui, sans-serif' },
  },
  flavour: `
.it-digitizing-docs{background-image:linear-gradient(var(--line) 1px,transparent 1px),linear-gradient(90deg,var(--line) 1px,transparent 1px);background-size:24px 24px;background-position:-1px -1px}
.it-digitizing-docs .num{font:500 34px/1 "DM Mono",ui-monospace,monospace;font-variant-numeric:tabular-nums}
.it-digitizing-docs .pile{display:flex;flex-direction:column;justify-content:flex-end;gap:2px;height:84px;width:64px}
.it-digitizing-docs .pile i{display:block;height:3px;background:#fff;border:1px solid var(--line);border-radius:1px;box-shadow:0 1px 0 rgba(29,43,42,.25)}
.it-digitizing-docs .pile i:nth-child(3n){transform:translateX(2px) rotate(.8deg)}.it-digitizing-docs .pile i:nth-child(3n+1){transform:translateX(-2px) rotate(-.8deg)}
.it-digitizing-docs .px{display:grid;grid-template-columns:repeat(6,10px);gap:3px;align-content:end;height:84px;width:81px}
.it-digitizing-docs .px i{width:10px;height:10px;background:var(--accent);border-radius:2px}
.it-digitizing-docs .scan{position:relative;overflow:hidden}
.it-digitizing-docs .scan::after{content:"";position:absolute;left:0;right:0;height:3px;background:var(--accent);box-shadow:0 0 14px 4px rgba(15,107,102,.45);top:-6px;animation:sweep .7s ease-out 1}
@keyframes sweep{to{top:100%}}
.it-digitizing-docs .stamp{align-self:flex-start;border:3px solid var(--accent);color:var(--accent);font:700 20px "DM Mono",monospace;letter-spacing:.14em;padding:4px 14px;border-radius:6px;transform:rotate(-5deg)}
.it-digitizing-docs .keep td,.it-digitizing-docs .keep th{padding:10px 8px;text-align:left;border-top:1px solid var(--line);font-size:15px;vertical-align:top}
.it-digitizing-docs .keep th{font-weight:600}
.it-digitizing-docs .drawers{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}
.it-digitizing-docs .drawers button{min-height:68px;border:1.5px solid var(--line);border-radius:10px;background:#fff;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;padding:8px;text-align:left;font-size:12px;line-height:1.15;position:relative}
.it-digitizing-docs .drawers button::after{content:"";position:absolute;left:50%;top:7px;width:18px;height:4px;margin-left:-9px;border-radius:2px;background:var(--line)}
.it-digitizing-docs .drawers button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--on)}
.it-digitizing-docs .drawers button[aria-pressed=true]::after{background:var(--on)}
.it-digitizing-docs .drawers b{font:500 12px "DM Mono",monospace}
.it-digitizing-docs .path{white-space:pre-wrap;font:500 13px/1.5 "DM Mono",monospace;background:#fff;border:1px solid var(--line);border-radius:10px;padding:10px 12px;word-break:break-all}
.it-digitizing-docs .yrs{display:flex;gap:4px;align-items:flex-end;height:96px}
.it-digitizing-docs .yrs div{flex:1;border-radius:8px 8px 4px 4px;display:flex;align-items:flex-start;justify-content:center;font:500 11px "DM Mono",monospace;padding-top:6px}
.it-digitizing-docs .prompt{white-space:pre-wrap;font:400 13px/1.5 "DM Mono",monospace;background:#fff;border:1px solid var(--line);border-radius:10px;padding:12px}
`,
  render(root, { id, K }) {
    const h = K.h, m = K.items[id].meta;
    const steps = [
      { id: 's1', text: 'Sort the papers into the 12 drawers' },
      { id: 's2', text: 'Photograph a batch, flat and in good light' },
      { id: 's3', text: 'Feed the batch to the AI: it names, dates, sorts' },
      { id: 's4', text: 'File each in Drive: year, then drawer' },
      { id: 's5', text: 'Decide on originals, then roll the year' },
    ];
    const done = K.getState(id, 'done', []), n = done.length, total = steps.length;
    const days = K.daysTo(m.horizon.value);
    const CATS = [['01', 'Identity & legal'], ['02', 'Taxes'], ['03', 'Work & pay'], ['04', 'Banking & credit'], ['05', 'Insurance'], ['06', 'Home'], ['07', 'Vehicles'], ['08', 'Medical'], ['09', 'Mila & family'], ['10', 'Receipts & warranties'], ['11', 'Travel'], ['12', 'To scan']];
    const drawer = K.getState(id, 'drawer', '02'), cur = CATS.find((c) => c[0] === drawer) || CATS[1];
    const now = new Date(), y = now.getFullYear();
    const YRS = []; for (let yy = y - 7; yy <= y; yy++) { const gone = now > new Date(yy + 6, 11, 31, 23, 59, 59), inCab = yy >= y - 1;
      YRS.push({ y: yy, h: inCab ? 92 : gone ? 30 : 60, bg: inCab ? 'var(--accent)' : gone ? 'var(--line)' : 'var(--soft)', fg: inCab ? 'var(--on)' : 'var(--ink)' }); }
    const PROMPT = 'For each photo: say what the document is, who issued it, and its date. Give a filename as "YYYY-MM-DD Issuer Thing". Pick exactly one drawer: ' + CATS.map((c) => c[0] + ' ' + c[1]).join(', ') + '. Give the tax year it relates to if it is a tax document. If you are not sure of any of this, ask me before guessing.';

    root.append(
      h('div', { class: 'stack', style: { gap: '10px', paddingTop: '8px' } },
        h('div', { class: 'eyebrow' }, 'Plan · ' + K.horizonText(m.horizon)),
        h('h1', { class: 't', style: { fontFamily: 'var(--serif)' } }, m.title),
        K.c.chips([{ label: K.horizonText(m.horizon), date: true }, total + ' steps'])),

      K.c.section(null, [
        h('div', { style: { display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: '12px' } },
          h('div', { class: 'stack', style: { gap: '8px', alignItems: 'center' } },
            h('div', { class: 'pile', 'aria-hidden': 'true' }, Array.from({ length: (total - n) * 3 }, () => h('i'))),
            h('div', { class: 'num' }, String(total - n)), h('div', { class: 'eyebrow' }, 'Paper')),
          K.c.ring(n / total, { label: n + ' of ' + total + ' steps done' }),
          h('div', { class: 'stack', style: { gap: '8px', alignItems: 'center' } },
            h('div', { class: 'px', 'aria-hidden': 'true' }, Array.from({ length: n * 4 }, () => h('i'))),
            h('div', { class: 'num' }, String(n)), h('div', { class: 'eyebrow' }, 'Files'))),
        n === total ? h('div', { class: 'stamp' }, 'SCANNED') : null,
      ]),

      K.c.section('Days left', [K.c.dayStrip('2026-12-16', m.horizon.value),
        h('div', { class: 'hint' }, days > 0 ? days + ' ' + (days === 1 ? 'day' : 'days') + ' to go' : days === 0 ? 'Due today' : 'Past the date')], { by: 'curator', v: 1 }),

      K.c.section('Steps', [h('div', {}, steps.map((s) => {
        const on = done.includes(s.id);
        return h('button', { class: 'row' + (on ? ' done' : ''), type: 'button', 'aria-pressed': String(on), onClick: (e) => {
          const next = on ? done.filter((x) => x !== s.id) : done.concat(s.id);
          if (!on) { e.currentTarget.classList.add('scan'); setTimeout(() => K.setState(id, 'done', next), 520); } else K.setState(id, 'done', next);
        } }, h('span', { class: 'ck' }, K.ico.check()), h('span', { class: 'rt' }, s.text));
      })), h('div', { class: 'hint' }, 'Suggested by the curator. Edit by giving feedback.')], { by: 'curator', v: 1 }),

      K.c.section('The cabinet', [
        h('div', { class: 'drawers' }, CATS.map(([n, t]) => h('button', { type: 'button', 'aria-pressed': String(drawer === n), onClick: () => K.setState(id, 'drawer', n) }, h('b', {}, n), t))),
        h('div', { class: 'stack', style: { gap: '8px' } },
          h('div', { class: 'eyebrow' }, 'Drawer ' + drawer + ' · ' + cur[1]),
          h('div', { class: 'path' }, 'Paper: partition ' + drawer + '\nDrive: ' + y + '/' + drawer + ' ' + cur[1] + '/' + y + '-03-14 CRA Notice of Assessment.pdf')),
        h('p', { class: 'p' }, 'The 12 partitions are drawers by topic, never by year. Years live one level up in Drive and as boxes on the shelf, so the cabinet looks the same in 2030 as it does now.'),
      ], { by: 'curator · suggestion', v: 2 }),

      K.c.section('Photo to file', [
        h('p', { class: 'p' }, 'One prompt does the thinking. Paste it with a batch of photos; it returns the filename and the drawer for each, and asks when it is unsure.'),
        h('div', { class: 'prompt' }, PROMPT),
        h('button', { class: 'btn pri', type: 'button', onClick: (e) => { try { navigator.clipboard.writeText(PROMPT).then(() => K.toast('Prompt copied')); } catch (x) { K.toast('Select the text to copy'); } } }, 'Copy prompt'),
      ], { by: 'curator · suggestion', v: 2 }),

      K.c.section('Years', [
        h('div', { class: 'yrs' }, YRS.map((r) => h('div', { style: { height: r.h + 'px', background: r.bg, color: r.fg } }, String(r.y).slice(2)))),
        h('div', { class: 'stack', style: { gap: '6px' } }, [['var(--accent)', 'Cabinet: this year and last'], ['var(--soft)', 'Archive box: kept inside the CRA window'], ['var(--line)', 'Past the six-year window: free to let go']].map(([c, t]) =>
          h('div', { style: { display: 'flex', gap: '10px', alignItems: 'center' } }, h('i', { style: { width: '14px', height: '14px', borderRadius: '4px', background: c, flex: 'none' } }), h('span', { class: 'p' }, t)))),
        h('p', { class: 'p' }, 'Each January, last-but-one year leaves the cabinet into one labelled box. After the window the box goes, and the Drive copy stays. The six-year rule is from the CRA snippet below; check it for exceptions before you shred anything that is not tax support.'),
      ], { by: 'curator · CRA rule + my suggestion', v: 2 }),

      K.c.section('Originals', [K.c.options(id, 'originals', ['Keep paper', 'Shred after scan', 'Decide per pile'], { multi: false })], { by: 'curator', v: 1 }),

      K.c.section('How long to keep it', [
        h('table', { class: 'keep', style: { borderCollapse: 'collapse', width: '100%' } },
          h('tbody', {},
            h('tr', {}, h('th', {}, 'Tax return support'), h('td', {}, 'Six years from the end of the tax year it relates to')),
            h('tr', {}, h('th', {}, 'A scan instead of paper'), h('td', {}, 'Accepted if readable and not editable; one source is a third party, check the CRA page'))
          )),
        K.c.sources([
          { title: 'How long should you keep your income tax records?', site: 'canada.ca', url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/long-should-you-keep-your-income-tax-records.html', state: 'snippet' },
          { title: 'Keeping Records (RC188)', site: 'canada.ca', url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc188/keeping-records', state: 'snippet' },
          { title: 'Keep a scanned version of the T183', site: 'quickbooks.intuit.com', note: 'third party', url: 'https://quickbooks.intuit.com/ca/resources/pro-taxes/submit-taxpayer-signed-t183', state: 'snippet' },
        ]),
      ], { by: 'curator · web search', v: 1 }),

      K.c.section('Open questions', [K.c.questions(id, [
        { key: 'cabinet', q: 'What is in the 12 partitions today?', why: 'If they already have labels, I will fit the drawers to yours instead of mine.' },
        { key: 'where', q: 'Where should the scans live?', options: ['Google Drive', 'iCloud', 'Somewhere else'] },
        { key: 'paper', q: 'Is there anything that has to stay on paper?', why: 'Birth and marriage certificates are the usual ones. I would not shred those, but that is my habit, not a source.' },
      ])], { by: 'curator', v: 2 }),
    );
  },
});
