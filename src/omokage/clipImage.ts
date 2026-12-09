// Clipboard images that arrive as a link instead of a file. Copying a picture from many apps and sites
// puts only a URL (often with no file extension, e.g. a CDN link) or an <img> tag on the clipboard.
// Pasting into the text box works because iOS fetches that URL itself and hands over a real file;
// the "Paste image" button has to do the same job: find the URL, fetch it, and when the site blocks
// browsers (CORS), fetch it through our own signed-in server route instead of giving up.
import { cloud, cloudConfigured } from '../cloudClient';

const unent = (s: string) => s.replace(/&amp;/gi, '&').replace(/&quot;/gi, '"').replace(/&#39;|&apos;/gi, "'");

/** Image sources named by clipboard HTML/text: every <img> src (or first srcset entry), data: URIs,
 *  protocol-relative URLs, and a bare http(s) URL in the text — extension or not. */
export const clipImageSrcs = (html: string, txt: string): string[] => {
  const out: string[] = [];
  const add = (s?: string) => {
    if (!s) return;
    let v = unent(s.trim());
    if (v.startsWith('//')) v = `https:${v}`;
    if (/^(https?:\/\/|data:image\/)/i.test(v) && !out.includes(v)) out.push(v);
  };
  for (const tag of html.match(/<img\b[^>]*>/gi) || []) {
    add(tag.match(/\bsrc\s*=\s*"([^"]+)"/i)?.[1] || tag.match(/\bsrc\s*=\s*'([^']+)'/i)?.[1]);
    const set = tag.match(/\bsrcset\s*=\s*"([^"]+)"/i)?.[1] || tag.match(/\bsrcset\s*=\s*'([^']+)'/i)?.[1];
    if (set) add(set.split(',')[0].trim().split(/\s+/)[0]);
  }
  add(txt.trim().match(/^(https?:\/\/\S+|data:image\/\S+)$/i)?.[1]);
  return out;
};

/** Real image type from the bytes, for servers that answer image/png as octet-stream or nothing. */
export const sniffImageType = (b: Uint8Array): string | null => {
  const at = (i: number, s: string) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
  if (b.length > 8 && b[0] === 0x89 && at(1, 'PNG')) return 'image/png';
  if (b.length > 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (at(0, 'GIF8')) return 'image/gif';
  if (at(0, 'RIFF') && at(8, 'WEBP')) return 'image/webp';
  if (at(4, 'ftyp') && /^(avif|avis|heic|heix|hevc|mif1|mif2|msf1)/.test(String.fromCharCode(...b.slice(8, 12)))) {
    return String.fromCharCode(...b.slice(8, 12)).startsWith('avi') ? 'image/avif' : 'image/heic';
  }
  return null;
};

const asImage = async (r: Response): Promise<Blob | null> => {
  if (!r.ok) return null;
  const bl = await r.blob();
  if (!bl.size) return null;
  if (bl.type.startsWith('image/')) return bl;
  const head = new Uint8Array(await bl.slice(0, 16).arrayBuffer());
  const ty = sniffImageType(head);
  return ty ? new Blob([bl], { type: ty }) : null;
};

/** The image at a clipboard URL: direct fetch first, then our server route (api/fetch-image.ts)
 *  for sites that block cross-origin browser fetches. Null when neither gets an image. */
export const fetchClipImage = async (src: string, fetchFn: typeof fetch = fetch): Promise<Blob | null> => {
  try {
    const bl = await asImage(await fetchFn(src, { mode: 'cors', referrerPolicy: 'no-referrer' }));
    if (bl) return bl;
  } catch { /* CORS / network: try the server route */ }
  if (!/^https?:\/\//i.test(src)) return null;
  const token = cloudConfigured ? cloud?.getSession()?.access_token : undefined;
  if (!token) return null;
  try {
    return await asImage(await fetchFn('/api/fetch-image', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ url: src }),
    }));
  } catch { return null; }
};
