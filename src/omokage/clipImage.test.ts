import { describe, expect, it, vi } from 'vitest';
import { clipImageSrcs, fetchClipImage, sniffImageType } from './clipImage';

describe('clipImageSrcs', () => {
  it('takes an extensionless CDN link from plain text', () => {
    expect(clipImageSrcs('', 'https://pbs.twimg.com/media/AbC123?format=jpg&name=large'))
      .toEqual(['https://pbs.twimg.com/media/AbC123?format=jpg&name=large']);
  });
  it('takes img src from HTML and unescapes entities', () => {
    expect(clipImageSrcs('<img src="https://cdn.example.com/a?x=1&amp;y=2">', ''))
      .toEqual(['https://cdn.example.com/a?x=1&y=2']);
  });
  it('handles protocol-relative and srcset-only imgs', () => {
    expect(clipImageSrcs('<img srcset="//cdn.example.com/a 1x, //cdn.example.com/b 2x">', ''))
      .toEqual(['https://cdn.example.com/a']);
  });
  it('ignores prose and non-image markup', () => {
    expect(clipImageSrcs('<p>hello</p>', 'just some copied text')).toEqual([]);
    expect(clipImageSrcs('', 'see https://example.com/page for details')).toEqual([]);
  });
});

describe('sniffImageType', () => {
  it('recognizes png/jpeg/webp bytes', () => {
    expect(sniffImageType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]))).toBe('image/png');
    expect(sniffImageType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
    expect(sniffImageType(new TextEncoder().encode('RIFF....WEBP'))).toBe('image/webp');
    expect(sniffImageType(new TextEncoder().encode('<html>nope</html>'))).toBeNull();
  });
});

describe('fetchClipImage', () => {
  const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
  it('accepts an octet-stream response whose bytes are an image', async () => {
    const f = vi.fn(async () => new Response(png, { headers: { 'content-type': 'application/octet-stream' } }));
    const bl = await fetchClipImage('https://cdn.example.com/pic', f as unknown as typeof fetch);
    expect(bl?.type).toBe('image/png');
    expect(f).toHaveBeenCalledTimes(1);
  });
  it('returns null when the link is a web page, not an image', async () => {
    const f = vi.fn(async () => new Response('<html></html>', { headers: { 'content-type': 'text/html' } }));
    expect(await fetchClipImage('https://example.com/page', f as unknown as typeof fetch)).toBeNull();
  });
});
