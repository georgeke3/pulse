/* Want · Basketball hoop. Flavour: a hang tag on kraft stock, a price pad that sets what you see in store against what others charge. */
Kit.register({
  meta: {
    id: 'basketball-hoop', title: 'Basketball hoop', category: 'want', version: 3, status: 'revised',
    horizon: { kind: 'someday', value: 'Spring sale watch' }, by: 'curator', item: '30c7d530-7977-4c38-a204-487a35744569',
    gist: 'Low-rim backyard hoop at 9\'9"–9\'10". Is $300–400 CAD real for a 54" portable? Prices checked Dec 20, 2026.',
    thumb: 'img/basketball-hoop/lifetime-powerlift-54-91156-costco.jpg',
    origin: 'Future › Inbox (costco.ca link: Lifetime Powerlift 54"); now in the Vert capsule with a voice note about the backyard',
    theme: { '--bg': '#EFE6D3', '--card': '#F8F2E4', '--ink': '#2A2418', '--mute': '#6B604B', '--line': '#D3C6A8', '--accent': '#B4452B', '--soft': '#E4D8BC', '--on': '#F8F2E4',
      '--serif': 'Lora, Georgia, serif', '--sans': 'Inter, system-ui, sans-serif' },
  },
  flavour: `
.it-basketball-hoop .tag-card{position:relative;background:var(--card);border:1px solid var(--line);border-radius:10px;padding:16px 14px 14px;margin-top:4px}
.it-basketball-hoop .tag-card::before{content:"";position:absolute;left:50%;top:7px;width:10px;height:10px;margin-left:-5px;border-radius:50%;background:var(--bg);border:1px solid var(--line)}
.it-basketball-hoop .model{font:600 11px/1 ui-monospace,Menlo,monospace;letter-spacing:.08em;color:var(--mute);text-transform:uppercase}
.it-basketball-hoop .pad{display:flex;align-items:center;gap:8px;margin-top:8px}
.it-basketball-hoop .pad input{flex:1;min-height:44px;font:600 22px ui-monospace,Menlo,monospace;color:var(--accent);background:transparent;border:0;border-bottom:2px dashed var(--accent);outline:none;padding:0 4px;width:100%}
.it-basketball-hoop .pad span{font:600 22px ui-monospace,Menlo,monospace;color:var(--accent)}
.it-basketball-hoop .row{display:grid;grid-template-columns:1fr auto;gap:3px 12px;padding:9px 0;border-top:1px solid var(--line);min-height:0}
.it-basketball-hoop .row .n{font:600 14px/1.25 Lora,serif}
.it-basketball-hoop .row .s{font-size:12px;color:var(--mute)}
.it-basketball-hoop .row .p{font:600 14.5px ui-monospace,Menlo,monospace;text-align:right}
.it-basketball-hoop .row .bar{grid-column:1/3;height:5px;border-radius:3px;background:var(--soft);overflow:hidden}
.it-basketball-hoop .row .bar i{display:block;height:100%;background:var(--accent);border-radius:3px;transition:width .5s cubic-bezier(.2,.8,.2,1)}
.it-basketball-hoop .row.you .n{color:var(--accent)}
.it-basketball-hoop .verdict{font:400 15px/1.45 Lora,serif;margin:10px 0 0}
`,
  render(root, { id, K }) {
    const h = K.h, m = K.items[id].meta;
    const COMPS = [
      { n: 'Lifetime Powerlift 54" (91156), the one you saved', s: 'Costco.ca · portable · shipping included · out of stock online when read', p: 569.99 },
      { n: 'Spalding Hercules 54" polycarbonate', s: 'Canadian Tire · portable · snippet only, page would not open', p: 729.99 },
      { n: 'Lifetime Powerlift 54" (91156), same model', s: 'Best Buy Marketplace · snippet; opened page showed no price', p: 811.86 },
      { n: 'Spalding Momentous EZ Assembly 54" acrylic', s: 'Canadian Tire · portable · snippet only (old page said $799.99, that looks stale)', p: 999.99 },
      { n: 'Lifetime XL 54" acrylic (90487)', s: 'Rona · portable · delivery included · read Dec 20 (old page said $1,040, stale)', p: 1240 },
      { n: 'Lifetime Mammoth 54" bolt-down glass', s: 'Canadian Tire · fixed, not portable · snippet', p: 1449.99 },
    ];
    const raw = K.getState(id, 'seen', '');
    const seen = parseFloat(String(raw).replace(/[^0-9.]/g, ''));
    const rows = COMPS.concat(isFinite(seen) && seen > 0 ? [{ n: 'Costco, what you saw', s: 'Powerlift 54" · 91156', p: seen, you: true }] : []).sort((a, b) => a.p - b.p);
    const max = Math.max(...rows.map((r) => r.p));
    const cheaper = rows.filter((r) => !r.you && r.p < seen).length;
    const verdict = !(seen > 0) ? 'Type a warehouse price if you see one. Online it read $569.99 delivered on Dec 20, 2026, but out of stock.'
      : cheaper === 0 ? 'Lowest of the ones checked Dec 20. At $399.97 or under, buy it; that price has happened in a warehouse.'
      : 'Cheaper elsewhere on Dec 20 checks: ' + cheaper + ' of ' + COMPS.length + '. Compare the backboard and the adjustment before calling it a deal.';
    const input = h('input', { type: 'text', inputmode: 'decimal', placeholder: '0', value: String(raw), 'aria-label': 'Price you saw', onInput: (e) => K.setState(id, 'seen', e.target.value) });
    root.append(
      h('div', { class: 'stack', style: { gap: '6px', paddingTop: '6px' } },
        h('div', { class: 'eyebrow' }, 'Want · basketball · checked Dec 20, 2026'),
        h('h1', { class: 't' }, m.title),
        h('div', { class: 'tag' }, 'Lifetime Powerlift 54" · model 91156 · verdict: wait')),
      K.c.section('Verdict: wait, and reset the budget', [
        K.c.takeaways('Right kind of hoop for 9\'9"–9\'10", wrong budget for new. Costco is the floor at $569.99 and it was out of stock online. Winter costs you nothing; watch Costco into spring.', [
          { text: 'Height works exactly. Power Lift adjusts 7.5–10 ft in infinite increments, so 9\'9" and 9\'10" are settings, not steps. Measure rim to ground with a tape; slope changes the real height.', src: 'Lifetime Q&A for 91156 (read)' },
          { text: '$300–400 CAD new does not buy a new 54" Lifetime or Spalding in Canada. It buys a 44" marketplace hoop (often 6-inch steps that cannot hit 9\'9"), a clearance find, or used.', src: 'Prices below, checked Dec 20, 2026' },
          { text: 'Landing is the real risk, not the rim. A portable base sits in your landing zone, overhang is unpublished, no pole pad in the box, and the rim is Slam-It, not Slam-It Pro, whatever retailer copy says. Do not hang on it.', src: 'Lifetime manufacturer answers (read); product photo below' },
          { text: 'My triggers: Costco 91156 at $449.99 or less is a strong buy, $399.97 in a warehouse is buy-now (seen June 2026). Used 54" in the GTA at $200 or less, inspected, also works.', src: 'curator · suggestion, from clearance and used snippets' },
        ]),
        K.c.fig({ src: 'img/basketball-hoop/lifetime-powerlift-54-91156-costco.jpg', alt: 'Lifetime Powerlift 54 inch portable hoop, front view', cap: 'The saved one, 91156. See how little room there is between rim, pole and base: that base is where your feet land.', href: 'https://www.costco.ca/p/-/lifetime-powerlift-54-basketball-system/100830034', credit: 'Costco.ca' }),
      ], { by: 'curator · deep research Dec 20, 2026', v: 3 }),
      K.c.section('Prices, Dec 20, 2026 (CAD, before tax)', [
        h('div', {}, rows.map((r) => h('div', { class: 'row' + (r.you ? ' you' : '') },
          h('div', {}, h('div', { class: 'n' }, r.n), h('div', { class: 's' }, r.s)),
          h('div', { class: 'p' }, '$' + r.p.toLocaleString('en-CA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })),
          h('div', { class: 'bar' }, h('i', { style: { width: Math.round((r.p / max) * 100) + '%' } }))))),
        h('p', { class: 'verdict' }, verdict),
        h('div', { class: 'hint' }, 'Read = page opened Dec 20. Snippet = search text only; Canadian Tire and Sport Chek pages opened blank, Walmart hit an identity wall, so their prices are not live-confirmed. Costco availability disagreed with itself: opened page said out of stock, snippets the same week said in stock.'),
        h('div', { class: 'tag-card' }, h('div', { class: 'model' }, 'Costco item 1600442 · model 91156 · price you saw'), h('div', { class: 'pad' }, h('span', {}, '$'), input)),
      ], { by: 'research · retailer pages, read vs snippet marked', v: 3 }),
      K.c.section('What $300–400 actually buys', [
        h('table', { class: 'tbl' }, h('tbody', {},
          h('tr', {}, h('th', {}, 'Route'), h('th', {}, 'Dec 20 evidence'), h('th', {}, 'Catch')),
          h('tr', {}, h('td', {}, '44" marketplace'), h('td', {}, '$193–255 snippets, Walmart.ca / Best Buy Marketplace'), h('td', {}, 'Stepped heights can miss 9\'9"; light bases; short warranties')),
          h('tr', {}, h('td', {}, 'Clearance'), h('td', {}, 'Costco warehouse $399.97, June 2026 snippet; liquidation $346–350, out of stock'), h('td', {}, 'Luck and timing, not a plan')),
          h('tr', {}, h('td', {}, 'Used, GTA'), h('td', {}, 'Kijiji snippets: Markham Lifetime $125–150; Toronto $35–150'), h('td', {}, 'Inspect base, rim, rust; needs a truck. Facebook Marketplace was not checked')),
          h('tr', {}, h('td', {}, 'Fixed instead'), h('td', {}, 'Costco bolt-down glass 54" (90568) $599.99–899.99, stale snippets, out of stock'), h('td', {}, 'Footing and anchors; Ontario frost depth not yet researched')),
        )),
        K.c.figs([
          { src: 'img/basketball-hoop/spalding-momentous-54.jpg', alt: 'Spalding Momentous 54 inch portable hoop on a driveway', cap: 'Spalding Momentous 54" acrylic, the Canadian Tire alternative. Much pricier in Dec 2026 snippets.', href: 'https://www.bellevasstore.com/spalding-momentous-ez-assembly-portable-adjustable-outdoor-basketball-hoop-assembles-in-30-minutes-or-less-2/', credit: 'Source page' },
          { src: 'img/basketball-hoop/lifetime-54-driveway-base.jpg', alt: 'Lifetime 54 inch portable hoop on a residential driveway', cap: 'Same-family Lifetime 54" in a driveway (sibling 71524, not the exact 91156): base footprint against the rim.', href: 'https://www.competitiveedgeproducts.com/lifetime-71524-54-in-portable-basketball-hoop', credit: 'Source page' },
        ]),
      ], { by: 'research · Dec 20, 2026', v: 3 }),
      K.c.section('Backyard check', [
        K.c.options(id, 'yard', ['Ground is level where it would go', 'Rug and clutter moved out of the landing zone', 'Clear space on every side to land', 'Base can be filled and stay put'], { multi: true }),
        h('div', { class: 'hint' }, 'Level hard surface, nothing where feet land, pole pad bought separately. Fill with sand from day one: sources disagree on water and antifreeze in a Canadian winter, and sand cannot leak away unnoticed. A sand base barely moves later, so pick the spot first. Lower it and take the net off for winter.'),
      ], { by: 'curator · suggestion, winter sources disagree', v: 3 }),
      K.c.section('Watch list', [
        h('div', {}, [
          ['Costco.ca 91156', 'Restock at $569.99 only if budget flexes; $449.99 or less, buy; $399.97 warehouse, buy now.'],
          ['Costco.ca 90568 bolt-down', '$899.99 or less: reconsider fixed, if the spot is permanent.'],
          ['Canadian Tire 54"', '$549.99 or less on a spring sale, only with infinite adjustment.'],
          ['Used, Markham–GTA', '54" Lifetime or Spalding at $200 or less, inspected.'],
          ['Skip for now', 'Best Buy, Walmart, Sport Chek, Rona at Dec 20 prices; any 44" stepped hoop.'],
        ].map(([a, b]) => h('div', { class: 'li' }, h('b', {}, a), h('span', {}, b)))),
      ], { by: 'curator · suggestion', v: 3 }),
      K.c.section('Open questions', [K.c.questions(id, [
        { key: 'where', q: 'Is the backyard still the plan, and can the slope be dealt with?', options: ['Backyard, level it', 'Backyard as is', 'Driveway', 'Not sure'] },
        { key: 'budget', q: 'Is $300 to $400 firm, or would you go higher for the right hoop?', why: 'Costco floor is $569.99. Firm means used or clearance only.' },
        { key: 'deal', q: 'Want me to watch for a deal, or just compare?', options: ['Watch for deals', 'Compare only'] },
      ])], { by: 'curator', v: 3 }),
      K.c.section('Keep reading', [K.c.sources([
        { title: 'Lifetime Powerlift 54" (91156)', site: 'costco.ca', url: 'https://www.costco.ca/p/-/lifetime-powerlift-54-basketball-system/100830034', state: 'read', note: '$569.99, out of stock online, Dec 20' },
        { title: 'Lifetime 91156 specs and Q&A (rim, height)', site: 'lifetime.com', url: 'https://www.lifetime.com/lifetime-91156-basketball-54-inch-shatterproof-powerlift-xl-portable', state: 'read', note: 'Slam-It, not Pro' },
        { title: 'Lifetime XL 54" acrylic (90487)', site: 'rona.ca', url: 'https://www.rona.ca/en/product/lifetime-xl-portable-basketball-hoop-with-54-in-acrylic-backboard-90487-331021688', state: 'read', note: '$1,240, Dec 20' },
        { title: 'Lifetime Powerlift 54", same model', site: 'bestbuy.ca', url: 'https://www.bestbuy.ca/en-ca/product/lifetime-powerlift-54-basketball-system/20194637', state: 'snippet', note: 'page opened, price missing there' },
        { title: 'Spalding Momentous EZ Assembly 54"', site: 'canadiantire.ca', url: 'https://www.canadiantire.ca/en/pdp/spalding-momentous-ez-assembly-acrylic-portable-basketball-system-54-in-1841180p.html', state: 'blocked', note: 'blank template; price is snippet' },
        { title: 'Lifetime crank-adjust bolt-down glass 54" (90568)', site: 'costco.ca', url: 'https://www.costco.ca/p/-/lifetime---crank-adjust-bolt-down-basketball-net-54-inch-tempered-glass/4000448147', state: 'snippet', note: 'stale, out of stock' },
      ])], { by: 'research · Dec 20, 2026', v: 3 }),
    );
  },
});
