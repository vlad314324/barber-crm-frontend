import { useState } from 'react';
import { useNavigate } from 'react-router';
import { UserCog } from 'lucide-react';
import { useLocale } from '../i18n/LocaleContext';
import { notificationApi } from '../api';
import type { Notification, ClientUpdateChange } from '../api/types';

interface Props {
  notification: Notification;
  onUpdated: (n: Notification) => void;
  onNavigate: () => void;
}

const FIELD_KEYS: Record<ClientUpdateChange['field'], string> = {
  name: 'notifications.clientUpdateName',
  email: 'notifications.clientUpdateEmail',
  instagram: 'notifications.clientUpdateInstagram',
  birthday: 'notifications.clientUpdateBirthday',
};

// client_update — клієнт при записі ввів дані, що відрізняються від картки
// (бекенд: utils/clientUpdateProposal.js). Адмін оновлює картку або лишає як є.
const ClientUpdateNotificationRow = ({ notification: n, onUpdated, onNavigate }: Props) => {
  const { t } = useLocale();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const resolve = async (action: 'apply' | 'dismiss') => {
    setBusy(true);
    setFailed(false);
    try {
      onUpdated(await notificationApi.resolveClientUpdate(n._id, action));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const openClient = () => {
    onNavigate();
    if (n.clientId) navigate(`/clients/${n.clientId}`);
  };

  return (
    <div className="flex items-start gap-3 px-4 py-3 hover:bg-canvas-soft transition-colors">
      <span className="w-8 h-8 rounded-full bg-brand-extra-soft text-brand flex items-center justify-center flex-shrink-0">
        <UserCog size={16} />
      </span>
      <div className="flex-1 min-w-0">
        <button onClick={openClient} className="block text-left">
          <span className="block text-sm font-semibold text-ink">{t('notifications.clientUpdateTitle')}</span>
          <span className="block text-xs text-ink-secondary mt-0.5">{t('notifications.clientUpdateLine', { name: n.clientName || '' })}</span>
        </button>
        <ul className="mt-1.5 space-y-1">
          {(n.changes || []).map(c => (
            <li key={c.field} className="text-xs text-ink-secondary break-words">
              <span className="text-ink-muted">{t(FIELD_KEYS[c.field])}: </span>
              <span className="line-through text-ink-muted">{c.from}</span>{' → '}
              <span className="font-medium text-ink">{c.to}</span>
            </li>
          ))}
        </ul>
        {n.resolution ? (
          <p className="text-xs text-ink-muted mt-2">
            {n.resolution === 'applied' ? t('notifications.clientUpdateApplied') : t('notifications.clientUpdateDismissed')}
          </p>
        ) : (
          <div className="flex gap-2 mt-2">
            <button disabled={busy} onClick={() => resolve('apply')} className="btn btn-primary text-xs px-3 py-1">
              {t('notifications.clientUpdateApply')}
            </button>
            <button disabled={busy} onClick={() => resolve('dismiss')} className="btn btn-secondary text-xs px-3 py-1">
              {t('notifications.clientUpdateKeep')}
            </button>
          </div>
        )}
        {failed && <p className="text-xs text-red-600 mt-1">{t('notifications.clientUpdateError')}</p>}
      </div>
      {!n.isRead && <span className="w-2 h-2 rounded-full bg-brand mt-1.5 flex-shrink-0" />}
    </div>
  );
};

export default ClientUpdateNotificationRow;
