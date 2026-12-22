// Home-screen reminders. Deployed with verify_jwt off; each route checks its own caller.
//   GET                          -> the public push key (made on first use; the private half never leaves the database)
//   POST + x-cron-token          -> hourly sweep: notify devices at their morning/evening hour if something is open
//   POST + user JWT {test: url}  -> one test notification to the caller's own device
import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, content-type', 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

interface Sub { endpoint: string; user_id: string; p256dh: string; auth: string; tz: string; cutoff: number; questions: number; morning: number | null; evening: number | null; last_sent: string | null; pulse_days: number[] | null }

const config = async () => {
  const read = async () => {
    const { data, error } = await db.from('omokage_push_config').select('*').eq('id', 1).single();
    if (error) throw error;
    return data as { public_key: string | null; private_key: string | null; cron_token: string };
  };
  let c = await read();
  if (!c.public_key) {
    const k = webpush.generateVAPIDKeys();
    await db.from('omokage_push_config').update({ public_key: k.publicKey, private_key: k.privateKey }).eq('id', 1).is('public_key', null);
    c = await read();
  }
  return c as { public_key: string; private_key: string; cron_token: string };
};

const localParts = (tz: string, at: Date) => {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' }).formatToParts(at).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour) };
};

// Mirrors src/omokage/daily.ts: pulse on its weekdays, a dump once a week, two questions a week, review when enough waits.
const openToday = async (s: Sub, today: string) => {
  const [y, m, d] = today.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d)), weekday = t.getUTCDay();
  const ago = (n: number) => new Date(Date.UTC(y, m - 1, d - n)).toISOString().slice(0, 10);
  t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
  const monday = t.toISOString().slice(0, 10);
  const [days, notes, dumps, items, props] = await Promise.all([
    db.from('pulse_days').select('answers').eq('user_id', s.user_id).eq('day', today).maybeSingle(),
    db.from('pulse_days').select('day').eq('user_id', s.user_id).gt('day', ago(7)).lte('day', today).neq('note', ''),
    db.from('omokage_items').select('id', { count: 'exact', head: true }).eq('user_id', s.user_id).eq('kind', 'dump').is('meta->>src', null).gt('day', ago(7)),
    db.from('omokage_items').select('day, meta').eq('user_id', s.user_id).eq('kind', 'past').gte('day', monday).lte('day', today),
    db.from('omokage_proposals').select('weight, created_at').eq('user_id', s.user_id).eq('status', 'open'),
  ]);
  const err = days.error ?? notes.error ?? dumps.error ?? items.error ?? props.error;
  if (err) throw err;
  const week = new Set((items.data ?? []).filter(i => !i.meta?.dump).map(i => i.day as string));
  const open = props.data ?? [];
  const review = open.reduce((a, p) => a + (p.weight as number), 0) >= 6 || open.some(p => Date.now() - Date.parse(p.created_at as string) > 10 * 864e5);
  return [
    ...((s.pulse_days ?? [0, 2, 4]).includes(weekday) && Object.keys(days.data?.answers ?? {}).length < s.questions ? ['Pulse'] : []),
    ...(!(notes.data ?? []).length && !dumps.count ? ['Dump'] : []),
    ...(week.size < 2 && !week.has(today) ? ['Answer a question'] : []),
    ...(review ? ['Review'] : []),
  ];
};

const push = async (s: Sub, payload: { title: string; body: string; count: number }) => {
  try {
    await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(payload), { TTL: 3 * 3600, urgency: 'high' });
    return true;
  } catch (e) {
    const status = (e as { statusCode?: number }).statusCode;
    if (status === 404 || status === 410) await db.from('omokage_push_subs').delete().eq('endpoint', s.endpoint);   // the device unsubscribed
    else console.error('push failed', status, (e as Error).message);
    return false;
  }
};

Deno.serve(async req => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  try {
    const c = await config();
    if (req.method === 'GET') return json({ publicKey: c.public_key });
    if (req.method !== 'POST') return json({ error: 'method' }, 405);
    webpush.setVapidDetails('https://github.com/georgeke3/pulse', c.public_key, c.private_key);
    const body = await req.json().catch(() => ({}));

    if (req.headers.get('x-cron-token') !== c.cron_token) {
      const jwt = req.headers.get('authorization')?.replace(/^Bearer\s+/i, '') ?? '';
      const { data: u } = await db.auth.getUser(jwt);
      if (!u.user || typeof body.test !== 'string') return json({ error: 'unauthorized' }, 401);
      const { data: s } = await db.from('omokage_push_subs').select('*').eq('endpoint', body.test).eq('user_id', u.user.id).maybeSingle();
      if (!s) return json({ error: 'not subscribed' }, 404);
      const open = await openToday(s as Sub, localParts(s.tz, new Date(Date.now() - s.cutoff * 36e5)).day);
      const ok = await push(s as Sub, { title: 'Reminders are on', body: open.length ? `Left today: ${open.join(', ')}` : 'Nothing left today.', count: open.length });
      return json({ ok }, ok ? 200 : 502);
    }

    const { data: subs, error } = await db.from('omokage_push_subs').select('*');
    if (error) throw error;
    let sent = 0;
    for (const s of (subs ?? []) as Sub[]) {
      try {
        const now = new Date(), { day: date, hour } = localParts(s.tz, now);
        if (hour !== s.morning && hour !== s.evening) continue;
        const slot = `${date}@${hour}`;
        if (s.last_sent === slot) continue;
        const open = await openToday(s, localParts(s.tz, new Date(now.getTime() - s.cutoff * 36e5)).day);
        if (!open.length) continue;
        const title = `${open.length} left today`;
        if (await push(s, { title, body: open.join(' · '), count: open.length })) {
          sent++;
          await db.from('omokage_push_subs').update({ last_sent: slot }).eq('endpoint', s.endpoint);
        }
      } catch (e) { console.error('remind', e); }
    }
    return json({ sent });
  } catch (e) {
    console.error(e);
    return json({ error: 'server' }, 500);
  }
});
