/* Want · Basketball hoop. Flavour: a hang tag on kraft stock, a price pad that sets what you see in store against what others charge. */
Kit.register({
  meta: {
    id: 'basketball-hoop', title: 'Basketball hoop', category: 'want', version: 2, status: 'proposed',
    horizon: { kind: 'someday', value: 'Someday' }, by: 'curator', item: '30c7d530-7977-4c38-a204-487a35744569',
    origin: 'Future › Inbox (costco.ca link: Lifetime Powerlift 54"); now in the Vert capsule with a voice note about the backyard',
    theme: { '--bg': '#EFE6D3', '--card': '#F8F2E4', '--ink': '#2A2418', '--mute': '#6B604B', '--line': '#D3C6A8', '--accent': '#B4452B', '--soft': '#E4D8BC', '--on': '#F8F2E4',
      '--serif': 'Lora, Georgia, serif', '--sans': 'Inter, system-ui, sans-serif' },
  },
  flavour: `
.it-basketball-hoop .tag-card{position:relative;background:var(--card);border:1px solid var(--line);border-radius:10px 10px 10px 10px;padding:22px 18px 18px;margin-top:6px}
.it-basketball-hoop .tag-card::before{content:"";position:absolute;left:50%;top:9px;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:var(--bg);border:1px solid var(--line)}
.it-basketball-hoop .model{font:600 11px/1 ui-monospace,Menlo,monospace;letter-spacing:.08em;color:var(--mute);text-transform:uppercase}
.it-basketball-hoop .pad{display:flex;align-items:center;gap:8px;margin-top:10px}
.it-basketball-hoop .pad input{flex:1;min-height:52px;font:600 28px ui-monospace,Menlo,monospace;color:var(--accent);background:transparent;border:0;border-bottom:2px dashed var(--accent);outline:none;padding:0 4px;width:100%}
.it-basketball-hoop .pad span{font:600 28px ui-monospace,Menlo,monospace;color:var(--accent)}
.it-basketball-hoop .row{display:grid;grid-template-columns:1fr auto;gap:4px 12px;padding:12px 0;border-top:1px solid var(--line)}
.it-basketball-hoop .row .n{font:600 15px/1.25 Lora,serif}
.it-basketball-hoop .row .s{font-size:12.5px;color:var(--mute)}
.it-basketball-hoop .row .p{font:600 16px ui-monospace,Menlo,monospace;text-align:right}
.it-basketball-hoop .row .bar{grid-column:1/3;height:6px;border-radius:3px;background:var(--soft);overflow:hidden}
.it-basketball-hoop .row .bar i{display:block;height:100%;background:var(--accent);border-radius:3px;transition:width .5s cubic-bezier(.2,.8,.2,1)}
.it-basketball-hoop .row.you .n{color:var(--accent)}
.it-basketball-hoop .verdict{font:400 17px/1.4 Lora,serif;margin:12px 0 0}
`,
  render(root, { id, K }) {
    const h = K.h, m = K.items[id].meta;
    const COMPS = [
      { n: 'Spalding Momentous EZ Assembly, 54" acrylic', s: 'Canadian Tire · portable · was $999.99', p: 799.99 },
      { n: 'Lifetime in-ground adjustable, 54"', s: 'Canadian Tire · clearance · was $1,099.99 · in-ground, not portable', p: 769.93 },
      { n: 'Lifetime XL portable, 54" acrylic (90487)', s: 'Rona · online only · delivery included', p: 1040 },
      { n: 'Lifetime Mammoth, 54" bolt-down', s: 'Canadian Tire · bolt-down or in-ground', p: 1449.99 },
    ];
    const raw = K.getState(id, 'seen', '');
    const seen = parseFloat(String(raw).replace(/[^0-9.]/g, ''));
    const rows = COMPS.concat(isFinite(seen) && seen > 0 ? [{ n: 'Costco, what you saw', s: 'Powerlift 54" · 91156', p: seen, you: true }] : []).sort((a, b) => a.p - b.p);
    const max = Math.max(...rows.map((r) => r.p));
    const cheaper = rows.filter((r) => !r.you && r.p < seen).length;
    const verdict = !(seen > 0) ? 'Type the price you see at Costco and it lands among the others.'
      : cheaper === 0 ? 'Lowest of the ones I found. Check it is the same kind of backboard before you call it a deal.'
      : 'Cheaper elsewhere: ' + cheaper + ' of the ' + COMPS.length + ' I found. Those are not all the same hoop, so compare the backboard first.';

    const input = h('input', { type: 'text', inputmode: 'decimal', placeholder: '0', value: String(raw), 'aria-label': 'Price you saw', onInput: (e) => K.setState(id, 'seen', e.target.value) });

    root.append(
      h('div', { class: 'stack', style: { gap: '8px', paddingTop: '8px' } },
        h('div', { class: 'eyebrow' }, 'Want · basketball · saved from costco.ca'),
        h('h1', { class: 't' }, m.title),
        h('div', { class: 'tag' }, 'Lifetime Powerlift 54" · model 91156')),

      K.c.section('Your note, and what I found', [
        K.c.takeaways('You want this for low-rim jump sessions in the backyard, around 9\'9" to 9\'10", ideally $300 to $400 on a spring sale, and you are in no rush.', [
          { text: 'Rim height is not the problem. Lifetime Powerlift systems adjust from 7.5 to 10 ft in infinite steps, so 9\'9" is a setting, not a special rim.', src: 'Lifetime and retailer pages, snippets' },
          { text: 'Price is the real gap. The 54" models I found in Canada start near $770; US listings for the same family run from about $420 to $530 USD. $300 to $400 CAD likely means a smaller backboard or a good sale.', src: 'retailer pages, snippets' },
          { text: 'My read: the ground matters more than the hoop. A slope and a rug in the landing zone are what make or break proper sessions, so solve that before buying. Waiting through winter costs you nothing.', src: 'curator · suggestion' },
        ]),
      ], { by: 'curator · your voice note, web search', v: 2 }),

      K.c.section('Backyard check', [K.c.options(id, 'yard', ['Ground is level where it would go', 'Rug and clutter moved out of the landing zone', 'Clear space on every side to land', 'Base can be filled and stay put'], { multi: true })], { by: 'curator · suggestion', v: 2 }),

      K.c.section('The one you saved', [
        h('div', { class: 'tag-card' },
          h('div', { class: 'model' }, 'Costco item 1600442 · model 91156'),
          h('p', { class: 'p', style: { marginTop: '10px' } }, '54" steel-framed shatterproof backboard with a padded frame, Powerlift height adjustment, a 3-piece steel pole, an extra-large portable base and a Slam-It rim.'),
          h('div', { class: 'model', style: { marginTop: '12px' } }, 'Price you saw'),
          h('div', { class: 'pad' }, h('span', {}, '$'), input)),
        h('div', { class: 'hint' }, 'Costco\'s page did not show a price to me, and listed the warehouse as unavailable. Everything below is what other shops charge.'),
      ], { by: 'curator · from the product page snippet', v: 1 }),

      K.c.section('Against the others', [
        h('div', {}, rows.map((r) => h('div', { class: 'row' + (r.you ? ' you' : '') },
          h('div', {}, h('div', { class: 'n' }, r.n), h('div', { class: 's' }, r.s)),
          h('div', { class: 'p' }, '$' + r.p.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })),
          h('div', { class: 'bar' }, h('i', { style: { width: Math.round((r.p / max) * 100) + '%' } }))))),
        h('p', { class: 'verdict' }, verdict),
      ], { by: 'research · retailer pages (snippets, CAD)', v: 1 }),

      K.c.section('What to check before buying', [
        h('div', {}, [
          ['Backboard', 'The Costco model is a shatterproof backboard, not tempered glass. Costco.ca also lists a tempered glass 54" bolt-down (model 90568), which is a different kind of hoop: fixed, not portable.'],
          ['Portable or fixed', 'Portable bases are filled with water or sand and can shift under hard play. Bolt-down and in-ground are steadier and cost more.'],
          ['Where it lives', 'A driveway, a pad, or the basement: this decides everything else. I do not know yet.'],
        ].map(([a, b]) => h('div', { class: 'li', style: { borderTop: '1px solid var(--line)' } }, h('b', {}, a), h('span', {}, b)))),
      ], { by: 'curator · suggestion', v: 1 }),

      K.c.section('Open questions', [K.c.questions(id, [
        { key: 'where', q: 'Is the backyard still the plan, and can the slope be dealt with?', options: ['Backyard, level it', 'Backyard as is', 'Driveway', 'Not sure'] },
        { key: 'budget', q: 'Is $300 to $400 firm, or would you go higher for the right hoop?', why: 'Sets which of these are worth watching.' },
        { key: 'deal', q: 'Want me to watch for a deal, or just compare?', options: ['Watch for deals', 'Compare only'] },
      ])], { by: 'curator', v: 1 }),

      K.c.section('Keep reading', [K.c.sources([
        { title: 'Lifetime adjustable in-ground 54", 7.5 to 10 ft Power Lift', site: 'target.com', url: 'https://target.com/p/lifetime-adjustable-in-ground-54-34-basketball-hoop/-/A-90000074', state: 'snippet' },
        { title: 'Lifetime Powerlift 54" Basketball System', site: 'costco.ca', url: 'https://www.costco.ca/p/-/lifetime-powerlift-54-basketball-system/100830034', state: 'snippet' },
        { title: 'Lifetime Powerlift 54", same model 91156', site: 'bestbuy.ca', url: 'https://www.bestbuy.ca/en-CA/product/lifetime-powerlift-54-basketball-system/20194634', state: 'snippet' },
        { title: 'Spalding Momentous EZ Assembly 54"', site: 'canadiantire.ca', url: 'https://www.canadiantire.ca/en/pdp/spalding-momentous-ez-assembly-acrylic-portable-basketball-system-54-in-1841180p.html', state: 'snippet' },
        { title: 'Lifetime XL portable 54" acrylic', site: 'rona.ca', url: 'https://rona.ca/en/product/lifetime-xl-portable-basketball-hoop-with-54-in-acrylic-backboard-90487-331021688', state: 'snippet' },
        { title: 'Lifetime crank-adjust bolt-down, tempered glass 54"', site: 'costco.ca', url: 'https://www.costco.ca/p/-/lifetime-crank-adjust-bolt-down-basketball-net-54-inch-tempered-glass/4000448147', state: 'snippet' },
      ])], { by: 'research · web search', v: 1 }),
    );
  },
});
