import { cloud, cloudConfigured } from './cloudClient';

const MODEL = 'claude-haiku-5-5';
const BASE = 'https://api.anthropic.com/v1/messages';
const MAX_TOKENS = 4096;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type Fetch = typeof fetch;

/** Direct call with the user's own key: retries once, so one overloaded response does not fail the request. */
export async function directClaude(prompt: string, key: string, fetchFn: Fetch = fetch): Promise<string> {
  const notes: string[] = [];
  for (let round = 0; round < 2; round++) {
    try {
      const r = await fetchFn(BASE, {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': key,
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
      });
      if (!r.ok) {
        notes.push(`${MODEL}: ${r.status}`);
        if ([400, 401, 403, 404].includes(r.status)) throw new Error(`Claude rejected the request (${r.status}). Check your API key.`);
        // 429 / 500 / 529: retry
      } else {
        const j = await r.json();
        const text = (j?.content || []).filter((p: any) => p?.type === 'text').map((p: any) => p.text || '').join('');
        if (text) return text;
        notes.push(`${MODEL}: empty`);
      }
    } catch (e: any) {
      if (String(e?.message).startsWith('Claude rejected')) throw e;
      notes.push(`${MODEL}: network`);
    }
    if (round === 0) await sleep(1500);
  }
  throw new Error('Claude is overloaded right now. Try again in a minute. (' + notes.join(', ') + ')');
}

/** Prefers the server-side key (signed in); falls back to the key saved in Settings. */
export async function generateText(prompt: string, localKey?: string, model?: string): Promise<string> {
  const token = cloudConfigured ? cloud?.getSession()?.access_token : undefined;
  let serverError = '';
  if (token) {
    try {
      const r = await fetch('/api/claude', {
        method: 'POST',
        headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(model ? { prompt, model } : { prompt }),
      });
      if (r.ok) return (await r.json()).text as string;
      const j = await r.json().catch(() => ({}));
      serverError = (j?.error || `Server error ${r.status}`) + (Array.isArray(j?.notes) && j.notes.length ? ` [${j.notes.join(', ')}]` : '');
      if (j?.why) console.warn('claude 429 detail', j.why);
    } catch {
      serverError = 'Could not reach the server.';
    }
  }
  if (localKey) return directClaude(prompt, localKey);
  throw new Error(serverError || 'No Anthropic key. Add one in Settings.');
}
