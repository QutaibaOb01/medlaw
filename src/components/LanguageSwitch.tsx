import { getLang, setLang } from '../lib/i18n';
import { Icon } from './Icon';

/** Switches the whole interface between Arabic (RTL) and English (LTR). */
export function LanguageSwitch({ onDark = false }: { onDark?: boolean }) {
  const lang = getLang();
  const next = lang === 'ar' ? 'en' : 'ar';
  return (
    <button
      type="button"
      lang={next}
      className={`lang-switch ${onDark ? 'on-dark' : ''}`}
      onClick={() => setLang(next)}
      aria-label={lang === 'ar' ? 'Switch to English' : 'التبديل إلى العربية'}
    >
      <Icon name="globe" size={18} />
      <span>{next === 'en' ? 'English' : 'العربية'}</span>
    </button>
  );
}
