import { PageHero } from '../../components/site/Sections';
import { useSettings } from '../../lib/settings';

type Kind = 'privacy' | 'terms' | 'refund';

const TITLE: Record<Kind, string> = {
  privacy: 'سياسة الخصوصية',
  terms: 'الشروط والأحكام',
  refund: 'سياسة الاسترداد',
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
          <div className="legal-content">{text}</div>
          {settings.updatedAt > 0 && <p className="xsmall muted" style={{ marginTop: 16 }}>آخر تحديث للنصوص: {new Date(settings.updatedAt).toLocaleDateString('ar-JO')}</p>}
        </div>
      </section>
    </>
  );
}
