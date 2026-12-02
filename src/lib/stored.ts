import { formatDate, formatDateTime } from './format';
import { tr } from './i18n';

/**
 * A stored message (notification, automatic file note) kept as an Arabic template plus
 * parameters, so every reader sees it in their own interface language. Parameters that are
 * known UI phrases (a status label, an event kind) are translated as well; references, names
 * and text typed by users are shown as written. Dates are stored as "@dt:<ms>" / "@d:<yyyy-mm-dd>"
 * and formatted for the reader.
 */
export interface StoredText {
  k: string;
  p?: Record<string, string | number>;
}

export const msg = (k: string, p?: Record<string, string | number>): StoredText => (p ? { k, p } : { k });

export const dateTimeParam = (ms: number) => `@dt:${ms}`;
export const dateParam = (iso: string) => `@d:${iso}`;

function fill(text: string, params: Record<string, unknown>) {
  return text.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? String(params[k] ?? '') : m));
}

// Unicode first-strong isolate / pop directional isolate.
const FSI = '\u2068';
const PDI = '\u2069';

function paramValue(val: string | number, translate: boolean) {
  if (typeof val !== 'string') return val;
  if (val.startsWith('@dt:')) return formatDateTime(Number(val.slice(4)));
  if (val.startsWith('@d:')) return formatDate(val.slice(3));
  const out = translate ? tr(val) : val;
  // Text shown as written (names, titles, places, references) is kept as its own bidi run, so an
  // Arabic title inside an English sentence (or the reverse) doesn't reorder the words around it.
  return out && out === val ? FSI + out + PDI : out;
}

/** Renders the template in the reader's language. */
export function renderStored(t: StoredText | undefined, fallback: string) {
  if (!t) return tr(fallback);
  const params: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(t.p ?? {})) params[key] = paramValue(val, true);
  return tr(t.k, params);
}

/** The canonical Arabic copy written next to the template (readable without the app). */
export function arabicOf(t: StoredText | string) {
  if (typeof t === 'string') return t;
  const params: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(t.p ?? {})) {
    if (typeof val === 'string' && val.startsWith('@dt:')) params[key] = new Date(Number(val.slice(4))).toISOString().slice(0, 16).replace('T', ' ');
    else if (typeof val === 'string' && val.startsWith('@d:')) params[key] = val.slice(3);
    else params[key] = val;
  }
  return fill(t.k, params);
}
