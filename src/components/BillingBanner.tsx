import { useNavigate } from 'react-router';
import { AlertTriangle, Clock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLocale } from '../i18n/LocaleContext';
import { useBilling } from '../hooks/useBilling';

const DAY_MS = 24 * 60 * 60 * 1000;
// Скільки днів до кінця пробного періоду вже показувати нагадування.
const TRIAL_BANNER_DAYS = 7;

// Банер над сторінками CRM: кінець пробного періоду, невдала оплата,
// пільговий період, режим лише перегляду. Кнопка «Оплатити» — лише адміну.
const BillingBanner = () => {
  const { billing } = useBilling();
  const { user } = useAuth();
  const { t, lang } = useLocale();
  const navigate = useNavigate();
  if (!billing) return null;

  const isAdmin = user?.role === 'admin';
  const fmt = (d: string | null) => (d ? new Date(d).toLocaleDateString(lang === 'uk' ? 'uk-UA' : 'en-GB', { day: 'numeric', month: 'long' }) : '');

  let message: string | null = null;
  let severe = false;
  if (billing.status === 'read_only') {
    message = t('billing.bannerReadOnly'); severe = true;
  } else if (billing.status === 'grace') {
    message = t('billing.bannerGrace', { date: fmt(billing.readOnlyFrom) }); severe = true;
  } else if (billing.status === 'past_due') {
    message = t('billing.bannerPastDue'); severe = true;
  } else if (billing.status === 'trialing' && billing.trialEndsAt && !billing.hasLiveSubscription) {
    const days = Math.ceil((new Date(billing.trialEndsAt).getTime() - Date.now()) / DAY_MS);
    if (days <= TRIAL_BANNER_DAYS) message = days <= 0 ? t('billing.bannerTrialToday') : t('billing.bannerTrial', { days });
  }
  if (!message) return null;

  const Icon = severe ? AlertTriangle : Clock;
  return (
    <div className={`mb-4 rounded-sm border px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3 text-sm ${
      severe
        ? 'bg-red-50 border-red-200 text-red-800 dark:bg-red-950/40 dark:border-red-900 dark:text-red-200'
        : 'bg-amber-50 border-amber-200 text-amber-900 dark:bg-amber-950/40 dark:border-amber-900 dark:text-amber-200'
    }`}>
      <Icon size={18} className="shrink-0" />
      <p className="flex-1">
        {message}
        {!isAdmin && <> {t('billing.bannerAskOwner')}</>}
      </p>
      {isAdmin && (
        <button type="button" onClick={() => navigate('/settings?tab=billing')} className="btn btn-primary whitespace-nowrap">
          {t('billing.bannerAction')}
        </button>
      )}
    </div>
  );
};

export default BillingBanner;
