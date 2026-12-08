import { useEffect, useState } from 'react';
import { useLocale } from '../../i18n/LocaleContext';
import {
  platformAuthApi, MessagingCountry, MessagingKind, PlatformSalon, PlatformSalonMessagingUsage,
} from '../../api/platformApi';
import { getErrorMessage } from '../../utils/errors';

const COUNTRIES: MessagingCountry[] = ['UA', 'CZ', 'PL', 'DE', 'OTHER'];
const KINDS: MessagingKind[] = ['confirmation', 'rescheduled', 'cancelled', 'reminder24', 'reminder2h'];

interface SalonMessagingSectionProps {
  salon: PlatformSalon;
  onUpdated: (salon: PlatformSalon) => void;
}

// Платна опція сповіщень клієнтам. Салон сам купує повідомлення через
// Stripe; тут власник платформи вмикає опцію, задає країну, нараховує чи
// списує повідомлення вручну (подарунок, оплата готівкою) і бачить історію.
const SalonMessagingSection = ({ salon, onUpdated }: SalonMessagingSectionProps) => {
  const { t } = useLocale();
  const [enabled, setEnabled] = useState(salon.messaging.enabled);
  const [country, setCountry] = useState<MessagingCountry | null>(salon.messaging.country);
  const [grant, setGrant] = useState('');
  const [grantNote, setGrantNote] = useState('');
  const [granting, setGranting] = useState(false);
  const [kinds, setKinds] = useState(salon.messaging.kinds);
  const [usage, setUsage] = useState<PlatformSalonMessagingUsage | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadUsage = () => platformAuthApi.getSalonMessagingUsage(salon.id)
    .then(data => {
      setUsage(data);
      setCountry(current => current ?? data.suggestedCountry);
    })
    .catch(() => setUsage(null));

  useEffect(() => {
    loadUsage();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [salon.id]);

  const grantValue = Number(grant);
  const handleGrant = async () => {
    if (!Number.isInteger(grantValue) || grantValue === 0) return;
    setGranting(true);
    setError('');
    try {
      onUpdated(await platformAuthApi.grantCredits(salon.id, grantValue, grantNote.trim() || undefined));
      setGrant('');
      setGrantNote('');
      await loadUsage();
    } catch (err) {
      setError(getErrorMessage(err) || 'Error');
    } finally {
      setGranting(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      onUpdated(await platformAuthApi.updateMessaging(salon.id, { enabled, country, kinds }));
    } catch (err) {
      setError(getErrorMessage(err) || 'Error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h3 className="text-sm font-semibold text-ink mb-3">{t('platformAdmin.messagingTitle')}</h3>

      <label className="flex items-center gap-2 text-sm text-ink mb-3">
        <input type="checkbox" checked={enabled} onChange={e => setEnabled(e.target.checked)} />
        {t('platformAdmin.messagingEnable')}
      </label>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="field-label">{t('platformAdmin.messagingCountry')}</label>
          <select className="field-input py-2.5" value={country ?? ''} onChange={e => setCountry(e.target.value as MessagingCountry)}>
            {COUNTRIES.map(c => <option key={c} value={c}>{t(`platformAdmin.messagingCountry_${c}`)}</option>)}
          </select>
        </div>
        <div>
          <p className="field-label">{t('platformAdmin.messagingBalance')}</p>
          <p className={`text-lg font-semibold py-1.5 ${salon.messaging.credits === 0 ? 'text-red-600' : 'text-ink'}`}>
            {salon.messaging.credits}
          </p>
        </div>
      </div>

      <p className="text-xs text-ink-muted mt-2">{t('platformAdmin.messagingProvidersHint')}</p>

      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2">
        {KINDS.map(kind => (
          <label key={kind} className="flex items-center gap-2 text-sm text-ink-secondary">
            <input
              type="checkbox"
              checked={kinds[kind]}
              onChange={e => setKinds(prev => ({ ...prev, [kind]: e.target.checked }))}
            />
            {t(`platformAdmin.messagingKind_${kind}`)}
          </label>
        ))}
      </div>

      {usage && (
        <div className="bg-canvas-soft rounded-sm px-3 py-2 mt-3 text-sm text-ink-secondary space-y-1">
          <p>
            {t('platformAdmin.messagingUsed', { period: usage.period })}:{' '}
            <span className="font-medium text-ink">{usage.used}</span>
          </p>
          <p>{t('platformAdmin.messagingBreakdown', {
            viber: usage.viber, sms: usage.sms, failed: usage.failed, pending: usage.pending,
          })}</p>
          <p>{t('platformAdmin.messagingCost')}:{' '}
            <span className="font-medium text-ink">
              {[usage.cost.UAH ? `${usage.cost.UAH} ₴` : null, usage.cost.EUR ? `€${usage.cost.EUR}` : null].filter(Boolean).join(' + ') || '0'}
            </span>
          </p>
        </div>
      )}

      {error && <p className="text-sm text-red-600 mt-2">{error}</p>}
      <button onClick={handleSave} disabled={saving} className="btn btn-primary mt-3">
        {saving ? t('platformAdmin.saving') : t('platformAdmin.saveBtn')}
      </button>

      {/* Ручне нарахування / списання повідомлень */}
      <div className="mt-5 grid grid-cols-1 sm:grid-cols-[8rem_1fr_auto] gap-2 sm:items-end">
        <div>
          <label className="field-label">{t('platformAdmin.messagingGrant')}</label>
          <input type="number" step={1} className="field-input py-2.5" value={grant} onChange={e => setGrant(e.target.value)} />
        </div>
        <div>
          <label className="field-label">{t('platformAdmin.messagingGrantNote')}</label>
          <input type="text" maxLength={300} className="field-input py-2.5" value={grantNote} onChange={e => setGrantNote(e.target.value)} />
        </div>
        <button onClick={handleGrant} disabled={granting || !Number.isInteger(grantValue) || grantValue === 0} className="btn btn-secondary">
          {t('platformAdmin.messagingGrantBtn')}
        </button>
      </div>

      {usage && usage.creditHistory.length > 0 && (
        <div className="mt-3">
          <p className="text-xs font-semibold text-ink-muted uppercase tracking-wide mb-1">{t('platformAdmin.messagingCreditHistory')}</p>
          <ul className="divide-y divide-line text-sm">
            {usage.creditHistory.map(tx => (
              <li key={tx.id} className="py-1.5 flex items-center gap-3">
                <span className="text-ink-muted w-24 shrink-0">{new Date(tx.createdAt).toLocaleDateString()}</span>
                <span className="flex-1 text-ink-secondary truncate">
                  {tx.type === 'purchase' ? t('sms.txPurchase') : (tx.note || t(tx.credits < 0 ? 'sms.txManualMinus' : 'sms.txManual'))}
                </span>
                <span className={`font-medium ${tx.credits < 0 ? 'text-red-600' : 'text-ink'}`}>{tx.credits > 0 ? '+' : ''}{tx.credits}</span>
                {tx.amount != null && tx.currency && (
                  <span className="text-ink-muted w-20 text-right">{(tx.amount / 100).toFixed(2)} {tx.currency.toUpperCase()}</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};

export default SalonMessagingSection;
