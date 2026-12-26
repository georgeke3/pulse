/** Where the caret's line sits inside a textarea's own scroll, measured with a hidden copy of the box (textareas don't expose it). */
const caretTop = (el: HTMLTextAreaElement) => {
  const cs = getComputedStyle(el), m = document.createElement('div');
  for (const k of ['fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'lineHeight', 'letterSpacing', 'textIndent', 'textTransform', 'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft', 'tabSize'] as const) m.style[k] = cs[k];
  Object.assign(m.style, { position: 'absolute', left: '-9999px', top: '0', visibility: 'hidden', boxSizing: 'border-box', width: `${el.clientWidth}px`, whiteSpace: 'pre-wrap', overflowWrap: 'break-word' });
  const at = el.selectionEnd ?? el.value.length, s = document.createElement('span');
  s.textContent = '\u200b';
  m.append(el.value.slice(0, at), s, el.value.slice(at));   // the rest of the text too, so a word wraps where it does in the box
  document.body.appendChild(m);
  const r = { top: s.offsetTop, h: parseFloat(cs.lineHeight) || s.offsetHeight };
  m.remove();
  return r;
};

/** Scrolls the focused textarea just enough to show the caret. Does nothing if it is already in view, or if the box doesn't scroll. */
export const keepCaret = (root: HTMLElement | null) => {
  const el = document.activeElement;
  if (!(el instanceof HTMLTextAreaElement) || !root?.contains(el) || el.scrollHeight <= el.clientHeight + 1) return;
  const { top, h } = caretTop(el), room = Math.min(h, Math.max(0, (el.clientHeight - h) / 2));   // a line of breathing space
  if (top < el.scrollTop) el.scrollTop = Math.max(0, top - room);
  else if (top + h > el.scrollTop + el.clientHeight) el.scrollTop = top + h + room - el.clientHeight;
};
