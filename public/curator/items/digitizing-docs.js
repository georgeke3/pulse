/* Plan · Digitizing Docs. Flavour: a clerk's desk. Graph paper, mono numerals, a scanner sweep and a SCANNED stamp. */
Kit.register({
  meta: {
    id: 'digitizing-docs', title: 'Digitizing Docs', category: 'plan', version: 3, status: 'revised',
    horizon: { kind: 'someday', value: 'Ongoing system' }, by: 'curator', item: 'f8d2740d-d797-43c3-983a-d18b92b43a08',
    gist: 'Paper to searchable files: what CRA actually requires, what stays paper, and a short-session batch workflow.',
    thumb: 'img/digitizing-docs/brother-ads3300w.jpg',
    origin: 'Future › Digitizing Docs (capsule, dated Dec 19, no notes inside)',
    theme: { '--bg': '#EFEFE6', '--card': '#FBFBF5', '--ink': '#1D2B2A', '--mute': '#4F5F5C', '--line': '#D3D8CC', '--accent': '#0F6B66', '--soft': '#D3E6E0', '--on': '#F4F8F4',
      '--serif': 'Fraunces, Georgia, serif', '--sans': '"DM Sans", system-ui, sans-serif' },
  },
  flavour: `
.it-digitizing-docs{background-image:linear-gradient(var(--line) 1px,transparent 1px),linear-gradient(90deg,var(--line) 1px,transparent 1px);background-size:24px 24px;background-position:-1px -1px}
.it-digitizing-docs .num{font:500 26px/1 "DM Mono",ui-monospace,monospace;font-variant-numeric:tabular-nums}
.it-digitizing-docs .drawers{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}
.it-digitizing-docs .drawers button{min-height:56px;border:1.5px solid var(--line);border-radius:9px;background:#fff;display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;padding:7px;text-align:left;font-size:11.5px;line-height:1.15;position:relative;color:var(--ink)}
.it-digitizing-docs .drawers button::after{content:"";position:absolute;left:50%;top:6px;width:16px;height:4px;margin-left:-8px;border-radius:2px;background:var(--line)}
.it-digitizing-docs .drawers button[aria-pressed=true]{background:var(--accent);border-color:var(--accent);color:var(--on)}
.it-digitizing-docs .drawers button[aria-pressed=true]::after{background:var(--on)}
.it-digitizing-docs .drawers b{font:500 11.5px "DM Mono",monospace}
.it-digitizing-docs .path{white-space:pre-wrap;font:500 12.5px/1.5 "DM Mono",monospace;background:#fff;border:1px solid var(--line);border-radius:9px;padding:9px 11px;word-break:break-all}
.it-digitizing-docs .yrs{display:flex;gap:4px;align-items:flex-end;height:76px}
.it-digitizing-docs .yrs div{flex:1;border-radius:7px 7px 4px 4px;display:flex;align-items:flex-start;justify-content:center;font:500 11px "DM Mono",monospace;padding-top:5px}
.it-digitizing-docs .prompt{white-space:pre-wrap;font:400 12.5px/1.5 "DM Mono",monospace;background:#fff;border:1px solid var(--line);border-radius:9px;padding:11px}
.it-digitizing-docs .scan{position:relative;overflow:hidden}
.it-digitizing-docs .scan::after{content:"";position:absolute;left:0;right:0;height:3px;background:var(--accent);box-shadow:0 0 14px 4px rgba(15,109,102,.45);top:-6px;animation:sweep .7s ease-out 1}
@keyframes sweep{to{top:100%}}
.it-digitizing-docs .stamp{align-self:flex-start;border:3px solid var(--accent);color:var(--accent);font:700 16px "DM Mono",monospace;letter-spacing:.14em;padding:3px 12px;border-radius:6px;transform:rotate(-5deg)}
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
    const CATS = [['01', 'Identity & legal'], ['02', 'Taxes'], ['03', 'Work & pay'], ['04', 'Banking & credit'], ['05', 'Insurance'], ['06', 'Home'], ['07', 'Vehicles'], ['08', 'Medical'], ['09', 'Mila & family'], ['10', 'Receipts & warranties'], ['11', 'Travel'], ['12', 'To scan']];
    const drawer = K.getState(id, 'drawer', '02'), cur = CATS.find((c) => c[0] === drawer) || CATS[1];
    const now = new Date(), y = now.getFullYear();
    /* Rolling next session: anchor Dec 19, 2026, every 14 days. Never negative, never overdue. */
    const anchor = new Date(2026, 11, 19), today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    let next = new Date(anchor); while (next < today) next = new Date(+next + 14 * 864e5);
    const prev = new Date(+next - 14 * 864e5);
    const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const fmt = (d) => MON[d.getMonth()] + ' ' + d.getDate() + (d.getFullYear() !== y ? ', ' + d.getFullYear() : '');
    const days = Math.max(0, Math.round((next - today) / 864e5));
    const YRS = []; for (let yy = y - 7; yy <= y; yy++) { const gone = now > new Date(yy + 6, 11, 31, 23, 59, 59), inCab = yy >= y - 1;
      YRS.push({ y: yy, h: inCab ? 72 : gone ? 26 : 48, bg: inCab ? 'var(--accent)' : gone ? 'var(--line)' : 'var(--soft)', fg: inCab ? 'var(--on)' : 'var(--ink)' }); }
    const PROMPT = 'For each photo: say what the document is, who issued it, and its date. Give a filename as "YYYY-MM-DD__NN-Drawer__Issuer__Thing.pdf" using the document date, and add __taxYYYY if it is a tax document. Pick exactly one drawer: ' + CATS.map((c) => c[0] + ' ' + c[1]).join(', ') + '. Flag anything that looks like a keep-paper original. If you are not sure of any of this, ask me before guessing. Never put SIN or account numbers in a filename.';

    root.append(
      h('div', { class: 'stack', style: { gap: '6px', paddingTop: '6px' } },
        h('div', { class: 'eyebrow' }, 'Plan · ongoing system · checked Dec 20, 2026'),
        h('h1', { class: 't', style: { fontFamily: 'var(--serif)' } }, m.title),
        K.c.chips([{ label: 'Next session by ' + fmt(next) + ' · ' + (days === 0 ? 'today' : days + 'd'), date: true }, n + ' of ' + total + ' steps'])),

      K.c.section('The system in one read', [
        K.c.takeaways('Keep the 12 drawers. Scan for finding, keep tax paper boxed until its window passes, and run one 15-minute session at a time. Done means a new envelope files in under two minutes, not a zero backlog.', [
          { text: 'CRA, in its own words: keep records six years from the end of the last tax year they relate to. A 2025 document stays through Dec 31, 2031. Home and investment purchase records are the keep-indefinitely exception.', src: 'canada.ca (read Dec 20)' },
          { text: 'Scans only replace paper if imaging meets the Canadian CGSB standard; a casual phone photo does not clearly qualify, and CRA says keep originals if in doubt. Cheapest safe rule: one labelled box per tax year, shred the box after its window.', src: 'canada.ca imaging rules (read); box rule is curator suggestion' },
          { text: 'Born-electronic stays electronic. E-statements and portal PDFs must be kept in readable electronic form even if you print them, so download the PDF, do not print-and-delete.', src: 'canada.ca (read)' },
          { text: 'Phone first for two sessions. Buy a feeder scanner only if hundreds of uniform pages remain: Brother ADS-3100 read at $499.99 in stock, Epson ES-400 II at $449.99. Microsoft Lens is retired; do not build on it.', src: 'Brother, Staples, Microsoft (read Dec 20)' },
        ]),
      ], { by: 'curator · deep research Dec 20, 2026', v: 3 }),

      K.c.section('Next session', [
        K.c.dayStrip(prev.toISOString().slice(0, 10), next.toISOString().slice(0, 10)),
        h('div', { class: 'hint' }, 'One drawer or one partition, 15–20 minutes, hard stop. Sort into keep-paper / scan-then-box / scan-then-shred-eligible / recycle, scan the batch without naming anything, then name and file. Stopping mid-drawer is fine: scans sit in an inbox folder, paper stays in its pile, nothing is unsafe. Suggestion, shaped for short windows at home.'),
        h('div', {}, steps.map((s) => {
          const on = done.includes(s.id);
          return h('button', { class: 'row' + (on ? ' done' : ''), type: 'button', 'aria-pressed': String(on), onClick: (e) => {
            const nextDone = on ? done.filter((x) => x !== s.id) : done.concat(s.id);
            if (!on) { e.currentTarget.classList.add('scan'); setTimeout(() => K.setState(id, 'done', nextDone), 520); } else K.setState(id, 'done', nextDone);
          } }, h('span', { class: 'ck' }, K.ico.check()), h('span', { class: 'rt' }, s.text));
        })),
        n === total ? h('div', { class: 'stamp' }, 'SCANNED') : null,
      ], { by: 'curator · suggestion', v: 3 }),

      K.c.section('The cabinet', [
        h('div', { class: 'drawers' }, CATS.map(([num, t]) => h('button', { type: 'button', 'aria-pressed': String(drawer === num), onClick: () => K.setState(id, 'drawer', num) }, h('b', {}, num), t))),
        h('div', { class: 'stack', style: { gap: '6px' } },
          h('div', { class: 'eyebrow' }, 'Drawer ' + drawer + ' · ' + cur[1]),
          h('div', { class: 'path' }, 'Paper: partition ' + drawer + '\nFile: ' + drawer + ' ' + cur[1] + '/' + y + '/' + y + '-03-14__' + drawer + '-' + cur[1].replace(/[^A-Za-z]+/g, '-') + '__Issuer__Thing.pdf')),
        h('p', { class: 'p' }, 'Two additions, nothing renamed: a 00 Inbox folder every scan lands in first (session ends with it empty), and a one-page index of where each keep-paper original lives. Drawer-first filing ages better than year-first because identity, home and medical are not year-shaped; the tax year rides in the filename. If your partitions already mean something else, your answer below overrides this.'),
        K.c.fig({ src: 'img/digitizing-docs/filing-home-drawer.jpg', alt: 'Labelled hanging folders in a home filing drawer', cap: 'The paper mirror: labelled folders by topic in one drawer, like the 12 partitions.', href: 'https://www.pinvibe.com/media/700169073289887188', credit: 'Source page' }),
      ], { by: 'curator · suggestion', v: 3 }),

      K.c.section('What stays paper', [
        h('table', { class: 'tbl' }, h('tbody', {},
          h('tr', {}, h('th', {}, 'Document'), h('th', {}, 'Verdict')),
          h('tr', {}, h('td', {}, 'Birth certificates'), h('td', {}, 'Keep originals. Passport proof wants the original provincial certificate; photocopies are not accepted. Scan is a finding aid. (canada.ca, read)')),
          h('tr', {}, h('td', {}, 'Will, signed original'), h('td', {}, 'Keep intact and findable, never shred, do not unstaple. Ontario probate wants the original, not a scan. Executor must know where it is. (Ontario law source, read)')),
          h('tr', {}, h('td', {}, 'Passports, SIN documents'), h('td', {}, 'Keep physical, locked up, do not carry the SIN. Scan for numbers only. (read)')),
          h('tr', {}, h('td', {}, 'Marriage certificate, powers of attorney'), h('td', {}, 'Keep originals. Cheap to keep, annoying to replace; primary Ontario source not opened, so this is prudence, not a quoted rule. (snippet)')),
          h('tr', {}, h('td', {}, 'Home deed'), h('td', {}, 'Ontario has no paper deed to keep: the Transfer is electronic, registered on title. Keep the lawyer reporting letter and closing statement, scanned and on paper. Generic keep-your-deed advice disagrees; Ontario source wins here. (read)')),
          h('tr', {}, h('td', {}, 'Tax support'), h('td', {}, 'Paper boxed until six years from the end of its tax year, unless imaging meets the CGSB standard. Then shred the box, after checking exceptions. (canada.ca, read)')),
        )),
        K.c.options(id, 'originals', ['Keep paper', 'Shred after scan', 'Decide per pile'], { multi: false }),
        h('div', { class: 'hint' }, 'My suggestion is decide per pile, with the table above as the default.'),
      ], { by: 'research · Dec 20, 2026', v: 3 }),

      K.c.section('Scanner or phone', [
        h('table', { class: 'tbl' }, h('tbody', {},
          h('tr', {}, h('th', {}, 'Option'), h('th', {}, 'Dec 20, 2026'), h('th', {}, 'Fit')),
          h('tr', {}, h('td', {}, 'iPhone Notes scan'), h('td', { class: 'num2' }, 'Built in'), h('td', {}, 'One-offs and keep-paper originals. Test whether an exported PDF is text-searchable before trusting it for tax slips; sources disagree.')),
          h('tr', {}, h('td', {}, 'Adobe Scan'), h('td', { class: 'num2' }, 'Free core'), h('td', {}, 'OCR searchable PDFs (read). Paid tiers and free OCR caps are snippet-only; export PDFs out of Adobe cloud.')),
          h('tr', {}, h('td', {}, 'Epson ES-400 II'), h('td', { class: 'num2' }, '$449.99 read'), h('td', {}, '50-sheet feeder, duplex 35 ppm, OCR included. Staples, in stock when read.')),
          h('tr', {}, h('td', {}, 'Brother ADS-3100'), h('td', { class: 'num2' }, '$499.99 read'), h('td', {}, '60-sheet feeder, duplex 40 ppm, OCR software. Brother Canada, in stock when read. USB only.')),
          h('tr', {}, h('td', {}, 'ScanSnap iX1600'), h('td', { class: 'num2' }, '$629.99 read'), h('td', {}, 'Lovely one-touch profiles, but sold out everywhere at the read source. A price without stock is not an offer.')),
          h('tr', {}, h('td', {}, 'Microsoft Lens'), h('td', { class: 'num2' }, 'Retired'), h('td', {}, 'Retired early 2026 per Microsoft (read). Older roundups still recommending it are stale.')),
        )),
        K.c.fig({ src: 'img/digitizing-docs/brother-ads3300w.jpg', alt: 'Brother ADS-3300W document scanner', cap: 'Brother ADS-3300W, the wireless sibling of the ADS-3100 priced above: 60-sheet feeder, duplex, touchscreen shortcuts. Its Canadian price was snippet-only and conflicting, so no number is quoted for it.', href: 'https://www.brother.ca/en/p/ADS3100', credit: 'Brother Canada (ADS-3100)' }),
        h('div', { class: 'hint' }, 'Scan settings that matter: searchable PDF with a text layer, 300 dpi, duplex, blank-page skip. Open each batch, check page count, search one word. That little log is also what CRA imaging rules ask businesses for; households can borrow it cheaply.'),
      ], { by: 'research · prices read Dec 20, 2026', v: 3 }),

      K.c.section('Years', [
        h('div', { class: 'yrs' }, YRS.map((r) => h('div', { style: { height: r.h + 'px', background: r.bg, color: r.fg } }, String(r.y).slice(2)))),
        h('div', { class: 'stack', style: { gap: '5px' } }, [['var(--accent)', 'Cabinet: this year and last'], ['var(--soft)', 'Archive box: inside the CRA window'], ['var(--line)', 'Past six years: box can go, after exception check']].map(([c, t]) =>
          h('div', { style: { display: 'flex', gap: '9px', alignItems: 'center' } }, h('i', { style: { width: '13px', height: '13px', borderRadius: '4px', background: c, flex: 'none' } }), h('span', { class: 'p' }, t)))),
        h('p', { class: 'p' }, 'Each January, last-but-one year leaves the cabinet into one labelled box. Exceptions keep longer: property and investment purchase records, late filings, objections and appeals.'),
      ], { by: 'curator · CRA rule read Dec 20', v: 3 }),

      K.c.section('Backup and privacy', [
        h('p', { class: 'p' }, 'Three copies, two kinds of media, one off-site, one of them offline and unplugged so a sync deletion cannot take all three. Test-restore one drawer now and then. A local copy in Canada also hedges the CRA rule that records belong at your Canadian residence; a cloud-only archive sits awkwardly with the strict reading, though no source says Drive is forbidden for an individual.'),
        h('p', { class: 'p' }, 'Identity drawer scans are an identity-theft kit: never link-share them, consider an encrypted archive with the password in your password manager. Same caution for the naming prompt below: keep identity and tax pages out of bulk AI batches, or redact numbers first.'),
      ], { by: 'curator · suggestion on read CRA backup rules', v: 3 }),

      K.c.section('Photo to file', [
        h('p', { class: 'p' }, 'One prompt does the naming. Paste it with a batch; it returns filename and drawer for each and asks when unsure.'),
        h('div', { class: 'prompt' }, PROMPT),
        h('button', { class: 'btn pri', type: 'button', onClick: () => { try { navigator.clipboard.writeText(PROMPT).then(() => K.toast('Prompt copied')); } catch (x) { K.toast('Select the text to copy'); } } }, 'Copy prompt'),
      ], { by: 'curator · suggestion', v: 3 }),

      K.c.section('Open questions', [K.c.questions(id, [
        { key: 'cabinet', q: 'What is in the 12 partitions today?', why: 'If they already have labels, I will fit the drawers to yours instead of mine.' },
        { key: 'where', q: 'Where should the scans live?', options: ['Google Drive', 'iCloud', 'Somewhere else'] },
        { key: 'paper', q: 'Is there anything that has to stay on paper?', why: 'Table above is my sourced default. Anything else you would never shred?' },
      ])], { by: 'curator', v: 3 }),

      K.c.section('Keep reading', [K.c.sources([
        { title: 'How long to keep income tax records', site: 'canada.ca', url: 'https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/long-should-you-keep-your-income-tax-records.html', state: 'read' },
        { title: 'Where to keep records, destroy early, exceptions', site: 'canada.ca', url: 'https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/keeping-records/where-keep-your-records-long-request-permission-destroy-them-early.html', state: 'read' },
        { title: 'Acceptable format, imaging paper, backups', site: 'canada.ca', url: 'https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/keeping-records/acceptable-format-imaging-paper-documents-backing-electronic-files.html', state: 'read' },
        { title: 'Keeping Records (RC188)', site: 'canada.ca', url: 'https://www.canada.ca/en/revenue-agency/services/forms-publications/publications/rc188/keeping-records.html', state: 'read' },
        { title: 'Passport proof of citizenship (originals)', site: 'canada.ca', url: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/canadian-passports/new-adult-passport/citizenship-proof.html', state: 'read' },
        { title: 'Where to store a will in Ontario', site: 'treadstonelaw.ca', url: 'https://treadstonelaw.ca/articles/where-to-store-will-safely-ontario', state: 'read' },
        { title: 'What a property deed looks like in Ontario', site: 'zsmlaw.ca', url: 'https://www.zsmlaw.ca/blog/what-does-a-property-deed-look-like-in-ontario/', state: 'read', note: 'no paper deed' },
        { title: 'Brother ADS-3100', site: 'brother.ca', url: 'https://www.brother.ca/en/p/ADS3100', state: 'read', note: '$499.99, Dec 20' },
        { title: 'Epson WorkForce ES-400 II', site: 'staples.ca', url: 'https://www.staples.ca/products/3003841-en-epson-workforce-es-400-ii-document-scanner?variant=32942266941569&utm_medium=feed&utm_campaign=meta_catalog&utm_content=product_card', state: 'read', note: '$449.99, Dec 20' },
        { title: 'Scan documents in Notes on iPhone', site: 'support.apple.com', url: 'https://support.apple.com/en-ca/guide/iphone/iph653f28965/ios', state: 'read' },
        { title: 'Retirement of Microsoft Lens', site: 'support.microsoft.com', url: 'https://support.microsoft.com/en-au/lens/retirement-of-microsoft-lens', state: 'read' },
        { title: 'Adobe Scan', site: 'adobe.com', url: 'https://www.adobe.com/acrobat/mobile/scanner-app.html', state: 'read', note: 'paid tiers snippet only' },
      ])], { by: 'research · Dec 20, 2026', v: 3 }),
    );
  },
});
