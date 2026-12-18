/* Plan · Snore prevention. Flavour: night sky, a moon strip for the first nights with the device. */
Kit.register({
  meta: {
    id: 'snore-prevention', title: 'Snore prevention', category: 'plan', version: 1, status: 'proposed',
    horizon: { kind: 'date', value: '2026-12-23' }, by: 'curator', item: '1d3fc1a6-88ae-46ca-89bd-b37643115eae',
    origin: 'Future › Kat Proactivity › snore prevention (4 notes; mandibular advancement device dated Dec 23)',
    theme: { '--bg': '#1A2036', '--card': '#232B47', '--ink': '#EEF0F7', '--mute': '#AEB6CF', '--line': '#37406A', '--accent': '#E8C77A', '--soft': '#2D3658', '--on': '#1A2036',
      '--serif': '"Newsreader", Georgia, serif', '--sans': '"Inter", system-ui, sans-serif' },
  },
  flavour: `
.it-snore-prevention{color-scheme:dark}
.it-snore-prevention .moons{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}
.it-snore-prevention .moon{min-height:64px;border-radius:12px;border:1px solid var(--line);background:var(--soft);color:var(--ink);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;font:600 11px/1 Inter,sans-serif}
.it-snore-prevention .moon svg{width:22px;height:22px}
.it-snore-prevention .moon[aria-pressed=true]{border-color:var(--accent);background:#3A3F63}
.it-snore-prevention .when{font:600 34px/1 Newsreader,serif;color:var(--accent)}
.it-snore-prevention .li{display:grid;gap:2px;padding:10px 0}
`,
  render(root, { id, K }) {
    const h = K.h, m = K.items[id].meta;
    const MARK = ['—', 'quiet', 'ok', 'rough'];
    const nights = K.getState(id, 'nights', {});
    const days = Math.ceil((new Date('2026-12-23T00:00:00') - new Date(new Date().toDateString())) / 864e5);
    const moon = (lvl) => h('svg', { viewBox: '0 0 24 24', fill: lvl ? 'var(--accent)' : 'none', stroke: 'var(--accent)', 'stroke-width': 1.5, opacity: lvl ? 1 : .5 }, h('path', { d: 'M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z' }));
    const cycle = (n) => { const cur = nights[n] || 0, next = (cur + 1) % 4; K.setState(id, 'nights', Object.assign({}, nights, { [n]: next })); };

    root.append(
      h('div', { class: 'stack', style: { gap: '8px', paddingTop: '8px' } },
        h('div', { class: 'eyebrow' }, 'Plan · Kat Proactivity · 4 notes'),
        h('h1', { class: 't' }, m.title),
        h('div', { class: 'when' }, days > 0 ? days + ' day' + (days > 1 ? 's' : '') + ' to Dec 23' : days === 0 ? 'Today' : 'Dec 23 has passed')),

      K.c.section('Your four notes', [
        h('div', {}, [
          ['Nose saline spray', 'For dryness.'],
          ['Dryness needs saline or Vaseline', 'Your words.'],
          ['Mucus needs a decongestant', 'Kept as your note. Ask a pharmacist which kind and for how long before you use one.'],
          ['Mandibular advancement device', 'Dated Dec 23.'],
        ].map(([a, b]) => h('div', { class: 'li', style: { borderTop: '1px solid var(--line)' } }, h('b', {}, a), h('span', { class: 'hint' }, b)))),
      ], { by: 'curator · your notes', v: 1 }),

      K.c.section('Tl;dr on the device', [K.c.takeaways('A mandibular advancement device holds the lower jaw forward to keep the airway open, and a dentist fitted one beats a generic one.', [
        { text: 'It is the most common oral appliance for sleep apnea and works by pulling the lower jaw forward.', src: 'Cleveland Clinic (snippet)' },
        { text: 'The dentist adjusts it over several weeks, so the first nights are not the final fit.', src: 'American Thoracic Society (snippet)' },
        { text: 'The ATS says cheaper generic ones usually do not work, and can crowd the tongue and make things worse.', src: 'American Thoracic Society (snippet)' },
        { text: 'The sources I found are about sleep apnea, not only snoring. My suggestion: ask the dentist whether snoring this loud is worth a sleep test.', src: 'curator · suggestion' },
      ])], { by: 'curator · from 2 sources', v: 1 }),

      K.c.section('The first nights', [
        h('div', { class: 'moons' }, Array.from({ length: 7 }, (_, i) => { const n = 'n' + (i + 1), lvl = nights[n] || 0;
          return h('button', { class: 'moon', type: 'button', 'aria-pressed': String(lvl > 0), 'aria-label': 'Night ' + (i + 1) + ', ' + MARK[lvl], onClick: () => cycle(n) }, moon(lvl), (i + 1) + ' ' + MARK[lvl]); })),
        h('div', { class: 'hint' }, 'Tap a night to mark it quiet, ok or rough. Tell the dentist what the first week looked like.'),
      ], { by: 'curator', v: 1 }),

      K.c.section('Open questions', [K.c.questions(id, [
        { key: 'who', q: 'Who is fitting it?', options: ['Dentist', 'Boil-and-bite from a shop', 'Not sure'] },
        { key: 'kat', q: 'What would help Kat most about this?', why: 'The capsule sits under Kat Proactivity, so I assume it is about her sleep.' },
      ])], { by: 'curator', v: 1 }),

      K.c.section('Keep reading', [K.c.sources([
        { title: 'Oral appliance therapy for sleep apnea', site: 'my.clevelandclinic.org', url: 'https://my.clevelandclinic.org/health/treatments/21129-oral-appliance-therapy-for-sleep-apnea', state: 'snippet' },
        { title: 'Oral appliances for sleep apnea (patient sheet)', site: 'thoracic.org', url: 'https://www.thoracic.org/patients/patient-resources/resources/oral-appliances-sleep-apnea.pdf', state: 'snippet' },
        { title: 'Mandibular advancement devices: how they work', site: 'resmed.com', url: 'https://www.resmed.com/en-us/sleep-health/blog/mandibular-advancement-device-sleep-apnea/', state: 'snippet', note: 'device maker' },
      ])], { by: 'research · web search', v: 1 }),
    );
  },
});
