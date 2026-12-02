import { getMembership, listMyPayments } from '../../lib/api/billing';
import { getSettings, listMyNotifications } from '../../lib/api/core';
import { listMyEvents } from '../../lib/api/events';
import { listMyRequests } from '../../lib/api/requests';
import { useAuth } from '../../lib/auth';
import { useLoad } from '../../lib/hooks';
import { localizeSettings } from '../../lib/settings';

/** Everything the doctor's pages need about the signed-in doctor, loaded in parallel. */
export function useDoctorData() {
  const { profile } = useAuth();
  const uid = profile?.uid ?? '';
  return useLoad(async () => {
    const [membership, requests, notifications, payments, settings, events] = await Promise.all([
      getMembership(uid),
      listMyRequests(uid),
      listMyNotifications(uid),
      listMyPayments(uid),
      getSettings(),
      listMyEvents('doctor', uid),
    ]);
    return { membership, requests, notifications, payments, settings: localizeSettings(settings), events };
  }, [uid]);
}
