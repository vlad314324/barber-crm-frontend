import { useState } from 'react';
import { useLocale } from '../../i18n/LocaleContext';
import { platformAuthApi, PlatformSalon, PAYMENT_CURRENCIES } from '../../api/platformApi';
import { getErrorMessage } from '../../utils/errors';
import { getSalonStatus, daysUntil } from '../../utils/platformSalonStatus';
import Modal from '../Modal';
import SalonFunnelSection from './SalonFunnelSection';
import SalonUsageSection from './SalonUsageSection';
import SalonMessagingSection from './SalonMessagingSection';
import SalonPartnerSection from './SalonPartnerSection';

interface SalonDetailModalProps {
  salon: PlatformSalon;
  onClose: () => void;
  onUpdated: (salon: PlatformSalon) => void;
}

const PRESETS = [
  { days: 30, key: 'presetMonth' },
  { days: 90, key: 'presetQuarter' },
  { days: 180, key: 'presetHalfYear' },
  { days: 365, key: 'presetYear' },
] as const;

const todayStr = () => new Date().toISOString().slice(0, 10);

const SalonDetailModal = ({ salon, onClose, onUpdated }: SalonDetailModalProps) => {
  const { t, lang } = useLocale();

  const [paidAt, setPaidAt] = useState(salon.subscriptionPaidAt ? salon.subscriptionPaidAt.slice(0, 10) : todayStr());
  const [periodDays, setPeriodDays] = useState(salon.subscriptionPeriodDays || 30);
  // '' — тариф не змінювати
  const [plan, setPlan] = useState<'' | 'solo' | 'studio'>('');
  // Сума ручної оплати — необовʼязкова; з неї рахується комісія партнеру.
  const [amount, setAmount] = useState('');
  const [currency, setCurrency] = useState<string>('CZK');
  const [subSaving, setSubSaving] = useState(false);
  const [subError, setSubError] = useState('');

  const [commentText, setCommentText] = useState('');
  const [commentSaving, setCommentSaving] = useState(false);

  const [showDeactivateForm, setShowDeactivateForm] = useState(false);
  const [deactivateReason, setDeactivateReason] = useState('');
  const [deactivateSaving, setDeactivateSaving] = useState(false);

  const status = getSalonStatus(salon);
  const locale = lang === 'uk' ? 'uk-UA' : 'en-US';

  const handleSaveSubscription = async () => {
    setSubSaving(true);
    setSubError('');
    try {
      const updated = await platformAuthApi.updateSubscription(salon.id, {
        paidAt,
        periodDays: Number(periodDays),
        ...(plan ? { plan } : {}),
        ...(amount.trim() ? { amount: Number(amount.replace(',', '.')), currency } : {}),
      });
      onUpdated(updated);
      setAmount('');
    } catch (err) {
      setSubError(getErrorMessage(err) || 'Error');
    } finally {
      setSubSaving(false);
    }
  };

  const handleAddComment = async () => {
    if (!commentText.trim()) return;
    setCommentSaving(true);
    try {
      const updated = await platformAuthApi.addComment(salon.id, commentText.trim());
      onUpdated(updated);
      setCommentText('');
    } finally {
      setCommentSaving(false);
    }
  };

  const handleConfirmDeactivate = async () => {
    setDeactivateSaving(true);
    try {
      const updated = await platformAuthApi.deactivateSalon(salon.id, deactivateReason.trim() || undefined);
      onUpdated(updated);
      setShowDeactivateForm(false);
      setDeactivateReason('');
    } finally {
      setDeactivateSaving(false);
    }
  };

  const handleReactivate = async () => {
    const updated = await platformAuthApi.reactivateSalon(salon.id);
    onUpdated(updated);
  };

  return (
    <Modal isOpen onClose={onClose} title={t('platformAdmin.modalTitle', { name: salon.name })} size="lg">
      <div className="space-y-6">
        {/* Контакти власника */}
        <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
          <span className="text-ink-secondary">{t('platformAdmin.tableOwner')}: <span className="text-ink">{salon.ownerEmail}</span></span>
          {salon.ownerPhone && (
            <span className="text-ink-secondary">
              {t('registerSalon.ownerPhoneLabel')}: <a href={`tel:${salon.ownerPhone}`} className="text-brand font-medium hover:underline">{salon.ownerPhone}</a>
            </span>
          )}
        </div>

        {/* Воронка бронювання */}
        <SalonFunnelSection salonId={salon.id} />

        {/* Активність кабінету */}
        <div className="pt-5 border-t border-line">
          <SalonUsageSection salonId={salon.id} />
        </div>

        {/* Підписка */}
        <div className="pt-5 border-t border-line">
          <h3 className="text-sm font-semibold text-ink mb-3">{t('platformAdmin.subscriptionTitle')}</h3>
          <p className="text-sm text-ink-secondary mb-3">
            {t('platformAdmin.planLabel')}: <span className="font-medium text-ink">{salon.plan ? t(salon.plan === 'solo' ? 'billing.planSolo' : 'billing.planStudio') : '—'}</span>
            {salon.billingInterval && <span className="text-ink-muted"> · {t({ month: 'billing.monthly', half_year: 'billing.halfYearly', year: 'billing.yearly' }[salon.billingInterval])}</span>}
            {salon.billingStatus && <> · {t(`platformAdmin.billingStatus_${salon.billingStatus}`)}</>}
            {salon.trialEndsAt && salon.billingStatus === 'trialing' && <> · {t('platformAdmin.trialEndsLabel')} {new Date(salon.trialEndsAt).toLocaleDateString(locale)}</>}
            {salon.stripeStatus && <span className="text-ink-muted"> · Stripe: {salon.stripeStatus}</span>}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="field-label">{t('platformAdmin.paidAtLabel')}</label>
              <input type="date" className="field-input py-2.5" value={paidAt} onChange={e => setPaidAt(e.target.value)} />
            </div>
            <div>
              <label className="field-label">{t('platformAdmin.periodLabel')}</label>
              <input type="number" min={1} className="field-input py-2.5" value={periodDays} onChange={e => setPeriodDays(Number(e.target.value))} />
            </div>
          </div>
          <div className="mt-3">
            <label className="field-label">{t('platformAdmin.planLabel')}</label>
            <select className="field-input py-2.5" value={plan} onChange={e => setPlan(e.target.value as '' | 'solo' | 'studio')}>
              <option value="">{t('platformAdmin.planKeep')}</option>
              <option value="solo">{t('billing.planSolo')}</option>
              <option value="studio">{t('billing.planStudio')}</option>
            </select>
          </div>
          <div className="mt-3">
            <label className="field-label">{t('partners.paymentAmountLabel')}</label>
            <div className="flex gap-2">
              <input type="number" min={0} step="0.01" className="field-input py-2.5 flex-1" value={amount}
                onChange={e => setAmount(e.target.value)} placeholder="0" />
              <select className="field-input py-2.5 w-28" value={currency} onChange={e => setCurrency(e.target.value)}>
                {PAYMENT_CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <p className="text-xs text-ink-muted mt-1.5">{t(salon.referral ? 'partners.paymentAmountHintPartner' : 'partners.paymentAmountHint')}</p>
          </div>
          <div className="flex flex-wrap gap-2 mt-2">
            {PRESETS.map(p => (
              <button
                key={p.days}
                type="button"
                onClick={() => setPeriodDays(p.days)}
                className={`px-2.5 py-1 rounded-full text-xs font-medium transition-colors ${
                  periodDays === p.days ? 'bg-brand text-white' : 'bg-canvas-soft text-ink-secondary hover:text-ink'
                }`}
              >
                {t(`platformAdmin.${p.key}`)}
              </button>
            ))}
          </div>

          {salon.subscriptionExpiresAt && (
            <p className="text-sm text-ink-secondary mt-3">
              {t('platformAdmin.expiresOnLabel')}: <span className="font-medium text-ink">{new Date(salon.subscriptionExpiresAt).toLocaleDateString(locale)}</span>
              {status === 'expiringSoon' && <span className="text-amber-600 ml-1">({daysUntil(salon.subscriptionExpiresAt)}d)</span>}
            </p>
          )}
          {!salon.subscriptionExpiresAt && <p className="text-sm text-ink-muted mt-3">{t('platformAdmin.noSubscriptionSet')}</p>}

          {subError && <p className="text-sm text-red-600 mt-2">{subError}</p>}
          <button onClick={handleSaveSubscription} disabled={subSaving} className="btn btn-primary mt-3">
            {subSaving ? t('platformAdmin.saving') : t('platformAdmin.saveBtn')}
          </button>
        </div>

        {/* Партнер */}
        <div className="pt-5 border-t border-line">
          <SalonPartnerSection salon={salon} onUpdated={onUpdated} />
        </div>

        {/* Платні сповіщення клієнтам */}
        <div className="pt-5 border-t border-line">
          <SalonMessagingSection salon={salon} onUpdated={onUpdated} />
        </div>

        {/* Коментарі */}
        <div className="pt-5 border-t border-line">
          <h3 className="text-sm font-semibold text-ink mb-3">{t('platformAdmin.commentsTitle')}</h3>
          <div className="space-y-2 mb-3 max-h-48 overflow-y-auto">
            {salon.comments.length === 0 && <p className="text-sm text-ink-muted">{t('platformAdmin.noComments')}</p>}
            {salon.comments.map((c, i) => (
              <div key={i} className="bg-canvas-soft rounded-sm px-3 py-2">
                <div className="flex items-center justify-between text-xs text-ink-muted mb-1">
                  <span className="font-medium text-ink-secondary">{c.authorName}</span>
                  <span>{new Date(c.createdAt).toLocaleString(locale)}</span>
                </div>
                <p className="text-sm text-ink whitespace-pre-wrap">{c.text}</p>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <textarea
              className="field-input flex-1 py-2"
              rows={2}
              placeholder={t('platformAdmin.commentPlaceholder')}
              value={commentText}
              onChange={e => setCommentText(e.target.value)}
            />
            <button onClick={handleAddComment} disabled={commentSaving} className="btn btn-secondary self-end">
              {t('platformAdmin.addCommentBtn')}
            </button>
          </div>
        </div>

        {/* Деактивація */}
        <div className="pt-5 border-t border-line">
          <h3 className="text-sm font-semibold text-ink mb-3">{t('platformAdmin.deactivationTitle')}</h3>
          {salon.isActive ? (
            !showDeactivateForm ? (
              <button onClick={() => setShowDeactivateForm(true)} className="btn btn-danger">
                {t('platformAdmin.deactivateBtn')}
              </button>
            ) : (
              <div className="space-y-2">
                <label className="field-label">{t('platformAdmin.deactivateReasonLabel')}</label>
                <textarea
                  className="field-input py-2"
                  rows={2}
                  placeholder={t('platformAdmin.deactivateReasonPlaceholder')}
                  value={deactivateReason}
                  onChange={e => setDeactivateReason(e.target.value)}
                />
                <div className="flex gap-2">
                  <button onClick={handleConfirmDeactivate} disabled={deactivateSaving} className="btn btn-danger-solid">
                    {t('platformAdmin.deactivateConfirmBtn')}
                  </button>
                  <button onClick={() => setShowDeactivateForm(false)} className="btn btn-secondary">
                    {t('platformAdmin.cancelBtn')}
                  </button>
                </div>
              </div>
            )
          ) : (
            <div className="bg-red-50 border border-red-200 rounded-sm px-4 py-3 space-y-2">
              <p className="text-sm text-red-600">
                {t('platformAdmin.deactivatedBanner', {
                  date: salon.deactivatedAt ? new Date(salon.deactivatedAt).toLocaleDateString(locale) : '',
                  reason: salon.deactivationReason ? ` — ${salon.deactivationReason}` : '',
                })}
              </p>
              <button onClick={handleReactivate} className="btn btn-secondary">
                {t('platformAdmin.reactivateBtn')}
              </button>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default SalonDetailModal;
