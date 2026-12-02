import { useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { features } from '../../config';
import { Icon } from '../../components/Icon';
import { Alert, Field, LoadError, PageLoading, useToast } from '../../components/ui';
import { canSubmitRequests, createRequest, getRequest, uploadRequestFile, validateFile, type NewRequestInput } from '../../lib/api/requests';
import { useAuth } from '../../lib/auth';
import { ACCEPTED_FILE_TYPES, CONTACT_METHOD, DOCUMENT_TYPES, INCIDENT_TYPES, LEGAL_AREAS, REQUEST_TYPE, URGENCY } from '../../lib/constants';
import { errorMessage } from '../../lib/errors';
import { formatBytes } from '../../lib/format';
import { useAction } from '../../lib/hooks';
import { useSettings } from '../../lib/settings';
import type { RequestType } from '../../lib/types';
import { useDoctorData } from './useDoctorData';
import { tr } from '../../lib/i18n';

const TYPES: RequestType[] = ['consultation', 'document_review', 'defense', 'urgent'];

const INTRO: Record<RequestType, string> = {
  consultation: tr('اكتب سؤالك أو وصف المشكلة، وسيرد عليك محامٍ مختص كتابياً أو عبر جلسة حسب باقتك.'),
  document_review: tr('ارفع المستند الذي تريد مراجعته قانونياً، وسيعيده المحامي مع ملاحظاته أو نسخة معدّلة عند الاتفاق.'),
  defense:
    tr('نبدأ بالبيانات الأساسية اللازمة لفحص تعارض المصالح فقط. لا تكتب تفاصيل سرية الآن — بعد اجتياز الفحص ستتمكن من رفع المستندات التفصيلية.'),
  urgent: tr('بلاغ أولي سريع ليتواصل معك الفريق القانوني في أقرب وقت.'),
};

export function NewRequestPage() {
  const { type } = useParams();
  const { profile } = useAuth();
  const data = useDoctorData();
  const navigate = useNavigate();
  const toast = useToast();
  const { busy, error, setError, run } = useAction();
  const [file, setFile] = useState<File | null>(null);
  const [progress, setProgress] = useState(0);
  const [ack, setAck] = useState(false);
  const [additional, setAdditional] = useState(false);
  const { settings: liveSettings } = useSettings();
  const legal = liveSettings.legal;
  const [form, setForm] = useState<Omit<NewRequestInput, 'type'>>({
    subject: '',
    description: '',
    legalArea: LEGAL_AREAS[0],
    urgency: 'normal',
    contactMethod: 'written',
    documentType: DOCUMENT_TYPES[0],
    pageCount: 1,
    incidentType: INCIDENT_TYPES[0],
    issuingAuthority: '',
    incidentDate: '',
    noticeDate: '',
    deadline: '',
    conflictParties: '',
    conflictFacility: '',
  });

  if (!TYPES.includes(type as RequestType)) return <Navigate to="/doctor" replace />;
  const t = type as RequestType;
  if (data.loading && !data.data) return <PageLoading />;
  if (data.error || !data.data || !profile) return <LoadError message={data.error ?? ''} onRetry={data.reload} />;

  const { membership, settings } = data.data;
  const can = canSubmitRequests(profile, membership);
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));

  const remaining =
    t === 'consultation' && membership
      ? membership.consultationsLimit - membership.consultationsUsed
      : t === 'document_review' && membership
        ? membership.documentReviewsLimit - membership.documentReviewsUsed
        : null;
  const outOfQuota = remaining !== null && remaining <= 0;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.subject.trim()) return setError(tr('أدخل عنواناً مختصراً للطلب.'));
    if (t !== 'urgent' && form.description.trim().length < 10) return setError(tr('أضف وصفاً أوضح (10 أحرف على الأقل).'));
    if (t === 'defense' && (!form.issuingAuthority?.trim() || !form.conflictParties?.trim())) {
      return setError(tr('أدخل الجهة التي أصدرت الإشعار وأطراف الواقعة لفحص تعارض المصالح.'));
    }
    if (t === 'defense' && !ack) return setError(tr('يرجى قراءة ضوابط الخدمة والموافقة عليها.'));
    if (outOfQuota && !additional) return setError(tr('استنفدت رصيدك؛ وافق على طلبها كخدمة إضافية أو رقِّ باقتك.'));
    if (t === 'document_review') {
      if ((form.pageCount ?? 0) > settings.maxDocumentPages) return setError(tr('الحد الأقصى {0} صفحة للمستند الواحد.', { 0: settings.maxDocumentPages }));
      if (features.uploads && !file) return setError(tr('اختر المستند المراد مراجعته.'));
      if (file) {
        try {
          validateFile(file, settings.maxUploadMb);
        } catch (err) {
          return setError(errorMessage(err));
        }
      }
    }

    const id = await run(async () => {
      const newId = await createRequest(profile, membership, { ...form, type: t, additional: outOfQuota && additional });
      if (file && features.uploads) {
        const req = await getRequest(newId);
        if (req) await uploadRequestFile(req, file, { maxMb: settings.maxUploadMb, onProgress: setProgress });
      }
      return newId;
    });
    if (id) {
      toast(t === 'urgent' ? tr('تم إرسال البلاغ العاجل، وسنتواصل معك في أقرب وقت.') : tr('تم استلام طلبك بنجاح.'));
      navigate(`/doctor/requests/${id}`);
    }
  };

  return (
    <>
      <Link to="/doctor" className="back-link">
        <Icon name="arrowRight" size={16} />
        {tr('العودة إلى لوحتي')}</Link>
      <div className="page-head">
        <div>
          <h1>{REQUEST_TYPE[t].label}</h1>
          <p>{INTRO[t]}</p>
        </div>
      </div>

      {!can.ok ? (
        <Alert
          kind="warning"
          title={can.reason === 'app/account-pending' ? tr('حسابك قيد المراجعة') : tr('تحتاج عضوية فعّالة')}
          action={
            can.reason === 'app/membership-inactive' && (
              <Link to="/doctor/membership" className="btn btn-primary btn-sm">
                {tr('اختر باقتك')}</Link>
            )
          }
        >
          {can.reason === 'app/account-pending'
            ? tr('ستتمكن من تقديم الطلبات بعد اعتماد حسابك من الإدارة.')
            : tr('اشترك في إحدى الباقات أو جدّد عضويتك لتقديم هذا الطلب.')}
        </Alert>
      ) : (
        <form className="card stack" style={{ gap: 20, maxWidth: 880 }} onSubmit={submit} noValidate>
          {remaining !== null && !outOfQuota && (
            <Alert kind="info">
              {tr('سيُخصم طلب واحد من رصيدك. المتبقي حالياً: ')}<strong>{remaining}</strong>
            </Alert>
          )}
          {outOfQuota && (
            <Alert
              kind="warning"
              title={tr('استنفدت رصيدك من هذه الخدمة في باقتك')}
              action={
                <Link to="/doctor/membership" className="btn btn-outline btn-sm">
                  {tr('ترقية الباقة')}</Link>
              }
            >
              <label className="check" style={{ marginTop: 6 }}>
                <input type="checkbox" checked={additional} onChange={(e) => setAdditional(e.target.checked)} />
                <span>
                  {tr('أطلبها كخدمة إضافية مدفوعة بخصم باقتك ({0}%)، ويتواصل معي الفريق لتأكيد الرسوم قبل البدء.', { 0: membership?.discountPercent })}</span>
              </label>
            </Alert>
          )}
          {t === 'consultation' && <p className="hint">{legal.consultationDefinition}</p>}
          {t === 'urgent' && (
            <Alert kind="danger" title={tr('تنبيه مهم')}>
              {legal.urgentDisclaimer}
            </Alert>
          )}
          {error && <Alert kind="danger">{error}</Alert>}

          <div className="form-grid">
            <Field
              label={t === 'document_review' ? tr('اسم المستند') : t === 'urgent' ? tr('ماذا حدث باختصار؟') : tr('عنوان الطلب')}
              htmlFor="subject"
              required
              className="span-all"
            >
              <input id="subject" className="input" maxLength={140} value={form.subject} onChange={(e) => set('subject', e.target.value)} />
            </Field>

            {t === 'consultation' && (
              <>
                <Field label={tr('المجال القانوني')} htmlFor="legalArea" required>
                  <select id="legalArea" className="select" value={form.legalArea} onChange={(e) => set('legalArea', e.target.value)}>
                    {LEGAL_AREAS.map((a) => (
                      <option key={a} value={a}>
                        {tr(a)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={tr('وسيلة الرد المفضّلة')} htmlFor="contactMethod" hint={tr('حسب ما تتيحه باقتك.')}>
                  <select
                    id="contactMethod"
                    className="select"
                    value={form.contactMethod}
                    onChange={(e) => set('contactMethod', e.target.value as NewRequestInput['contactMethod'])}
                  >
                    {(Object.keys(CONTACT_METHOD) as Array<keyof typeof CONTACT_METHOD>).map((k) => (
                      <option key={k} value={k}>
                        {CONTACT_METHOD[k]}
                      </option>
                    ))}
                  </select>
                </Field>
                <fieldset className="span-all" style={{ border: 0, padding: 0, margin: 0 }}>
                  <legend className="field-label" style={{ marginBottom: 8 }}>
                    {tr('درجة الاستعجال')}</legend>
                  <div className="radio-cards">
                    {(Object.keys(URGENCY) as Array<keyof typeof URGENCY>).map((u) => (
                      <label key={u} className="radio-card">
                        <input type="radio" name="urgency" checked={form.urgency === u} onChange={() => set('urgency', u)} />
                        {URGENCY[u]}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </>
            )}

            {t === 'document_review' && (
              <>
                <Field label={tr('نوع المستند')} htmlFor="documentType" required>
                  <select id="documentType" className="select" value={form.documentType} onChange={(e) => set('documentType', e.target.value)}>
                    {DOCUMENT_TYPES.map((d) => (
                      <option key={d} value={d}>
                        {tr(d)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={tr('عدد الصفحات')} htmlFor="pageCount" hint={tr('الحد الأقصى {0} صفحة.', { 0: settings.maxDocumentPages })}>
                  <input
                    id="pageCount"
                    className="input"
                    type="number"
                    min={1}
                    max={settings.maxDocumentPages}
                    value={form.pageCount}
                    onChange={(e) => set('pageCount', Number(e.target.value))}
                  />
                </Field>
              </>
            )}

            {t === 'defense' && (
              <>
                <Field label={tr('نوع الواقعة')} htmlFor="incidentType" required>
                  <select id="incidentType" className="select" value={form.incidentType} onChange={(e) => set('incidentType', e.target.value)}>
                    {INCIDENT_TYPES.map((d) => (
                      <option key={d} value={d}>
                        {tr(d)}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={tr('الجهة التي أصدرت الإشعار')} htmlFor="issuingAuthority" required>
                  <input
                    id="issuingAuthority"
                    className="input"
                    placeholder={tr('مثل: النيابة العامة، لجنة الشكاوى، المحكمة')}
                    value={form.issuingAuthority}
                    onChange={(e) => set('issuingAuthority', e.target.value)}
                  />
                </Field>
                <Field label={tr('تاريخ الواقعة')} htmlFor="incidentDate" hint={tr('الوقائع السابقة للاشتراك تحتاج موافقة خاصة.')}>
                  <input id="incidentDate" className="input" type="date" value={form.incidentDate} onChange={(e) => set('incidentDate', e.target.value)} />
                </Field>
                <Field label={tr('تاريخ استلام الإشعار')} htmlFor="noticeDate">
                  <input id="noticeDate" className="input" type="date" value={form.noticeDate} onChange={(e) => set('noticeDate', e.target.value)} />
                </Field>
                <Field label={tr('الموعد النهائي إن وجد')} htmlFor="deadline" hint={tr('سنرسل لك تنبيهاً قبل الموعد.')}>
                  <input id="deadline" className="input" type="date" value={form.deadline} onChange={(e) => set('deadline', e.target.value)} />
                </Field>
                <div className="span-all card" style={{ background: 'var(--sky)', border: 0 }}>
                  <h3 style={{ fontSize: 16, marginBottom: 4 }}>{tr('بيانات فحص تعارض المصالح')}</h3>
                  <p className="hint" style={{ marginBottom: 14 }}>
                    {tr('نحتاج أسماء الأطراف فقط لنتأكد أن المحامي المكلّف لا يمثّل أي طرف مقابل. لا ترفق تقارير طبية الآن.')}</p>
                  <div className="form-grid">
                    <Field label={tr('أطراف الواقعة')} htmlFor="conflictParties" required hint={tr('المشتكي أو المريض أو ذووه — الاسم كما ورد في الإشعار.')}>
                      <input id="conflictParties" className="input" value={form.conflictParties} onChange={(e) => set('conflictParties', e.target.value)} />
                    </Field>
                    <Field label={tr('المنشأة الطبية المعنية')} htmlFor="conflictFacility">
                      <input id="conflictFacility" className="input" value={form.conflictFacility} onChange={(e) => set('conflictFacility', e.target.value)} />
                    </Field>
                  </div>
                </div>
              </>
            )}

            <Field
              label={t === 'urgent' ? tr('تفاصيل إضافية (اختياري)') : t === 'defense' ? tr('وصف مختصر للواقعة دون تفاصيل سرية') : tr('الوصف')}
              htmlFor="description"
              required={t !== 'urgent'}
              className="span-all"
            >
              <textarea id="description" className="textarea" value={form.description} onChange={(e) => set('description', e.target.value)} />
            </Field>

            {t === 'document_review' && (
              <Field
                label={tr('المستند')}
                htmlFor="file"
                required={features.uploads}
                className="span-all"
                hint={features.uploads ? tr('PDF أو صورة أو Word — حتى {0} ميغابايت.', { 0: Math.min(settings.maxUploadMb, 20) }) : undefined}
              >
                {features.uploads ? (
                  <>
                    <input id="file" className="input" type="file" accept={ACCEPTED_FILE_TYPES} onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
                    {file && (
                      <span className="small muted">
                        {file.name} · {formatBytes(file.size)}
                      </span>
                    )}
                  </>
                ) : (
                  <Alert kind="info">{tr('رفع الملفات قيد التفعيل. أرسل الطلب الآن وسنتواصل معك لاستلام المستند.')}</Alert>
                )}
              </Field>
            )}
          </div>

          {t === 'defense' && (
            <>
              <Alert kind="warning" title={tr('مهم بخصوص التأمين')}>
                {legal.insuranceNotice}
              </Alert>
              <label className="check">
                <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
                <span>{legal.defenseTerms}</span>
              </label>
            </>
          )}

          <div className="form-actions">
            <button type="submit" className={`btn btn-lg ${t === 'urgent' ? 'btn-danger' : 'btn-primary'}`} disabled={busy}>
              {busy ? (progress ? tr('جارٍ رفع المستند {0}%', { 0: progress }) : tr('جارٍ الإرسال…')) : t === 'urgent' ? tr('إرسال البلاغ العاجل') : tr('إرسال الطلب')}
            </button>
            <Link to="/doctor" className="btn btn-ghost">
              {tr('إلغاء')}</Link>
          </div>
        </form>
      )}
    </>
  );
}
