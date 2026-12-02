import { EN } from './i18n-en';

/**
 * Bilingual interface (Arabic RTL / English LTR) — brief header: «العربية والإنجليزية».
 *
 * Source strings are written in Arabic and used as keys; `tr()` returns the English version from
 * the dictionary when the interface is in English. Canonical data values (legal areas, document
 * types, specialties…) stay in Arabic in the database and are translated only for display.
 * Switching the language reloads the page, so every module-level label is rebuilt.
 */

export type Lang = 'ar' | 'en';

const STORAGE_KEY = 'medlaw-lang';

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') return saved;
  } catch {
    /* storage unavailable */
  }
  return 'ar';
}

let lang: Lang = initialLang();

export const getLang = (): Lang => lang;
export const isEn = () => lang === 'en';
export const textDir = () => (lang === 'ar' ? 'rtl' : 'ltr');

export function setLang(next: Lang) {
  if (next === lang) return;
  try {
    localStorage.setItem(STORAGE_KEY, next);
  } catch {
    /* ignore */
  }
  lang = next;
  window.location.reload();
}

/** Applies lang / dir / title to the document — called once before the app renders. */
export function applyDocumentLanguage() {
  const root = document.documentElement;
  root.lang = lang;
  root.dir = textDir();
  if (lang === 'en') {
    document.title = 'MedLaw — Your legal partner in medical practice';
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute(
        'content',
        'MedLaw — legal protection services for healthcare practitioners in Jordan: legal consultations, document and contract reviews, and specialised legal defense.',
      );
  }
}

const dict: Record<string, string> = EN;

const show = (v: unknown) => (v === null || v === undefined || v === false ? '' : String(v));

/**
 * Fills {name} placeholders. A translation can also choose a word by count with
 * {name|singular|plural} — e.g. "{0} {0|file|files}" — which prints no number itself.
 */
function fill(text: string, vars?: Record<string, unknown>) {
  if (!vars) return text;
  return text
    .replace(/\{(\w+)\|([^|{}]*)\|([^{}]*)\}/g, (m, k: string, one: string, other: string) => (k in vars ? (Number(vars[k]) === 1 ? one : other) : m))
    .replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? show(vars[k]) : m));
}

/** Translates an Arabic UI string (edge whitespace is preserved) and fills {placeholders}. */
export function tr(ar: string, vars?: Record<string, unknown>): string {
  if (lang === 'ar' || !ar) return fill(ar, vars);
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(ar)!;
  const en = dict[m[2]];
  return fill(`${m[1]}${en ?? m[2]}${m[3]}`, vars);
}

/** True when an English translation exists for this exact Arabic string. */
export const hasTr = (ar: string) => Boolean(dict[ar.trim()]);
