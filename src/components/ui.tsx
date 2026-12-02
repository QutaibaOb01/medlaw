import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { ACCOUNT_STATUS, PAYMENT_STATUS, PRIORITY, REQUEST_STATUS, type Tone } from '../lib/constants';
import type { AccountStatus, PaymentStatus, Priority, RequestStatus } from '../lib/types';
import { Icon, type IconName } from './Icon';
import { tr } from '../lib/i18n';

export function Badge({ tone = 'gray', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function RequestStatusBadge({ status }: { status: RequestStatus }) {
  const s = REQUEST_STATUS[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export function AccountStatusBadge({ status }: { status: AccountStatus }) {
  const s = ACCOUNT_STATUS[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const s = PAYMENT_STATUS[status];
  return <Badge tone={s.tone}>{s.label}</Badge>;
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  const p = PRIORITY[priority];
  return <Badge tone={p.tone}>{tr('أولوية {0}', { 0: p.label })}</Badge>;
}

type AlertKind = 'info' | 'success' | 'warning' | 'danger';
const ALERT_ICON: Record<AlertKind, IconName> = { info: 'info', success: 'check', warning: 'alert', danger: 'alert' };

export function Alert({
  kind = 'info',
  title,
  children,
  action,
}: {
  kind?: AlertKind;
  title?: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className={`alert alert-${kind}`} role={kind === 'danger' ? 'alert' : 'status'}>
      <Icon name={ALERT_ICON[kind]} size={20} />
      <div className="grow">
        {title && <p className="alert-title">{title}</p>}
        {children && <div>{children}</div>}
      </div>
      {action}
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  required,
  hint,
  error,
  className,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  hint?: ReactNode;
  error?: string | null;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`field ${className ?? ''}`}>
      <label className="field-label" htmlFor={htmlFor}>
        {label}
        {required && (
          <span className="req" aria-hidden="true">
            *
          </span>
        )}
      </label>
      {children}
      {hint && !error && <p className="hint">{hint}</p>}
      {error && (
        <p className="error-text" id={`${htmlFor}-error`}>
          {error}
        </p>
      )}
    </div>
  );
}

export function Spinner({ label = tr('جارٍ التحميل') }: { label?: string }) {
  return (
    <div className="spinner" role="status" aria-label={label}>
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function PageLoading() {
  return (
    <div className="page-loading">
      <Spinner />
    </div>
  );
}

export function Empty({ icon = 'folder', children }: { icon?: IconName; children: ReactNode }) {
  return (
    <div className="empty">
      <div className="icon-circle" style={{ margin: '0 auto 12px', background: 'var(--gray-bg)', color: 'var(--muted)' }}>
        <Icon name={icon} />
      </div>
      {children}
    </div>
  );
}

export function LoadError({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <Alert
      kind="danger"
      title={tr('تعذّر تحميل البيانات')}
      action={
        onRetry && (
          <button type="button" className="btn btn-sm btn-outline" onClick={onRetry}>
            {tr('إعادة المحاولة')}</button>
        )
      }
    >
      {message}
    </Alert>
  );
}

export function Progress({ value, max, label }: { value: number; max: number; label: string }) {
  const pct = max > 0 ? Math.min(100, Math.round((value / max) * 100)) : 0;
  return (
    <div className="progress" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={value}>
      <span style={{ width: `${pct}%` }} />
    </div>
  );
}

/* ---------------- Toasts ---------------- */

interface ToastState {
  text: string;
  kind: 'ok' | 'error';
  id: number;
}

const ToastContext = createContext<(text: string, kind?: 'ok' | 'error') => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const show = useCallback((text: string, kind: 'ok' | 'error' = 'ok') => {
    const id = Date.now();
    setToast({ text, kind, id });
    setTimeout(() => setToast((t) => (t?.id === id ? null : t)), 3800);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite">{toast && <div className={`toast ${toast.kind === 'error' ? 'error' : ''}`}>{toast.text}</div>}</div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
