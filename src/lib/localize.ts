import { isEn, tr } from './i18n';
import type { Article, Package } from './types';

/** Package texts in the interface language (falls back to Arabic when no English text is set). */
export function packageTexts(p: Package) {
  const en = isEn() ? p.en : undefined;
  return {
    tagline: en?.tagline?.trim() || p.tagline,
    features: en?.features?.length ? en.features : p.features,
    coveredStages: en?.coveredStages?.length ? en.coveredStages : (p.coveredStages ?? []),
  };
}

/** Article texts in the interface language; `translated` is false when only Arabic exists. */
export function articleTexts(a: Article) {
  const en = isEn() && a.en?.title?.trim() && a.en?.body?.trim() ? a.en : undefined;
  return {
    title: en?.title ?? a.title,
    summary: en ? en.summary : a.summary,
    body: en?.body ?? a.body,
    source: en?.source?.trim() || a.source,
    // An English author when given; otherwise the stored name (the default team label is translated).
    author: en?.author?.trim() || tr(a.authorName),
    translated: !isEn() || Boolean(en),
  };
}
