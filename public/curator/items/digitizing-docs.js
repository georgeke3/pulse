/* Plan · Digitizing Docs. Flavour: a clerk's desk. Graph paper, mono numerals, a scanner sweep and a SCANNED stamp. */
Kit.register({
  meta: {
    id: 'digitizing-docs', title: 'Digitizing Docs', category: 'plan', version: 1, status: 'proposed',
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
`,
  render(root, { id, K }) {
    const h = K.h, m = K.items[id].meta;
    const steps = [
      { id: 's1', text: 'Gather every paper into one pile' },
      { id: 's2', text: 'Scan in batches with the phone' },
      { id: 's3', text: 'Name each: date, then what it is' },
      { id: 's4', text: 'File into Drive folders by pile' },
      { id: 's5', text: 'Decide: keep originals or shred' },
    ];
    const done = K.getState(id, 'done', []), n = done.length, total = steps.length;
    const days = K.daysTo(m.horizon.value);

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

      K.c.section('Which piles?', [K.c.options(id, 'piles', ['Tax', 'Medical', 'Mila', 'House', 'Work', 'Other'])], { by: 'curator', v: 1 }),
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
    );
  },
});
