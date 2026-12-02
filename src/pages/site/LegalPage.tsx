import { PageHero } from '../../components/site/Sections';
import { useSettings } from '../../lib/settings';
import { tr } from '../../lib/i18n';
import { formatDate } from '../../lib/format';

type Kind = 'privacy' | 'terms' | 'refund';

const TITLE: Record<Kind, string> = {
  privacy: tr('سياسة الخصوصية'),
  terms: tr('الشروط والأحكام'),
  refund: tr('سياسة الاسترداد'),
};

/** Legal pages — their text is edited by the admin from Settings (§22-10). */
export function LegalPage({ kind }: { kind: Kind }) {
  const { settings } = useSettings();
  const text = kind === 'privacy' ? settings.privacyPolicy : kind === 'terms' ? settings.terms : settings.legal.refundPolicy;
  return (
    <>
      <PageHero eyebrow={settings.companyName || 'MedLaw'} title={TITLE[kind]} />
      <section className="section">
        <div className="container">
          <div className="legal-content" dir="auto">{text}</div>
          {settings.updatedAt > 0 && <p className="xsmall muted" style={{ marginTop: 16 }}>{tr('آخر تحديث للنصوص: {0}', { 0: formatDate(settings.updatedAt) })}</p>}
        </div>
      </section>
    </>
  );
}
