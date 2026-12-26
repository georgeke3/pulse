/* Want · Basketball hoop v5. Informative-first prototype (Dec 20, 2026 chat):
   verdict, adjustment comparison, shortlist, assembly, winter, disposal,
   sources, open questions, trigger/checkup. No feedback dock (meta.feedback false). */
Kit.register({
  meta: {
    id: 'basketball-hoop', title: 'Basketball hoop', category: 'want', version: 5, status: 'revised', feedback: false,
    horizon: { kind: 'someday', value: 'Adjustment first' }, by: 'curator', item: '30c7d530-7977-4c38-a204-487a35744569',
    gist: 'Low-rim dunking at 9\'9"–9\'10" on backyard pavers. Adjustment is the decision: only infinite mechanisms hit both heights.',
    thumb: 'img/basketball-hoop/lifetime-powerlift-54-91156-costco.jpg',
    origin: 'Future › Vert capsule, solidified in chat Dec 20, 2026: backyard interlocking, portable, water fill, price secondary',
    theme: { '--bg': '#EFE6D3', '--card': '#F8F2E4', '--ink': '#2A2418', '--mute': '#6B604B', '--line': '#D3C6A8', '--accent': '#B4452B', '--soft': '#E4D8BC', '--on': '#F8F2E4',
      '--serif': 'Lora, Georgia, serif', '--sans': 'Inter, system-ui, sans-serif' },
  },
  flavour: `
.it-basketball-hoop .nums{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.it-basketball-hoop .num{background:var(--soft);border-radius:12px;padding:10px 8px;text-align:center}
.it-basketball-hoop .num b{display:block;font:600 19px/1.1 Lora,serif;color:var(--accent)}
.it-basketball-hoop .num span{font-size:11px;line-height:1.3;color:var(--mute);display:block;margin-top:3px}
.it-basketball-hoop .rank{display:grid;grid-template-columns:26px minmax(0,1fr) auto;gap:4px 10px;padding:10px 0;border-top:1px solid var(--line);align-items:baseline}
.it-basketball-hoop .rank:first-of-type{border-top:0}
.it-basketball-hoop .rank .n{font:600 18px Lora,serif;color:var(--accent)}
.it-basketball-hoop .rank .t{font:600 14.5px/1.3 Lora,serif}
.it-basketball-hoop .rank .d{grid-column:2/4;font-size:13px;line-height:1.45;color:var(--mute)}
.it-basketball-hoop .rank .p{font:600 13px ui-monospace,Menlo,monospace;text-align:right;white-space:nowrap}
.it-basketball-hoop .tbl td.yes{color:#2F6B4F;font-weight:600}
.it-basketball-hoop .tbl td.no{color:var(--accent);font-weight:600}
`,
  render(root, { id, K }) {
    const h = K.h, m = K.items[id].meta;
    const num = (b, s) => h('div', { class: 'num' }, h('b', {}, b), h('span', {}, s));
    const rank = (n, t, p, d) => h('div', { class: 'rank' }, h('div', { class: 'n' }, n), h('div', { class: 't' }, t), h('div', { class: 'p' }, p), h('div', { class: 'd' }, d));
    root.append(
      h('div', { class: 'stack', style: { gap: '6px', paddingTop: '6px' } },
        h('div', { class: 'eyebrow' }, 'Want · basketball · solidified Dec 20, 2026'),
        h('h1', { class: 't' }, m.title),
        h('div', { class: 'tag' }, 'Low-rim dunking on backyard pavers. Adjustment first, price second.')),

      K.c.section('Verdict', [
        h('p', { class: 'lead' }, 'Buy the adjustment mechanism, not the backboard. Only infinite mechanisms can set 9\'9" and 9\'10" exactly, and that one fact eliminates most portables.'),
        h('div', { class: 'nums' },
          num('9\'9"–9\'10"', 'session rim height, regular ball, self-lobs'),
          num('Infinite only', '6" steps go 9\'6", then 10\''),
          num('$569.99', 'Costco floor, rechecked Dec 26, still out of stock online')),
        h('p', { class: 'p' }, 'First choice is still the Costco Lifetime Powerlift 54" (91156) when it restocks: one-hand squeeze, seconds to drop 2–3" and put it back, cheapest infinite option in Canada. If waiting is the annoying part, the Spalding Momentous crank at Canadian Tire is the buyable-today version: slower to adjust, but it holds exactly where you leave it and assembly is far easier. The Decathlon B500 Easy Box is the interesting middle at $599.99, pending an in-store crank test.'),
        K.c.fig({ src: 'img/basketball-hoop/lifetime-powerlift-54-91156-costco.jpg', alt: 'Lifetime Powerlift 54 inch portable hoop, front view', cap: 'The saved one, Lifetime Powerlift 54" (91156). Rim sits close over the base: that base is in the landing zone, pole pad is a separate buy.', href: 'https://www.costco.ca/p/-/lifetime-powerlift-54-basketball-system/100830034', credit: 'Costco.ca' }),
      ], { by: 'curator · chat Dec 20, 2026 + research', v: 4 }),

      K.c.section('Adjustment is the decision', [
        h('table', { class: 'tbl' }, h('tbody', {},
          h('tr', {}, h('th', {}, 'Mechanism'), h('th', {}, '9\'9" / 9\'10"'), h('th', {}, 'Session feel')),
          h('tr', {}, h('td', {}, 'Lifetime Power Lift'), h('td', { class: 'yes' }, 'Yes / Yes'), h('td', {}, 'Gas spring, one-hand squeeze. Seconds down and back up. Height re-found by eye, mark the pole.')),
          h('tr', {}, h('td', {}, 'Lifetime Pump Adjust'), h('td', { class: 'yes' }, 'Yes / Yes'), h('td', {}, 'Same gas-spring family, triggerless push/pull. Rona model, much pricier.')),
          h('tr', {}, h('td', {}, 'Spalding Momentous crank'), h('td', { class: 'yes' }, 'Yes / Yes'), h('td', {}, 'Detachable handle + pull pin. Tens of seconds, holds exactly, no creep.')),
          h('tr', {}, h('td', {}, 'Decathlon B500 crank'), h('td', {}, 'Probably'), h('td', {}, 'Crank 2.4–3.05 m, continuous travel not stated on the Canadian page. Test in store.')),
          h('tr', {}, h('td', {}, 'Speed Shift, Hercules, Silverback NXT, B700 Pro'), h('td', { class: 'no' }, 'No / No'), h('td', {}, '6" steps or preset heights. 9\'6" then 10\'. Out, whatever the structure.')),
        )),
        h('div', { class: 'hint' }, 'Tradeoff in one line: gas spring is fastest every session, crank is most repeatable. Gas springs are also the documented failure part, pin and handle complaints in Lifetime Q&A, a Rona owner whose hoop became near-immovable until Lifetime sent a free replacement spring. Action Grip is disputed, 3" steps in Lifetime\'s guide, 6" in dealer sources, so it never reliably does both heights.'),
      ], { by: 'research · Lifetime and Spalding guides read Dec 20', v: 4 }),

      K.c.section('Shortlist, Canada, rechecked Dec 26, 2026', [
        h('div', {},
          rank('1', 'Lifetime Powerlift 54" (91156), Costco', '$569.99',
            'Read Dec 26, still $569.99 CAD and out of stock online, no Boxing Day restock or drop. Infinite Power Lift, Slam-It rim (not Pro, whatever Costco copy says), 5-year warranty, hardest assembly of the three. Watch and pounce.'),
          rank('2', 'Spalding Momentous EZ 54", Canadian Tire', '$999.99',
            'Snippet only, Canadian Tire page still would not open live Dec 26 (cached copy Nov 29 showed $999.99 CAD), verify price and Markham stock in the app. Crank infinite 8–10 ft, Arena Slam breakaway, 18" offset, easiest assembly. 2022 recall was 2021–2022 units only, matters only if buying used.'),
          rank('3', 'Decathlon B500 Easy Box', '$599.99',
            'Read Dec 26, $599.99 CAD, in stock online. Crank 2.4–3.05 m, folds away in about a minute by Decathlon\'s claim, nice for winter. Board is 3 mm polycarbonate, ballast is six 15 L tanks (90 L total); rim quality still unverified. In-store test decides it.'),
          rank('4', 'Lifetime XL 54" (90487), Rona', '$1,240',
            'Read Dec 26, $1,240 CAD (save $11 until Dec 30, delivery included plus $2.99 fuel surcharge), not for immediate purchase but orderable, ships Dec 29 by the page. Same fast Pump Adjust, Slam-It Pro, acrylic board. More than double Costco for the same mechanism family. Only if gas-spring speed today beats waiting.'),
        ),
        K.c.figs([
          { src: 'img/basketball-hoop/spalding-momentous-54.jpg', alt: 'Spalding Momentous 54 inch portable hoop on a driveway', cap: 'Spalding Momentous 54" acrylic, the crank option. Easiest assembly, slower adjustment.', href: 'https://www.canadiantire.ca/en/pdp/spalding-momentous-ez-assembly-acrylic-portable-basketball-system-54-in-1841180p.html', credit: 'Canadian Tire' },
          { src: 'img/basketball-hoop/lifetime-54-driveway-base.jpg', alt: 'Lifetime 54 inch portable hoop on a residential driveway', cap: 'Same-family Lifetime 54" in a driveway (sibling 71524, not the exact 91156): base footprint against the rim.', href: 'https://www.competitiveedgeproducts.com/lifetime-71524-54-in-portable-basketball-hoop', credit: 'Source page' },
        ]),
        h('div', { class: 'hint' }, 'Prices CAD before tax, rechecked Dec 26, 2026 (Canadian Tire snippet only). Read means the page opened that day, snippet means search text only. Best Buy has the same 91156 around $811, never worth it against Costco. No readable Amazon.ca listing was found.'),
      ], { by: 'research · retailer pages rechecked Dec 26, 2026', v: 5 }),

      K.c.section('Assembly, honestly', [
        h('p', { class: 'p' }, 'Lifetime is an afternoon job. Two adults, pole sections seated by striking them on scrap wood, a step the manual says cannot be reversed. A Rona owner review of the sibling model took 4.5 hours mostly solo, with a bolt that did not fit its hole. Not a blocker, just do not plan a session the same morning.'),
        h('p', { class: 'p' }, 'Momentous is genuinely easier: main assembly arrives pre-integrated, owners commonly report about an hour, not the 30 minutes on the box. Still two adults for raising it upright, and the base gets filled before that step. Decathlon Box models fold and unfold in about a minute by claim, first assembly time is not stated.'),
      ], { by: 'research · manuals and owner reviews read', v: 4 }),

      K.c.section('Backyard setup and winter', [
        h('p', { class: 'p' }, 'Interlocking pavers, portable, left outside all winter, water fill. That plan is fine with eyes open. Manufacturers disagree on frozen bases, shown side by side: Lifetime says antifreeze is not necessary, the plastic flexes, leave headspace, then admits water may possibly crack the base. Goalrilla says about 75% water, 25% headspace. Spalding says do not let the water freeze, add non-toxic antifreeze, use sand, or empty it. Your Tarmak surviving winters is evidence for that base and fill level, not a guarantee for a different one.'),
        h('p', { class: 'p' }, 'Practical version: water while you are still deciding the exact spot, headspace left in the base, lower it for winter, net off, check fill level before spring sessions. Sand is heavier, never freezes or leaks away, and Lifetime frames it as the fill if you dunk a lot, but a sand base on pavers is effectively permanent and miserable to empty. Decide the spot first if sand ever happens.'),
        h('p', { class: 'p' }, 'Landing matters more than board material. Portable overhang is short, 18" class on the Momentous, unpublished on the 91156, so the base edge is the obstacle. Pole pad, clear landing zone, base fully filled, no hanging on the rim, breakaway rim is not a dunk rating. Backyard slopes down toward the back fence, mild; set rim height from the plant spot with a tape if you care about the exact inch.'),
      ], { by: 'research · manufacturer winter guidance, disagreement preserved', v: 4 }),

      K.c.section('Getting rid of the Tarmak', [
        h('p', { class: 'p' }, 'Yes, post it free or cheap for pickup, and cross-post Kijiji with the same copy. Free is fastest; $20–50 filters no-shows and you can waive it at the curb. No holds, exact address only to the confirmed picker, daylight driveway pickup.'),
        h('p', { class: 'p' }, 'Listing needs: model if you know it, height range, honest condition, cracks or rust disclosed, base drained before pickup, buyer brings a truck or SUV, two people and straps. Drain the water first, never move it ballasted. Decathlon Canada has no buyback to count on, returns are like-new only.'),
        h('p', { class: 'p' }, 'If nobody takes it: Markham picks up large metal items monthly by appointment at no charge, call 905.477.5530 and ask whether a dismantled hoop counts and how the plastic base and board are handled. Curbside Giveaway Days allow sports equipment, unclaimed items back in by 7 p.m. York Region depots take scrap metal free, garbage is charged.'),
      ], { by: 'research · Markham and York Region pages read Dec 20', v: 4 }),

      K.c.section('Open questions', [K.c.questions(id, [
        { key: 'tarmak', q: 'Which Tarmak model is the current hoop, and what condition is it in?', why: 'Decides listing copy and whether free, $20–50, or scrap is realistic.' },
        { key: 'adjustfeel', q: 'Squeeze-and-glide in seconds, or crank that holds the exact inch?', options: ['Fast squeeze', 'Exact crank', 'Either, right price wins'], why: 'This is the Costco vs Momentous vs B500 decision.' },
        { key: 'help', q: 'Second adult available for assembly afternoon?', options: ['Yes', 'Solo', 'Hire it out'], why: 'Lifetime assembly is the hard one; Momentous is easier either way.' },
        { key: 'listwhen', q: 'List the Tarmak before the new hoop arrives, or after?', options: ['Before', 'After', 'Keep both for now'] },
      ])], { by: 'curator · answers refine the next version', v: 4 }),

      K.c.section('Trigger and checkup', [
        h('div', {}, [
          ['Price trigger', 'Costco 91156 back in stock at $569.99, or any drop to $449.99 or less: ping George. Deal is nice, right mechanism matters more, so restock alone counts.'],
          ['Spring check', 'March 2027: re-check Costco, Canadian Tire Momentous and Decathlon B500 prices and stock before spring sales.'],
          ['Assembly checkup', 'After assembly: tape-measure rim at 9\'9" and 9\'10", mark the pole, photograph the landing zone.'],
          ['First-session checkup', 'After first low-rim session: adjustment feel, landing clearance, base movement on pavers. That answer decides water vs sand and pole pad urgency.'],
          ['Tarmak checkup', 'Seven days after listing: if no pickup, drop to free, then Markham metal pickup.'],
        ].map(([a, b]) => h('div', { class: 'li' }, h('b', {}, a), h('span', {}, b)))),
      ], { by: 'curator · watched by the daily job', v: 4 }),

      K.c.section('Sources', [K.c.sources([
        { title: 'Lifetime adjustment mechanisms guide', site: 'lifetime.com', url: 'https://www.lifetime.com/blog/post/basketball-adjustment-complete-guide', state: 'read', note: 'Power Lift infinite, Speed Shift 6" steps' },
        { title: 'Lifetime Powerlift 54" (91156)', site: 'costco.ca', url: 'https://www.costco.ca/p/-/lifetime-powerlift-54-basketball-system/100830034', state: 'read', note: '$569.99 CAD, out of stock online, read Dec 26' },
        { title: 'Spalding Momentous EZ 54"', site: 'canadiantire.ca', url: 'https://www.canadiantire.ca/en/pdp/spalding-momentous-ez-assembly-acrylic-portable-basketball-system-54-in-1841180p.html', state: 'blocked', note: '$999.99 CAD snippet only, live page blank Dec 26, cached Nov 29' },
        { title: 'Momentous manual M6E10E02', site: 'spalding.com', url: 'https://cdn.spalding.com/manuals/M6E10E02.pdf', state: 'read', note: 'crank, pull pin, 36 gal base' },
        { title: 'Decathlon B500 Easy Box', site: 'decathlon.ca', url: 'https://www.decathlon.ca/en/p/basketball-hoop-with-adjustable-fold-stand-b-500-easy-box/309357/m8551504', state: 'read', note: '$599.99 CAD in stock, read Dec 26; 3 mm polycarbonate board, 6 x 15 L tanks' },
        { title: 'Lifetime XL 54" (90487)', site: 'rona.ca', url: 'https://www.rona.ca/en/product/lifetime-xl-portable-basketball-hoop-with-54-in-acrylic-backboard-90487-331021688', state: 'read', note: '$1,240 CAD read Dec 26, save $11 until Dec 30, orderable not immediate' },
        { title: 'How to fill a portable base', site: 'lifetime.com', url: 'https://www.lifetime.com/customerservice/tipsandsolutionsdetail/183/how-to-fill-a-portable-basketball-base', state: 'read', note: 'antifreeze not necessary, headspace' },
        { title: 'Basketball hoop winterization', site: 'goalrilla.com', url: 'https://www.goalrilla.com/blogs/news/basketball-hoop-winterization-tips', state: 'read', note: 'about 75% water, lower for winter' },
        { title: 'Silverback NXT 54 portable', site: 'hoopsnorth.com', url: 'https://hoopsnorth.com/products/silverback-nxt-54-portable', state: 'read', note: 'best structure, 6" steps, fails 9\'9"' },
      ])], { by: 'research · Dec 20, prices rechecked Dec 26, 2026', v: 5 }),
    );
  },
});
