/* Idea · Think Little. Flavour: an annotated essay on parchment. Concentric rings for scales of care, a source-conflict timeline. */
Kit.register({
  meta: {
    id: 'think-little', title: 'Think Little', category: 'idea', version: 5, status: 'revised',
    horizon: { kind: 'someday', value: 'Someday' }, by: 'curator',
    gist: 'Wendell Berry against Think Big: start one small discipline at home. Timeline checked Dec 22, 2026; Maya Sheth link dead Dec 25.',
    origin: 'Future › Inbox, link saved Nov 28 (berrycenter.org)',
    theme: { '--bg': '#EEE6D2', '--card': '#F8F2E3', '--ink': '#2C2B24', '--mute': '#5C5849', '--line': '#D8CDB0', '--accent': '#3F5A3A', '--soft': '#DDD2B3', '--on': '#F8F2E3',
      '--serif': 'Newsreader, Georgia, serif', '--sans': '"Public Sans", system-ui, sans-serif' },
  },
  flavour: `
.it-think-little .ringsvg circle{transition:opacity .3s,stroke-width .3s,r .3s}
.it-think-little .ringsvg .breathe{animation:breathe 6s ease-in-out infinite;transform-origin:50% 50%}
@keyframes breathe{50%{transform:scale(1.015)}}
.it-think-little .scales{display:flex;gap:6px;flex-wrap:wrap}
.it-think-little .gist{font:400 18px/1.45 Newsreader,Georgia,serif;margin:0;text-wrap:pretty}
.it-think-little .gist::first-letter{font-size:40px;float:left;line-height:.85;padding:6px 8px 0 0;color:var(--accent);font-weight:600}
.it-think-little .blk{border:1px solid var(--line)}
`,
  render(root, { id, K }) {
    const h = K.h, m = K.items[id].meta;
    const SC = [
      { k: 'World', r: 150, essay: 'Planet-scale problems, as the movement frames them.', note: null },
      { k: 'Country', r: 118, essay: 'Plans and laws. The essay says we lean on these too much.', note: null },
      { k: 'Town', r: 88, essay: 'Local places and community, where Berry says the work begins.', note: null },
      { k: 'Home', r: 58, essay: 'Your own habits, which the essay treats as the real lever.', note: 'Healthy digital consumption: your own apps centred on journalling, ideas and reflection, with consumption apps as the top of the funnel.' },
      { k: 'Mila', r: 28, essay: 'The smallest scale: one person you tend directly.', note: 'Hobbies note: even for the body, it would be nice to bring Mila along.' },
    ];
    const sel = K.getState(id, 'scale', 'Home'), cur = SC.find((s) => s.k === sel) || SC[3];

    const svg = h('svg', { class: 'ringsvg', viewBox: '0 0 320 320', role: 'img', 'aria-label': 'Scales of care, from world to Mila', style: { width: '100%', maxWidth: '248px', alignSelf: 'center' } },
      SC.map((s) => h('circle', { class: s.k === sel ? 'breathe' : '', cx: 160, cy: 160, r: s.r, fill: s.k === sel ? 'var(--soft)' : 'none', stroke: 'var(--accent)', 'stroke-width': s.k === sel ? 5 : 1.5, opacity: s.k === sel ? 1 : 0.45, style: { cursor: 'pointer' }, onClick: () => K.setState(id, 'scale', s.k) })),
      h('text', { x: 160, y: 166, 'text-anchor': 'middle', fill: 'var(--ink)', style: { font: '600 16px Newsreader,serif', pointerEvents: 'none' } }, sel));

    root.append(
      h('div', { class: 'stack', style: { gap: '8px', paddingTop: '8px' } },
        h('div', { class: 'eyebrow' }, 'Idea · essay · saved Nov 28'),
        h('h1', { class: 't', style: { fontStyle: 'italic' } }, m.title),
        h('div', { class: 'tag' }, 'Wendell Berry')),

      K.c.section('Tl;dr', [K.c.takeaways('Stop waiting for the big plan. Start one small discipline at home, on your own, and treat the public crisis as a private one too.', [
        { text: 'Think Big has been the national habit. Berry offers Think Little as the better motto.', src: 'The Point, quoting the essay (read Dec 22, 2026)' },
        { text: 'While governments study and fund, little gets done. The person who starts alone is already solving the problem.', src: 'The Point, quoting the essay (read Dec 22, 2026)' },
        { text: 'The public and private crises are one. Environment, war and oppression connect to how each person lives.', src: 'Grist (read Dec 22, 2026)' },
        { text: 'Organise at the scale of community and act as you organise, instead of only making laws.', src: 'Maya Sheth reading notes (read Dec 22, 2026; link dead Dec 25)' },
        { text: 'The counter-view: Scialabba calls it splendid prose and disastrous advice, a private answer where global problems need a global response. The Point pushes back: Berry is arguing public and private justice are one, not that gardens alone save the world.', src: 'The Point (read Dec 22, 2026). Shown beside Berry, not merged.' },
        { text: 'My read for you: your two notes (healthy digital use, bringing Mila along) are already the essay applied at Home and Mila. The open part is Town.', src: 'curator · suggestion' },
      ])], { by: 'curator · sources read Dec 22, 2026; link checked Dec 25', v: 5 }),

      K.c.section('Scales of care', [
        svg,
        h('div', { class: 'scales' }, SC.map((s) => h('button', { class: 'chip' + (s.k === sel ? ' on' : ''), type: 'button', style: { minHeight: '40px' }, onClick: () => K.setState(id, 'scale', s.k) }, s.k))),
        h('p', { class: 'p' }, cur.essay),
        cur.note ? h('div', { class: 'li', style: { borderTop: '1px solid var(--line)' } }, h('b', {}, 'Your note'), h('span', {}, cur.note)) : h('div', { class: 'hint' }, 'No note of yours at this scale yet.'),
      ], { by: 'curator · your notes', v: 1 }),

      K.c.section('Open questions', [K.c.questions(id, [
        { key: 'why', q: 'Why did you save it?', options: ['Mila', 'Digital habits', 'Ethics', 'Just a good essay'] },
        { key: 'town', q: 'What would thinking little look like at the Town scale for you?', why: 'It is the one ring with nothing in it yet.' },
      ])], { by: 'curator', v: 2 }),

      K.c.section('Timeline', [K.c.timeline([
        { when: '1934', text: 'Berry is born on Aug 5 in Kentucky and grows up on his father\'s farm.', src: 'Britannica (read). Birthplace given as Port Royal there; Wikipedia and the NYT obituary say Louisville (snippets).' },
        { when: '1970', text: 'Think Little starts as an Earth Day speech, runs in blue-tail fly, a Kentucky underground paper, then the September 1970 Whole Earth Catalog.', src: 'Whole Earth Catalog Sep 1970, via archive.org (read Dec 22, 2026)' },
        { when: '1969?', text: 'The Berry Center page header says reprinted in the Whole Earth Catalog 1969, and a 2026 Nick Offerman reading page repeats 1969. That is a year earlier than the September 1970 Catalog issue itself, so treat 1969 as the outlier.', conflict: true, src: 'Berry Center (read, full essay text)' },
        { when: '1972?', text: 'Collected in A Continuous Harmony in 1972. Against that, Grist says the essay was written in 1972 and Penguin says first published in 1972. Both sit beside the September 1970 Catalog text, not merged with it: 1970 is the essay in print, 1972 is the book and the date later pages repeat.', conflict: true, src: 'Grist and Penguin Random House (both read Dec 22, 2026)' },
        { when: '2019', text: 'Reissued with A Native Hill as a short book.', src: 'Penguin Random House (read Dec 22, 2026; page confirms the pairing with A Native Hill, date not shown in page text)' },
        { when: '2020', text: 'Mary Berry of the Berry Center talks through how to think little.', src: 'Everand episode page (read Dec 22, 2026; audio not listened)' },
        { when: '2026', text: 'Berry dies on Aug 31, aged 92, at home in Port Royal. Checked Dec 20, 2026: this one is real, not a curator invention.', src: 'Britannica (read)' },
      ])], { by: 'research · checked Dec 22, 2026', v: 4 }),

      K.c.section('Keep reading', [K.c.sources([
        { title: 'Think Little, read by Nick Offerman', site: 'thekidshouldseethis.com', note: 'page read Dec 22, 2026; video not watched', url: 'https://thekidshouldseethis.com/post/think-little-by-wendell-berry-read-by-nick-offerman', state: 'read' },
        { title: 'How to think little, with Mary Berry', site: 'everand.com', note: 'podcast, episode page read Dec 22, 2026; audio not listened', url: 'https://www.everand.com/podcast/594533910/S2E30-How-to-think-little-w-Mary-Berry-Executive-Director-of-The-Berry-Center', state: 'read' },
        { title: 'Think Little and A Native Hill', site: 'penguinrandomhouse.com', note: 'read Dec 22, 2026', url: 'https://www.penguinrandomhouse.com/books/675442/think-little-by-wendell-berry/', state: 'read' },
        { title: 'Wendell Berry on Think Little, notes', site: 'mayasheth.github.io', note: 'read Dec 22, 2026; link 404 Dec 24-25, no Wayback snapshot', url: 'https://mayasheth.github.io/2022/02/12/the-world-ending-fire', state: 'blocked' },
        { title: 'Wendell Berry: life on Earth', site: 'grist.org', note: 'read Dec 22, 2026; says written 1972, see Timeline', url: 'https://grist.org/culture/wendell-berry-life-on-earth-legacy-essay/', state: 'read' },
        { title: 'Review of Berry collected essays (Scialabba)', site: 'thepointmag.com', note: 'read Dec 22, 2026', url: 'https://thepointmag.com/?p=178751', state: 'read' },
        { title: 'Your saved link: Think Little (full essay)', site: 'berrycenter.org', url: 'https://berrycenter.org/2017/03/26/think-little-wendell-berry/', state: 'read', note: 'read Dec 20, 2026' },
        { title: 'Wendell Berry biography', site: 'britannica.com', url: 'https://britannica.com/biography/Wendell-Berry', state: 'read', note: 'birth and death dates' },
        { title: 'Whole Earth Catalog, September 1970 (full text)', site: 'archive.org', url: 'https://archive.org/stream/sim_whole-earth-catalog_whole-earth-catalog_1970-09/sim_whole-earth-catalog_whole-earth-catalog_1970-09_djvu.txt', state: 'read', note: 'read Dec 22, 2026; September 1970 issue, Think Little in contents' },
      ])], { by: 'research · checked Dec 25, 2026', v: 5 }),
    );
  },
});
