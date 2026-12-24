/* Plan · Basement reset. Flavour: a floor plan on blueprint paper, zones that fill as tasks are ticked. */
Kit.register({
  meta: {
    id: 'basement-reset', title: 'Basement reset', category: 'plan', version: 4, status: 'revised',
    horizon: { kind: 'someday', value: 'Before the platform build' }, by: 'curator',
    gist: 'Storage reset in task order, zones filling as you tick. Gym broke out into its own capsule Dec 24.', item: '49fea3e0-b4dd-4997-8010-9f6aa31b46f4',
    origin: 'Future › Work Optimization › Basement - gym & storage (9 notes and links, added Dec 16 to 17)',
    theme: { '--bg': '#E9EEF2', '--card': '#F6F9FB', '--ink': '#1B2A38', '--mute': '#51657A', '--line': '#C5D2DD', '--accent': '#C2552B', '--soft': '#D6E3EC', '--on': '#F6F9FB',
      '--serif': 'Fraunces, Georgia, serif', '--sans': '"DM Sans", system-ui, sans-serif' },
  },
  flavour: `
.it-basement-reset{background-image:linear-gradient(var(--line) 1px,transparent 1px),linear-gradient(90deg,var(--line) 1px,transparent 1px);background-size:28px 28px;background-position:-1px -1px}
.it-basement-reset .plan{display:grid;grid-template-columns:repeat(6,1fr);gap:6px}
.it-basement-reset .zone{min-height:50px;border:1.5px dashed var(--mute);border-radius:6px;padding:8px;font:600 12px/1.2 "DM Sans",sans-serif;display:flex;align-items:flex-end;transition:background .4s,border-color .4s,color .4s}
.it-basement-reset .zone.on{background:var(--soft);border:1.5px solid var(--accent);color:var(--accent)}
.it-basement-reset .row{display:flex;gap:12px;align-items:flex-start;min-height:44px;padding:8px 0;border-top:1px solid var(--line);text-align:left;width:100%;background:none;color:inherit;font:inherit}
.it-basement-reset .row .box{flex:none;width:24px;height:24px;border:1.5px solid var(--mute);border-radius:5px;display:grid;place-items:center;margin-top:1px}
.it-basement-reset .row.done .box{background:var(--accent);border-color:var(--accent);color:var(--on)}
.it-basement-reset .row.done .t{text-decoration:line-through;color:var(--mute)}
.it-basement-reset .row .s{font-size:12.5px;color:var(--mute)}
`,
  render(root, { id, K }) {
    const h = K.h, m = K.items[id].meta;
    const STEPS = [
      { id: 'clear', t: 'Clear the gym of garbage and tidy', s: 'From your notes: sets the stage for the platform build.', zone: 'Gym' },
      { id: 'toys', t: 'Toys into the gym closet', s: 'Your note on collectibles.', zone: 'Gym closet' },
      { id: 'storage', t: 'Storage reorg, luggage in the tire spot', s: 'Vacuum to use the tire space better, then sort what is left in the open.', zone: 'Storage' },
      { id: 'back', t: 'Obvious stuff back into storage', s: 'Do this before sorting the baby things, so the floor is clear.', zone: 'Storage' },
      { id: 'baby', t: 'Sort baby stuff into three: might need any time, within 1 year, beyond 1 year', s: 'Your three buckets. Label each box with the bucket.', zone: 'Baby' },
      { id: 'kat', t: 'Kat\'s clothes need a better system', s: 'Hers to decide; ask what would help.', zone: 'Clothes' },
    ];
    const ZONES = ['Gym', 'Gym closet', 'Storage', 'Baby', 'Clothes', 'Platform'];
    const done = K.getState(id, 'done', []);
    const zoneDone = (z) => { const s = STEPS.filter((x) => x.zone === z); return z === 'Platform' ? false : s.length > 0 && s.every((x) => done.includes(x.id)); };
    const tick = () => h('svg', { width: 16, height: 16, viewBox: '0 0 16 16', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, h('path', { d: 'M3 8.5l3.2 3L13 4.5' }));

    root.append(
      h('div', { class: 'stack', style: { gap: '8px', paddingTop: '8px' } },
        h('div', { class: 'eyebrow' }, 'Plan · basement · from 9 notes'),
        h('h1', { class: 't' }, m.title),
        h('div', { class: 'tag' }, done.length + ' of ' + STEPS.length + ' done')),

      K.c.section('The floor', [
        h('div', { class: 'plan' }, ZONES.map((z, i) => h('div', { class: 'zone' + (zoneDone(z) ? ' on' : ''), style: { gridColumn: i < 2 ? 'span 3' : 'span 2' } }, z))),
        h('div', { class: 'hint' }, 'A zone fills in when every task for it is ticked. Platform stays open until you build it. If platform size or builder is already decided, answer the questions at the end and the next pass will build on that instead of the generic guides below.'),
      ], { by: 'curator · from your notes', v: 2 }),

      K.c.section('Tasks, in the order I would do them', [
        h('div', {}, STEPS.map((s) => { const on = done.includes(s.id);
          return h('button', { class: 'row' + (on ? ' done' : ''), type: 'button', 'aria-pressed': String(on), onClick: () => K.setState(id, 'done', on ? done.filter((x) => x !== s.id) : done.concat(s.id)) },
            h('span', { class: 'box' }, on ? tick() : null), h('span', {}, h('div', { class: 't' }, s.t), h('div', { class: 's' }, s.s))); })),
        h('div', { class: 'hint' }, 'The order is my suggestion: clear first, so every later step has floor to work on.'),
      ], { by: 'curator · your notes, my order', v: 1 }),

      K.c.section('Not losing things', [
        h('p', { class: 'p' }, 'You wrote that you are anxious about effectively losing things if you cannot find them. A suggestion: keep one list, outside the boxes, of where each bucket lives (one line per box). It is the cheap fix for that worry, and it is the only thing that has to stay up to date.'),
        K.c.options(id, 'lose', ['A list on my phone', 'Labels on the boxes only', 'A photo of each shelf'], { multi: false }),
      ], { by: 'curator · suggestion', v: 1 }),

      K.c.section('Gym moved out', [
        h('p', { class: 'p' }, 'Dec 24, 2026 the gym parts broke out into their own capsule, Basement gym: layouts, platform 8 x 8 ft vs 8 x 12 ft, 3.5 ft wood, costs, stencil. This page keeps storage, baby stuff and clothes. Platform sources below stay here as the research trail.'),
      ], { by: 'curator · Dec 24, 2026', v: 4 }),

      K.c.section('The platform, what the sources say', [K.c.takeaways('8x8 is the usual lifting square. Your saved CATI build stretches it to 12x8 so the rack gets its own 4 feet.', [
        { text: 'Pre-made Olympic platforms usually come at 8x8 feet. BarBend puts DIY at $120 to $300, but that range is from a 2017 article (updated 2024) with no currency stated: a floor from another era, not a current Canadian quote.', src: 'BarBend (read Dec 21, 2026)' },
        { text: 'Bells of Steel lists two sheets of 3/4" plywood for the base, one top sheet for the centre, and two 4x6 stall mats cut in half for the sides, glued and screwed.', src: 'Bells of Steel (read Dec 21, 2026)' },
        { text: 'If you anchor a squat rack to it or do Olympic lifts, Gear Patrol says to build 8x8 rather than 4x8. Their materials list itself is sized for the 4x8 deadlift version.', src: 'Gear Patrol (read Dec 21, 2026)' },
        { text: 'Use cabinet-grade plywood over cheap sheets so it does not bow or warp and rock under load.', src: 'Gear Patrol (read Dec 21, 2026)' },
        { text: 'Your saved CATI build is 12x8 in a basement: 4 feet to mount the power rack, 8 feet for lifting, MDF base over carpet for flatness, and no glue so it can move someday. His warning: measure the actual sheets in store, his MDF was 1 inch off nominal.', src: 'CATI (read Dec 21, 2026). Glue disagrees with Bells of Steel above; shown side by side.' },
        { text: 'The counter-view: a reviewer on Rogue\'s page said they skipped DIY over the smell and quality of stall mats.', src: 'Rogue review (snippet, no link captured). Shown beside the guides, not merged.' },
      ])], { by: 'research · sources read Dec 21, 2026', v: 3 }),

      K.c.section('Open questions', [K.c.questions(id, [
        { key: 'start', q: 'When do you want the gym cleared by?', why: 'Decides whether this comes before or after Jan 4.' },
        { key: 'plat', q: 'Platform: build it or buy it?', options: ['Build', 'Buy', 'Undecided'] },
        { key: 'size', q: 'How much floor can the platform take?', why: '8x8 for lifting alone, 12x8 if the rack gets its own 4 feet like the CATI build, plus room to step off.' },
      ])], { by: 'curator', v: 1 }),

      K.c.section('Keep reading', [K.c.sources([
        { title: 'DIY: build your own lifting platform', site: 'barbend.com', note: '2017, updated 2024; $120-300, currency not stated', url: 'https://barbend.com/news/build-your-own-lifting-platform/', state: 'read' },
        { title: 'How to build an Olympic lifting platform', site: 'bellsofsteel.us', note: 'Mar 2025 guide', url: 'https://bellsofsteel.us/blogs/content/how-to-build-an-olympic-lifting-platform', state: 'read' },
        { title: 'How to build an at-home lifting platform', site: 'gearpatrol.com', note: '2023; materials list sized for 4x8', url: 'https://www.gearpatrol.com/fitness/a44477772/how-to-build-home-lifting-platform/', state: 'read' },
        { title: 'Olympic lifting platform DIY planning with SOLIDWORKS', site: 'cati.com', note: 'your saved link; 12x8 basement build', url: 'https://www.cati.com/blog/olympic-lifting-platform-diy-planning-with-solidworks/', state: 'read' },
        { title: 'Platform dimensions (Imgur gallery)', site: 'imgur.com', note: 'your saved link; still blocked Dec 21, 2026', url: 'https://imgur.com/gallery/platform-dimensions-HhXdwwH', state: 'blocked' },
      ])], { by: 'research · read Dec 21, 2026', v: 3 }),
    );
  },
});
