import { EVENT_KIND } from '../constants';
import { daysUntil, formatDate, formatDateTime } from '../format';
import type { CaseEvent, Membership, SiteSettings, UserProfile } from '../types';
import { notifyOnce } from './core';

/**
 * Early warning (§14-ب). Generated when the member opens their dashboard: each reminder has a
 * deterministic id, so it is created only once per membership period / expiry date / event.
 * A scheduled server job (Cloud Functions, Blaze plan) can later send the same reminders by email/SMS.
 */
export async function runDoctorReminders(
  profile: UserProfile,
  membership: Membership | null,
  events: CaseEvent[],
  settings: Pick<SiteSettings, 'renewalReminderDays'>,
) {
  const jobs: Array<Promise<boolean>> = [];
  const uid = profile.uid;

  if (membership && membership.status === 'active') {
    const left = daysUntil(membership.endAt);
    if (left < 0) {
      jobs.push(notifyOnce(`rem-expired-${uid}-${membership.endAt}`, uid, 'انتهت عضويتك', 'جدّد اشتراكك لاستعادة مزايا العضوية والخدمات المشمولة.', '/doctor/membership'));
    } else if (left <= settings.renewalReminderDays) {
      jobs.push(
        notifyOnce(
          `rem-renew-${uid}-${membership.endAt}`,
          uid,
          'اقترب موعد تجديد عضويتك',
          `تنتهي عضويتك ${membership.packageCode} في ${formatDate(membership.endAt)}.`,
          '/doctor/membership',
        ),
      );
    }
  }

  const expiryChecks: Array<[string, string, string]> = [
    ['license', profile.licenseExpiry, 'رخصة مزاولة المهنة'],
    ['insurance', profile.insuranceStatus !== 'none' ? profile.insuranceExpiry : '', 'التأمين / الاشتراك في الصندوق'],
  ];
  for (const [key, date, label] of expiryChecks) {
    if (!date) continue;
    const left = daysUntil(date);
    if (left <= 30) {
      jobs.push(
        notifyOnce(
          `rem-${key}-${uid}-${date}`,
          uid,
          left < 0 ? `انتهت صلاحية ${label}` : `${label} تنتهي قريباً`,
          `تاريخ الانتهاء المسجّل: ${formatDate(date)}. حدّث بياناتك من ملفك المهني.`,
          '/doctor/profile',
        ),
      );
    }
  }

  const soon = Date.now() + 2 * 86400000;
  for (const ev of events) {
    if (ev.cancelled || ev.at < Date.now() || ev.at > soon) continue;
    jobs.push(
      notifyOnce(
        `rem-event-${ev.id}`,
        uid,
        `تذكير: ${EVENT_KIND[ev.kind].label} قريب`,
        `${ev.title} — ${formatDateTime(ev.at)}${ev.location ? ` — ${ev.location}` : ''}`,
        `/doctor/requests/${ev.requestId}`,
      ),
    );
  }

  const results = await Promise.all(jobs);
  return results.filter(Boolean).length;
}
