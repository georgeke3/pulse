// Vercel serverless function: calls Claude Haiku with the server-side ANTHROPIC_API_KEY so the
// key never reaches the browser, and retries when the model is overloaded.
// Drop-in replacement for api/gemini.ts: same request (POST {prompt} with a Supabase Bearer
// token) and same responses ({text, model} on success; {error, notes, why} on failure).
const DEFAULT_MODEL = process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5';
// callers may ask for a bigger model for the few jobs that need judgment (the trail's reader); nothing else is allowed
const ALLOWED = new Set(['claude-haiku-5-5', 'claude-sonnet-5-5']);
const BASE = 'https://api.anthropic.com/v1/messages';
const MAX_TOKENS = 4096;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function signedIn(token: string): Promise<boolean> {
  const url = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key || !token) return false;
  const r = await fetch(`${url}/auth/v1/user`, { headers: { apikey: key, Authorization: `Bearer ${token}` } });
  return r.ok;
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return res.status(501).json({ error: 'ANTHROPIC_API_KEY is not set on the server.' });
  const token = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!(await signedIn(token))) return res.status(401).json({ error: 'Sign in first.' });

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body ?? {});
  const prompt = body.prompt;
  const MODEL = typeof body.model === 'string' && ALLOWED.has(body.model) ? body.model : DEFAULT_MODEL;
  const slow = MODEL !== DEFAULT_MODEL && /sonnet/.test(MODEL);
  if (!prompt || typeof prompt !== 'string') return res.status(400).json({ error: 'Missing prompt.' });

  const notes: string[] = []; let why = '';
  for (let round = 0; round < 2; round++) {
    try {
      const r = await fetch(BASE, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: MODEL,
          max_tokens: MAX_TOKENS,
          // Haiku 5.5 thinks by default; in Kaishi it spent the whole token
          // budget thinking and returned no text. Audits are not reasoning tasks.
          thinking: { type: 'disabled' },
          messages: [{ role: 'user', content: prompt }],
        }),
        signal: AbortSignal.timeout(slow ? 50000 : 25000),
      });
      if (!r.ok) {
        notes.push(`${MODEL}: ${r.status}`);
        if ([400, 401, 403, 404].includes(r.status)) { console.error('claude rejected', JSON.stringify(notes), (await r.text().catch(() => '')).slice(0, 300)); return res.status(502).json({ error: `Claude rejected the request (${r.status}).`, notes }); }
        if (r.status === 429 && !why) {
          try { why = (JSON.parse(await r.text()).error?.message || '').replace(/\s+/g, ' ').slice(0, 400); } catch { why = ''; }
        }
        // 429 / 500 / 529: fall through to the retry round below
      } else {
        const j: any = await r.json();
        const text = (j?.content || []).filter((p: any) => p?.type === 'text').map((p: any) => p.text || '').join('');
        if (!text) { notes.push(`${MODEL}: empty`); }
        else return res.status(200).json({ text, model: j?.model || MODEL });
      }
    } catch (e: any) {
      notes.push(`${MODEL}: ${e?.name || 'error'}`);
    }
    if (round === 0) await sleep(1500);
  }
  console.error('claude failed', JSON.stringify(notes), why);
  // say what actually happened: "overloaded" hid quota limits and timeouts
  const all = (re: RegExp) => notes.length > 0 && notes.every(n => re.test(n));
  const error = all(/: 429$/) ? 'Claude’s usage limit for this key is used up (429), not an outage. It resets on its own.'
    : all(/Timeout|Abort/) ? 'Claude was too slow to answer (timed out).'
    : all(/: 529$/) ? 'Claude is overloaded right now (529). Try again in a minute.'
    : notes.some(n => /: 429$/.test(n)) ? 'Claude’s usage limit was hit (429), and the retry failed too.'
    : 'Claude didn’t answer.';
  return res.status(503).json({ error, notes, why });
}
