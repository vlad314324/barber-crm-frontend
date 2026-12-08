import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Check, CreditCard, Users } from 'lucide-react';
import { billingApi } from '../../api';
import type { BillingInterval, BillingPlan } from '../../api/types';
import { useBilling, notifyBillingChanged } from '../../hooks/useBilling';
import { useLocale } from '../../i18n/LocaleContext';
import { getErrorMessage } from '../../utils/errors';

const PLANS: BillingPlan[] = ['solo', 'studio'];
const INTERVALS: BillingInterval[] = ['month', 'half_year', 'year'];
const MONTHS: Record<BillingInterval, number> = { month: 1, half_year: 6, year: 12 };
const INTERVAL_LABEL: Record<BillingInterval, string> = { month: 'billing.monthly', half_year: 'billing.halfYearly', year: 'billing.yearly' };
const INTERVAL_PER: Record<BillingInterval, string> = { month: 'billing.perMonth', half_year: 'billing.perHalfYear', year: 'billing.perYear' };
// Після повернення з оплати webhook Stripe приходить за кілька секунд —
// кілька разів перечитуємо стан, поки він не оновиться.
const POLL_MS = 3000;
const POLL_TIMES = 5;

// Налаштування → Підписка (лише адмін): стан, вибір тарифу, кабінет Stripe.
const BillingTab = () => {
  const { billing, loading, reload } = useBilling();
  const { t, lang } = useLocale();
  const [searchParams, setSearchParams] = useSearchParams();
  const [interval, setInterval] = useState<BillingInterval>('month');
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'info' | 'error'; text: string } | null>(null);

  useEffect(() => {
    if (billing?.interval) setInterval(billing.interval);
  }, [billing?.interval]);

  // Повернення зі Stripe Checkout: ?billing=success|cancel
  useEffect(() => {
    const result = searchParams.get('billing');
    if (!result) return;
    if (result === 'success') {
      setNotice({ kind: 'ok', text: t('billing.successMsg') });
      let n = 0;
      const timer = window.setInterval(() => {
        n += 1;
        reload();
        notifyBillingChanged();
        if (n >= POLL_TIMES) window.clearInterval(timer);
      }, POLL_MS);
      return () => window.clearInterval(timer);
    }
    if (result === 'cancel') setNotice({ kind: 'info', text: t('billing.cancelMsg') });
    const next = new URLSearchParams(searchParams);
    next.delete('billing');
    setSearchParams(next, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <div className="ds-card p-6 text-sm text-ink-muted">{t('common.loading')}</div>;
  if (!billing) return <div className="ds-card p-6 text-sm text-red-600">{t('billing.error')}</div>;

  const locale = lang === 'uk' ? 'uk-UA' : 'en-GB';
  const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }) : '');
  const fmtMoney = (amount: number, currency: string) =>
    new Intl.NumberFormat(locale, { style: 'currency', currency: currency.toUpperCase(), maximumFractionDigits: amount % 100 === 0 ? 0 : 2 }).format(amount / 100);
  const planName = (p: BillingPlan) => t(p === 'solo' ? 'billing.planSolo' : 'billing.planStudio');
  // Пропонуємо лише періоди, для яких налаштовано ціну.
  const intervals = INTERVALS.filter(i => PLANS.some(p => billing.prices[p]?.[i]));
  // Знижка періоду порівняно з помісячною оплатою (за першим тарифом із сумами).
  const discountOf = (i: BillingInterval) => {
    if (i === 'month') return 0;
    for (const p of PLANS) {
      const m = billing.prices[p]?.month, x = billing.prices[p]?.[i];
      if (m?.amount && x?.amount && m.currency === x.currency) return Math.round((1 - x.amount / (m.amount * MONTHS[i])) * 100);
    }
    return 0;
  };

  const statusText = {
    trialing: t('billing.statusTrialing', { date: fmtDate(billing.trialEndsAt) }),
    active: t('billing.statusActive', { date: fmtDate(billing.subscriptionExpiresAt) }),
    past_due: t('billing.statusPastDue'),
    grace: t('billing.statusGrace', { date: fmtDate(billing.readOnlyFrom) }),
    read_only: t('billing.statusReadOnly'),
  }[billing.status];
  const statusTone = billing.status === 'trialing' || billing.status === 'active' ? 'text-ink' : 'text-red-600';

  const choosePlan = async (plan: BillingPlan) => {
    if (billing.hasLiveSubscription && !window.confirm(t('billing.confirmChange', { plan: planName(plan) }))) return;
    setBusy(plan); setNotice(null);
    try {
      const res = await billingApi.checkout(plan, interval);
      if (res.url) {
        setNotice({ kind: 'info', text: t('billing.redirecting') });
        window.location.href = res.url;
        return;
      }
      setNotice({ kind: 'ok', text: t('billing.changedMsg') });
      await reload();
      notifyBillingChanged();
    } catch (err) {
      setNotice({ kind: 'error', text: getErrorMessage(err) || t('billing.error') });
    } finally {
      setBusy(null);
    }
  };

  const openPortal = async () => {
    setBusy('portal'); setNotice(null);
    try {
      const { url } = await billingApi.portal();
      window.location.href = url;
    } catch (err) {
      setNotice({ kind: 'error', text: getErrorMessage(err) || t('billing.error') });
      setBusy(null);
    }
  };

  const noticeClass = {
    ok: 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-900 dark:text-emerald-200',
    info: 'bg-canvas-soft border-line text-ink-secondary',
    error: 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/40 dark:border-red-900 dark:text-red-200',
  };

  return (
    <div className="space-y-4 max-w-3xl">
      {notice && <div className={`rounded-sm border px-4 py-3 text-sm ${noticeClass[notice.kind]}`}>{notice.text}</div>}

      <div className="ds-card p-6 space-y-2">
        <h2 className="text-lg font-semibold text-ink">{t('billing.title')}</h2>
        <p className="text-sm text-ink-secondary">
          {t('billing.currentPlan')}: <span className="font-medium text-ink">{planName(billing.plan || billing.effectivePlan)}</span>
          {billing.plan && billing.interval && <span className="text-ink-muted"> · {t(INTERVAL_PER[billing.interval])}</span>}
        </p>
        <p className={`text-sm ${statusTone}`}>{statusText}</p>
        <p className="text-sm text-ink-secondary flex items-center gap-1.5">
          <Users size={14} /> {t('billing.masters', { active: billing.masters.active, limit: billing.masters.limit })}
        </p>
        {billing.trialing && !billing.hasLiveSubscription && <p className="text-xs text-ink-muted">{t('billing.trialNote')}</p>}
      </div>

      {!billing.onlinePaymentsEnabled ? (
        <div className="ds-card p-6 text-sm text-ink-secondary">{t('billing.notConfigured')}</div>
      ) : (
        <>
          <div className="flex gap-1 bg-canvas-soft p-1 rounded-sm w-fit" role="radiogroup">
            {intervals.map(i => (
              <button key={i} type="button" role="radio" aria-checked={interval === i} onClick={() => setInterval(i)}
                className={`px-4 py-2 rounded-xs text-sm font-medium transition-all ${interval === i ? 'bg-surface text-brand-dark shadow-sm' : 'text-ink-secondary hover:text-ink'}`}>
                {t(INTERVAL_LABEL[i])}
                {discountOf(i) > 0 && <span className="ml-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">−{discountOf(i)}%</span>}
              </button>
            ))}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {PLANS.map(plan => {
              const price = billing.prices[plan]?.[interval];
              const isCurrent = billing.hasLiveSubscription && billing.plan === plan && billing.interval === interval;
              const tooSmall = billing.masters.active > billing.planLimits[plan];
              const disabled = !price || isCurrent || tooSmall || busy !== null;
              return (
                <div key={plan} className={`ds-card p-6 flex flex-col gap-3 ${isCurrent ? 'ring-2 ring-brand' : ''}`}>
                  <div>
                    <h3 className="text-base font-semibold text-ink">{planName(plan)}</h3>
                    <p className="text-sm text-ink-secondary">
                      {plan === 'solo' ? t('billing.planSoloDesc') : t('billing.planStudioDesc', { n: billing.planLimits.studio })}
                    </p>
                  </div>
                  {price?.amount != null && price.currency && (
                    <p className="text-2xl font-bold text-ink">
                      {fmtMoney(price.amount, price.currency)}
                      <span className="text-sm font-normal text-ink-muted"> / {t(`billing.unit_${interval}`)}</span>
                    </p>
                  )}
                  {price?.amount != null && price.currency && interval !== 'month' && (
                    <p className="-mt-2 text-xs text-ink-muted">
                      {t('billing.perMonthEquivalent', { amount: fmtMoney(Math.round(price.amount / MONTHS[interval] / 100) * 100, price.currency) })}
                    </p>
                  )}
                  {tooSmall && plan === 'solo' && <p className="text-xs text-amber-700 dark:text-amber-300">{t('billing.soloTooSmall')}</p>}
                  <button type="button" disabled={disabled} onClick={() => choosePlan(plan)}
                    className={`btn ${isCurrent ? 'btn-secondary' : 'btn-primary'} mt-auto`}>
                    {isCurrent
                      ? <><Check size={16} /> {t('billing.current')}</>
                      : busy === plan ? t('billing.redirecting')
                      : billing.hasLiveSubscription ? t('billing.switchTo') : t('billing.choose')}
                  </button>
                </div>
              );
            })}
          </div>

          {billing.hasStripeCustomer && (
            <div className="ds-card p-6 flex flex-col sm:flex-row sm:items-center gap-3">
              <p className="text-sm text-ink-secondary flex-1">{t('billing.manageHint')}</p>
              <button type="button" onClick={openPortal} disabled={busy !== null} className="btn btn-secondary whitespace-nowrap">
                <CreditCard size={16} /> {t('billing.manage')}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default BillingTab;
