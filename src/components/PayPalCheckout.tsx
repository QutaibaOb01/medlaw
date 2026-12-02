import { useEffect, useRef, useState } from 'react';
import { isDemoMode, paypalConfig } from '../config';
import { randomCode } from '../lib/format';
import { Icon } from './Icon';
import { Alert, Spinner } from './ui';
import { tr } from '../lib/i18n';

/* Minimal typing for the PayPal JS SDK (https://developer.paypal.com/sdk/js/). */
interface PayPalActions {
  order: {
    create: (order: unknown) => Promise<string>;
    capture: () => Promise<{ id: string; status: string }>;
  };
}
interface PayPalNamespace {
  Buttons: (opts: {
    style?: Record<string, string>;
    createOrder: (data: unknown, actions: PayPalActions) => Promise<string>;
    onApprove: (data: { orderID: string }, actions: PayPalActions) => Promise<void>;
    onError?: (err: unknown) => void;
    onCancel?: () => void;
  }) => { render: (el: HTMLElement) => Promise<void>; close?: () => void };
}

declare global {
  interface Window {
    paypal?: PayPalNamespace;
  }
}

let sdkPromise: Promise<PayPalNamespace> | null = null;

function loadPayPal(clientId: string): Promise<PayPalNamespace> {
  if (window.paypal) return Promise.resolve(window.paypal);
  sdkPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=USD&intent=capture&components=buttons&disable-funding=paylater,venmo`;
    s.async = true;
    s.onload = () => (window.paypal ? resolve(window.paypal) : reject(new Error('PayPal SDK unavailable')));
    s.onerror = () => {
      sdkPromise = null;
      reject(new Error('PayPal SDK failed to load'));
    };
    document.head.appendChild(s);
  });
  return sdkPromise;
}

/**
 * PayPal Smart Buttons. PayPal does not process Jordanian dinars, so the charge is in USD.
 * Payments go to the PayPal account that owns the Client ID (configured: info@pioneersint.com).
 * The captured order ID is recorded and an admin confirms it before the membership is activated.
 */
export function PayPalCheckout({
  amountUsd,
  description,
  referenceId,
  onApproved,
}: {
  amountUsd: number;
  description: string;
  referenceId: string;
  onApproved: (orderId: string) => Promise<void> | void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const approvedRef = useRef(onApproved);
  approvedRef.current = onApproved;
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (isDemoMode || !paypalConfig.clientId) return;
    let cancelled = false;
    let buttons: { close?: () => void } | null = null;
    setState('loading');
    loadPayPal(paypalConfig.clientId)
      .then((paypal) => {
        if (cancelled || !ref.current) return;
        ref.current.innerHTML = '';
        const instance = paypal.Buttons({
          style: { layout: 'vertical', color: 'gold', shape: 'pill', label: 'pay' },
          createOrder: (_data, actions) =>
            actions.order.create({
              intent: 'CAPTURE',
              purchase_units: [
                {
                  reference_id: referenceId,
                  description,
                  amount: { currency_code: 'USD', value: amountUsd.toFixed(2) },
                  payee: { email_address: paypalConfig.payeeEmail },
                },
              ],
              application_context: { shipping_preference: 'NO_SHIPPING', brand_name: 'MedLaw' },
            }),
          onApprove: async (data, actions) => {
            const capture = await actions.order.capture();
            await approvedRef.current(capture.id || data.orderID);
          },
          onError: (err) => {
            console.error(err);
            setMessage(tr('تعذّر إتمام الدفع عبر PayPal. لم يتم خصم أي مبلغ، حاول مرة أخرى.'));
          },
        });
        buttons = instance;
        return instance.render(ref.current).then(() => !cancelled && setState('ready'));
      })
      .catch(() => !cancelled && setState('error'));
    return () => {
      cancelled = true;
      buttons?.close?.();
    };
  }, [amountUsd, description, referenceId]);

  if (isDemoMode) {
    return (
      <button type="button" className="btn btn-block btn-lg" style={{ background: '#FFC439', color: '#111' }} onClick={() => onApproved(`DEMO-${randomCode(10)}`)}>
        <Icon name="card" />
        {tr('الدفع عبر PayPal (محاكاة في النسخة التجريبية)')}</button>
    );
  }

  if (!paypalConfig.clientId) {
    return (
      <Alert kind="warning" title={tr('الدفع الإلكتروني عبر PayPal قيد التفعيل')}>
        {tr('يمكنك حالياً الدفع بالتحويل البنكي، أو التواصل معنا لإتمام الاشتراك.')}</Alert>
    );
  }

  return (
    <div className="stack" style={{ gap: 10 }}>
      {state === 'loading' && <Spinner label={tr('جارٍ تحميل PayPal')} />}
      {state === 'error' && <Alert kind="danger">{tr('تعذّر تحميل PayPal. تحقق من الاتصال ثم حدّث الصفحة.')}</Alert>}
      {message && <Alert kind="danger">{message}</Alert>}
      <div ref={ref} />
    </div>
  );
}
