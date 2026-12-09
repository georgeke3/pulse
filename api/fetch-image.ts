// Vercel serverless function: fetches one image URL for the "Paste image" button, for the many
// CDNs that block cross-origin browser fetches (CORS) — the same fetch iOS does itself when you
// paste into a text box. Only signed-in users may call it, public http(s) hosts only (same rules
// as api/unfurl.ts), image responses only, size-capped.
const UA = 'Mozilla/5.0 (compatible; facebookexternalhit/1.1; +https://omokage.app) Omokage-Unfurl';
const MAX_BYTES = 20_000_000;

async function signedIn(token: string): Promise<boolean> {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !token) return false;
  const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${token}` } });
  return r.ok;
}

/** Public http(s) hosts only: no localhost, raw IPs or internal names. */
const safeUrl = (s: string): URL | null => {
  try {
    const u = new URL(s);
    if (!/^https?:$/.test(u.protocol)) return null;
    const h = u.hostname.toLowerCase();
    if (!h.includes('.') || h === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(h) || h.includes(':') || /\.(local|internal|lan)$/.test(h)) return null;
    return u;
  } catch { return null; }
};

/** Real image type from the bytes, for servers that answer an image as octet-stream or nothing. */
const sniff = (b: Buffer): string | null => {
  if (b.length > 8 && b[0] === 0x89 && b.toString('latin1', 1, 4) === 'PNG') return 'image/png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b.toString('latin1', 0, 4) === 'GIF8') return 'image/gif';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  if (b.toString('latin1', 4, 8) === 'ftyp') {
    const brand = b.toString('latin1', 8, 12);
    if (/^avi[fs]/.test(brand)) return 'image/avif';
    if (/^(heic|heix|hevc|mif1|mif2|msf1)/.test(brand)) return 'image/heic';
  }
  return null;
};

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!(await signedIn(token))) return res.status(401).json({ error: 'Sign in first.' });
  const raw = typeof req.body === 'string' ? JSON.parse(req.body || '{}').url : req.body?.url;
  let u: URL | null = typeof raw === 'string' ? safeUrl(raw.trim()) : null;
  if (!u) return res.status(400).json({ error: 'Need a public http(s) url.' });
  try {
    // follow redirects by hand so every hop is re-checked against the public-host rules
    let r: Response | null = null;
    for (let hop = 0; hop < 6 && u; hop++) {
      r = await fetch(u.href, {
        headers: { 'user-agent': UA, accept: 'image/*' },
        redirect: 'manual',
        signal: AbortSignal.timeout(15000),
      });
      if (r.status < 300 || r.status >= 400) break;
      const loc: string | null = r.headers.get('location');
      const next: URL | null = loc ? safeUrl(new URL(loc, u.href).href) : null;
      if (!next) return res.status(502).json({ error: 'Redirect to a non-public host.' });
      u = next; r = null;
    }
    if (!r || !r.ok || !r.body) return res.status(502).json({ error: 'Could not fetch that image.' });
    const rd = r.body.getReader();
    const chunks: Buffer[] = [];
    let n = 0;
    for (;;) {
      const { done, value } = await rd.read();
      if (done) break;
      n += value.length;
      if (n > MAX_BYTES) { try { await rd.cancel(); } catch { /* already closed */ } return res.status(413).json({ error: 'Image too large.' }); }
      chunks.push(Buffer.from(value));
    }
    const buf = Buffer.concat(chunks);
    const ct = (r.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const type = ct.startsWith('image/') ? ct : sniff(buf);
    if (!type || !buf.length) return res.status(415).json({ error: 'That link is not an image.' });
    res.setHeader('content-type', type);
    res.setHeader('cache-control', 'no-store');
    return res.status(200).send(buf);
  } catch (e: any) {
    return res.status(502).json({ error: 'Could not fetch that image.', note: e?.name || 'error' });
  }
}
