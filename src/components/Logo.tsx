import { Link } from 'react-router-dom';
import { tr } from '../lib/i18n';

export function ShieldMark({ size = 36, onDark = false }: { size?: number; onDark?: boolean }) {
  const body = onDark ? '#FFFFFF' : '#0B2545';
  const fold = onDark ? '#D5E1EF' : '#1B406F';
  const plus = onDark ? '#0B2545' : '#FFFFFF';
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true">
      <path d="M32 4L55 11.5V29C55 43.5 45.5 54.5 32 60C18.5 54.5 9 43.5 9 29V11.5Z" fill={body} />
      <path d="M32 4L55 11.5V29C55 43.5 45.5 54.5 32 60Z" fill={fold} />
      <path d="M28 18H36V27H45V35H36V44H28V35H19V27H28Z" fill={plus} />
    </svg>
  );
}

export function Wordmark({ size = 20 }: { size?: number }) {
  return (
    <span className="wordmark" style={{ fontSize: size }}>
      <b>MED</b>
      <span>LAW</span>
    </span>
  );
}

export function Logo({ to = '/', onDark = false, size = 36 }: { to?: string; onDark?: boolean; size?: number }) {
  return (
    <Link to={to} className="brand" aria-label={tr('MedLaw — الصفحة الرئيسية')} style={onDark ? { color: '#fff' } : undefined}>
      <ShieldMark size={size} onDark={onDark} />
      <Wordmark size={Math.round(size * 0.56)} />
    </Link>
  );
}
