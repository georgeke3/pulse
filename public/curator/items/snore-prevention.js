/* Plan · Snore prevention. Flavour: night sky, a moon strip for the first nights with the device. */
Kit.register({
  meta: {
    id: 'snore-prevention', title: 'Snore prevention', category: 'plan', version: 3, status: 'revised',
    horizon: { kind: 'date', value: '2026-12-29' }, by: 'curator', item: '1d3fc1a6-88ae-46ca-89bd-b37643115eae',
    gist: 'Mandibular device, nasal notes, and what the evidence actually says. First week runs Dec 23 to 29; tracker inside.',
    thumb: 'https://tmj.dentist/wp-content/uploads/2026/10/oral-appliance-sleep-apnea-mandibular-advancement-device.jpg',
    origin: 'Future › Kat Proactivity › snore prevention (4 notes; mandibular advancement device dated Dec 23)',
    theme: { '--bg': '#1A2036', '--card': '#232B47', '--ink': '#EEF0F7', '--mute': '#AEB6CF', '--line': '#37406A', '--accent': '#E8C77A', '--soft': '#2D3658', '--on': '#1A2036',
      '--serif': '"Newsreader", Georgia, serif', '--sans': '"Inter", system-ui, sans-serif' },
  },
  flavour: `
.it-snore-prevention{color-scheme:dark}
.it-snore-prevention .moons{display:grid;grid-template-columns:repeat(7,1fr);gap:5px}
.it-snore-prevention .moon{min-height:52px;border-radius:10px;border:1px solid var(--line);background:var(--soft);color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;font:600 10.5px/1 Inter,sans-serif;padding:4px 2px}
.it-snore-prevention .moon svg{width:18px;height:18px}
.it-snore-prevention .moon[aria-pressed=true]{border-color:var(--accent);background:#3A3F63}
.it-snore-prevention .when{font:600 22px/1.15 Newsreader,serif;color:var(--accent)}
.it-snore-prevention .li{display:grid;gap:2px;padding:8px 0}
`,
  render(root, { id, K }) {
    const h = K.h, m = K.items[id].meta;
    const MARK = ['—', 'quiet', 'ok', 'rough'];
    const nights = K.getState(id, 'nights', {});
    const marked = [1, 2, 3, 4, 5, 6, 7].filter((i) => (nights['n' + i] || 0) > 0).length;
    const days = Math.ceil((new Date('2026-12-23T00:00:00') - new Date(new Date().toDateString())) / 864e5);
    const night = 1 - days;
    const when = days > 0 ? days + ' day' + (days > 1 ? 's' : '') + ' to Dec 23'
      : days === 0 ? 'Dec 23: night 1 tonight'
      : night <= 7 ? 'Night ' + night + ' of 7 since Dec 23' + (marked === 7 ? ' · first week marked' : '')
      : 'First week since Dec 23 is past' + (marked === 7 ? ' · all seven marked' : ' · ' + marked + ' of 7 marked');
    const moon = (lvl) => h('svg', { viewBox: '0 0 24 24', fill: lvl ? 'var(--accent)' : 'none', stroke: 'var(--accent)', 'stroke-width': 1.5, opacity: lvl ? 1 : .5 }, h('path', { d: 'M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z' }));
    const cycle = (n) => { const cur = nights[n] || 0, next = (cur + 1) % 4; K.setState(id, 'nights', Object.assign({}, nights, { [n]: next })); };
    root.append(
      h('div', { class: 'stack', style: { gap: '6px', paddingTop: '6px' } },
        h('div', { class: 'eyebrow' }, 'Plan · Kat Proactivity · checked Dec 24, 2026'),
        h('h1', { class: 't' }, m.title),
        h('div', { class: 'when' }, when),
        h('div', { class: 'hint' }, 'General information, not a diagnosis. The fork that matters is snoring alone vs apnea; red flags below.')),

      K.c.section('Tl;dr', [
        K.c.takeaways('A mandibular advancement device holds the lower jaw and tongue forward to open the back of the throat. Dentist-fitted and adjustable is the version with evidence behind it; first nights are not the final fit.', [
          { text: 'Guideline-backed for primary snoring in adults who want treatment, and the most common oral appliance for mild to moderate sleep apnea. CPAP opens the airway more; this is the tolerable alternative, not the stronger one.', src: 'AASM/AADSM guideline, Cleveland Clinic (both read)' },
          { text: 'Custom beat generic boil-and-bite 60% to 31% in the classic trial, mostly because the generic fell out overnight. A later trial of an adjustable heat-moulded device matched custom at two months, with more side effects. Adjustable and stays in are the features that matter.', src: 'Vanderveken 2008 vs Pépin 2019 (read). Shown side by side, not merged.' },
          { text: 'Ontario clinics publish roughly $1,500–3,000 for a custom appliance including fittings, ready in about 2–3 weeks. Ontario ADP does not cover oral appliances for apnea; private plans sometimes pay part, usually with a sleep-study diagnosis. Check the plan; no HCSA claim verified.', src: 'Ontario clinic pages and ontario.ca (read, Dec 2026)' },
          { text: 'Long-term cost is your bite: over about 11 years, overbite shrank about 2.3 mm on average and changes kept progressing. That is why dentist follow-up is part of the deal, not an extra.', src: 'Pliska 2014, UBC (read)' },
        ]),
        K.c.fig({ src: 'https://tmj.dentist/wp-content/uploads/2026/10/oral-appliance-sleep-apnea-mandibular-advancement-device.jpg', alt: 'Dentist-fitted mandibular advancement device on a dental model', cap: 'A dentist-fitted device on a model: two clear trays, linked so the lower jaw is held forward.', href: 'https://tmj.dentist/', credit: 'Source page' }),
        K.c.figs([
          { src: 'https://www.soundsleephealth.com/wp-content/uploads/2020/04/1894352-1.jpg', alt: 'Two-piece mandibular advancement device', cap: 'The device itself: separate upper and lower trays, joined at the sides.', href: 'https://www.soundsleephealth.com/1894352-1/', credit: 'Source page' },
          { src: 'https://somnishop.com/wp-content/uploads/sites/4/2020/01/schnarschiene-snorflex-oben-626x626.png', alt: 'One-piece boil-and-bite mouthpiece', cap: 'Boil-and-bite: one heat-moulded piece, fitted at home. Bulkier, and the fixed kind is the weak version.', href: 'https://somnishop.com/shop/schnarchschienen/alle-schnarchschienen/snorflex/', credit: 'Source page' },
        ]),
      ], { by: 'curator · deep research Dec 20, 2026', v: 3 }),

      K.c.section('Get assessed first if any of these fit', [
        h('div', {}, [
          'Breathing stops and starts in sleep, or gasping, choking, snorting noises.',
          'Daytime sleepiness, trouble staying awake, poor concentration, morning headaches, waking with a dry mouth.',
          'Snoring with a big impact on either of your sleep, or lifestyle changes not helping.',
        ].map((t) => h('div', { class: 'li' }, h('span', {}, t)))),
        h('div', { class: 'hint' }, 'A mouthpiece can quiet the noise while pauses continue, so these mean doctor and possibly a sleep test before self-treating. Dentists screen and fit; they do not diagnose apnea.'),
      ], { by: 'NHS, Mayo Clinic (read)', v: 3 }),

      K.c.section('Your four notes, checked', [
        h('table', { class: 'tbl' }, h('tbody', {},
          h('tr', {}, h('th', {}, 'Note'), h('th', {}, 'What sources say')),
          h('tr', {}, h('td', {}, 'Nose saline spray'), h('td', {}, 'Keep. Low-risk daily option for dryness and mucus; Mayo suggests saline spray for a dry nose. (read)')),
          h('tr', {}, h('td', {}, 'Dryness needs saline or Vaseline'), h('td', {}, 'Saline is the sourced half. Mayo advises against habitual petrolatum inside the nostrils: rarely, aspirated fat-based material over months can cause lipoid pneumonia. Swap: saline, humidifier, or a water-soluble lubricant used sparingly. (read)')),
          h('tr', {}, h('td', {}, 'Mucus needs a decongestant'), h('td', {}, 'Narrower than the note: decongestant spray works in minutes but is a few-days bridge. Canadian labelling says max 3 days; UK guidance says 5–7. In Ontario, follow the Canadian label. Rebound congestion is the risk. Ask a pharmacist first, especially with blood pressure, heart, thyroid, glaucoma or prostate issues. (read)')),
          h('tr', {}, h('td', {}, 'Blocked nose, longer run'), h('td', {}, 'Intranasal steroid is the slow option for an inflamed nose: days to about two weeks to full effect, usable long-term. Occasional dryness or nosebleeds. (read)')),
          h('tr', {}, h('td', {}, 'Mandibular device, Dec 23'), h('td', {}, 'See tl;dr. Adjustment runs over several weeks under the dentist; early jaw soreness, extra saliva or dry mouth usually settle.')),
        )),
        h('div', { class: 'hint' }, 'Also sourced, unglamorous: side-sleeping helps if it is worse on your back; alcohol close to bedtime and sedatives relax throat muscles (prescribed ones are a doctor conversation, not a stop-on-your-own); weight and not smoking are on both NHS and Mayo lists.'),
      ], { by: 'Mayo, NHS, Canadian product info (read)', v: 3 }),

      K.c.section('The first nights', [
        h('div', { class: 'moons' }, Array.from({ length: 7 }, (_, i) => { const n = 'n' + (i + 1), lvl = nights[n] || 0;
          return h('button', { class: 'moon', type: 'button', 'aria-pressed': String(lvl > 0), 'aria-label': 'Night ' + (i + 1) + ', ' + MARK[lvl], onClick: () => cycle(n) }, moon(lvl), (i + 1) + ' ' + MARK[lvl]); })),
        h('div', { class: 'hint' }, marked === 7
          ? 'First week marked. Take these seven to the dentist, with how long morning jaw soreness lasts and whether it stayed in all night.'
          : 'Tap each morning, not at bedtime: quiet, ok or rough. Rough is data for the dentist, not failure. Change one variable at a time during titration weeks so the marks mean something.'),
        h('div', { class: 'hint' }, 'Fitting is titration, not one setting: gradual adjustments to balance effect against tooth and jaw side effects, and comfort is what keeps it in all night. A repeat sleep test may be needed to confirm it is working. (ResMed, device maker, read Dec 24, 2026)'),
        h('div', { class: 'hint' }, 'Stop-and-ask signals (curator suggestion): one painful or loose tooth, jaw pain lasting through the day, locking or clicking, or a bite still wrong hours after removal. Call the fitting dentist rather than advancing further.'),
      ], { by: 'curator · tracker kept from v1, ResMed read Dec 24, 2026', v: 3 }),

      K.c.section('Open questions', [K.c.questions(id, [
        { key: 'who', q: 'Who is fitting it?', options: ['Dentist', 'Boil-and-bite from a shop', 'Not sure'] },
        { key: 'kat', q: 'What would help Kat most about this?', why: 'The capsule sits under Kat Proactivity, so I assume it is about her sleep.' },
      ])], { by: 'curator', v: 3 }),

      K.c.section('Keep reading', [K.c.sources([
        { title: 'Snoring: when to see a doctor', site: 'nhs.uk', url: 'https://www.nhs.uk/symptoms/snoring/', state: 'read' },
        { title: 'Oral appliance therapy for sleep apnea', site: 'my.clevelandclinic.org', url: 'https://my.clevelandclinic.org/health/treatments/21129-oral-appliance-therapy-for-sleep-apnea', state: 'read' },
        { title: 'AASM/AADSM guideline: oral appliances (Ramar 2015)', site: 'pubmed.ncbi.nlm.nih.gov', url: 'https://pubmed.ncbi.nlm.nih.gov/26094920/', state: 'read', note: 'abstract' },
        { title: 'Custom vs thermoplastic trial (Vanderveken 2008)', site: 'pubmed.ncbi.nlm.nih.gov', url: 'https://pubmed.ncbi.nlm.nih.gov/17673699/', state: 'read', note: 'abstract, 60% vs 31%' },
        { title: 'Adjustable heat-moulded vs custom (Pépin 2019)', site: 'thorax.bmj.com', url: 'https://thorax.bmj.com/content/early/2019/05/03/thoraxjnl-2018-212726?versioned=true', state: 'read', note: 'abstract; industry-funded' },
        { title: 'Bite changes over 11 years (Pliska 2014)', site: 'pubmed.ncbi.nlm.nih.gov', url: 'https://pubmed.ncbi.nlm.nih.gov/25325593/', state: 'read', note: 'abstract' },
        { title: 'Oral appliances for sleep apnea (patient sheet)', site: 'thoracic.org', url: 'https://www.thoracic.org/patients/patient-resources/resources/oral-appliances-sleep-apnea.pdf', state: 'read' },
        { title: 'Petroleum jelly: safe for a dry nose?', site: 'mayoclinic.org', url: 'https://www.mayoclinic.org/diseases-conditions/pneumonia/expert-answers/petroleum-jelly/faq-20057784?p=1', state: 'read' },
        { title: 'Oxymetazoline nasal spray, Canadian product info', site: 'rexall.ca', url: 'https://www.rexall.ca/article/drug/view/id/5772', state: 'read', note: 'max 3 days' },
        { title: 'Ontario ADP: respiratory equipment', site: 'ontario.ca', url: 'https://www.ontario.ca/page/respiratory-equipment-and-supplies', state: 'read', note: 'oral appliances not covered' },
        { title: 'Oral appliance vs CPAP costs, Ontario', site: 'newmarketdentist.ca', url: 'https://www.newmarketdentist.ca/blog/sleep-apnea-oral-appliance-vs-cpap/', state: 'read', note: 'clinic page, Dec 2026' },
        { title: 'Mandibular advancement devices: how they work', site: 'resmed.com', url: 'https://www.resmed.com/en-us/sleep-health/blog/mandibular-advancement-device-sleep-apnea/', state: 'read', note: 'device maker, read Dec 24, 2026; CPAP still more effective, custom fit and titration' },
      ])], { by: 'research · Dec 20, 2026, ResMed read Dec 24, 2026', v: 3 }),
    );
  },
});
