import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Check, MessageSquare, ShoppingCart } from 'lucide-react';
import { smsCreditsApi } from '../../api';
import type { SmsCreditsInfo, SmsKind } from '../../api/types';
import { useLocale } from '../../i18n/LocaleContext';
import { getErrorMessage } from '../../utils/errors';

const KINDS: SmsKind[] = ['confirmation', 'rescheduled', 'cancelled', 'reminder24', 'reminder2h'];
// Після повернення з оплати webhook Stripe приходить за кілька секунд —
// кілька разів перечитуємо баланс.
const POLL_MS = 3000;
const POLL_TIMES = 5;

// Налаштування → Сповіщення (лише адмін): баланс повідомлень, покупка через
// Stripe, які сповіщення надсилати, історія поповнень.
const SmsCreditsCard = () => {
  const { t, lang } = useLocale();
  const [searchParams, setSearchParams] = useSearchParams();
  const [info, setInfo] = useState<SmsCreditsInfo | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [quantity, setQuantity] = useState(300);
  const [busy, setBusy] = useState(false);
  const [kindsSaved, setKindsSaved] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'info' | 'error'; text: string } | null>(null);

  const load = () => smsCreditsApi.get()
    .then(data => { setInfo(data); setLoadError(false); })
    .catch(() => setLoadError(true));

  useEffect(() => { load(); }, []);

  // Повернення зі Stripe Checkout: ?sms=success|cancel
  useEffect(() => {
    const result = searchParams.get('sms');
    if (!result) return;
    if (result === 'success') setNotice({ kind: 'ok', text: t('sms.successMsg') });
    if (result === 'cancel') setNotice({ kind: 'info', text: t('sms.cancelMsg') });
    const next = new URLSearchParams(searchParams);
    next.delete('sms');
    setSearchParams(next, { replace: true });
    if (result !== 'success') return;
    let n = 0;
    const timer = window.setInterval(() => {
      n += 1;
      load();
      if (n >= POLL_TIMES) window.clearInterval(timer);
    }, POLL_MS);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loadError) return <div className="ds-card p-5 text-sm text-red-600">{t('sms.error')}</div>;
  if (!info) return <div className="ds-card p-5 text-sm text-ink-muted">{t('common.loading')}</div>;

  const locale = lang === 'uk' ? 'uk-UA' : 'en-GB';
  const currency = info.price?.currency?.toUpperCase();
  // amount — у мінімальних одиницях валюти (90 = 0,90 Kč)
  const fmtMoney = (minor: number, digits = 2) => currency
    ? new Intl.NumberFormat(locale, { style: 'currency', currency, minimumFractionDigits: 0, maximumFractionDigits: digits }).format(minor / 100)
    : '';
  const unit = info.price?.amount ?? null;
  const validQuantity = Number.isInteger(quantity) && quantity >= info.minPurchase && quantity <= info.maxPurchase;
  const low = info.credits < info.lowBalance;

  const buy = async () => {
    if (!validQuantity) return;
    setBusy(true); setNotice(null);
    try {
      const { url } = await smsCreditsApi.checkout(quantity);
      setNotice({ kind: 'info', text: t('sms.redirecting') });
      window.location.href = url;
    } catch (err) {
      setNotice({ kind: 'error', text: getErrorMessage(err) || t('sms.error') });
      setBusy(false);
    }
  };

  const toggleKind = async (kind: SmsKind, value: boolean) => {
    const kinds = { ...info.kinds, [kind]: value };
    setInfo({ ...info, kinds });
    setKindsSaved(false);
    try {
      const res = await smsCreditsApi.setKinds(kinds);
      setInfo(prev => (prev ? { ...prev, kinds: res.kinds } : prev));
      setKindsSaved(true);
    } catch (err) {
      setNotice({ kind: 'error', text: getErrorMessage(err) || t('sms.error') });
      load();
    }
  };

  const noticeClass = {
    ok: 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/40 dark:border-emerald-900 dark:text-emerald-200',
    info: 'bg-canvas-soft border-line text-ink-secondary',
    error: 'bg-red-50 border-red-200 text-red-700 dark:bg-red-950/40 dark:border-red-900 dark:text-red-200',
  };

  return (
    <div className="ds-card p-5 space-y-5">
      <div>
        <h2 className="text-base font-semibold text-ink flex items-center gap-2">
          <MessageSquare size={18} className="text-brand" /> {t('sms.title')}
        </h2>
        <p className="text-sm text-ink-muted mt-0.5">{t('sms.desc')}</p>
      </div>

      {notice && <div className={`rounded-sm border px-4 py-3 text-sm ${noticeClass[notice.kind]}`}>{notice.text}</div>}

      {/* Баланс */}
      <div className="bg-canvas-soft rounded-sm px-4 py-3">
        <p className="text-xs uppercase tracking-wide text-ink-muted">{t('sms.balance')}</p>
        <p className={`text-2xl font-bold ${info.credits === 0 ? 'text-red-600' : 'text-ink'}`}>
          {t('sms.messages', { n: info.credits.toLocaleString(locale) })}
          {unit != null && info.credits > 0 && (
            <span className="text-sm font-normal text-ink-muted"> ({t('sms.worth', { amount: fmtMoney(info.credits * unit) })})</span>
          )}
        </p>
        <p className="text-xs text-ink-muted mt-1">{t('sms.usedThisMonth', { n: info.usedThisMonth })}</p>
      </div>
      {info.credits === 0
        ? <p className="text-sm text-red-600">{t('sms.emptyWarning')}</p>
        : low && <p className="text-sm text-amber-700 dark:text-amber-300">{t('sms.lowWarning')}</p>}

      {/* Покупка */}
      <div>
        <h3 className="text-sm font-semibold text-ink mb-2">{t('sms.buyTitle')}</h3>
        {!info.purchaseAvailable ? (
          <p className="text-sm text-ink-muted">{t('sms.notAvailable')}</p>
        ) : (
          <div className="space-y-3">
            {unit != null && <p className="text-sm text-ink-secondary">{t('sms.pricePerMessage', { price: fmtMoney(unit, 3) })}</p>}
            <div className="flex flex-wrap gap-2">
              {info.quickPacks.map(n => (
                <button key={n} type="button" onClick={() => setQuantity(n)}
                  className={`btn ${quantity === n ? 'btn-primary' : 'btn-secondary'}`}>
                  {n.toLocaleString(locale)}
                </button>
              ))}
            </div>
            <div className="flex flex-col sm:flex-row sm:items-end gap-3">
              <div className="flex-1">
                <label className="field-label" htmlFor="sms-quantity">{t('sms.quantity')}</label>
                <input id="sms-quantity" type="number" inputMode="numeric" min={info.minPurchase} max={info.maxPurchase} step={1}
                  className="field-input py-2.5" value={Number.isNaN(quantity) ? '' : quantity}
                  onChange={e => setQuantity(Math.floor(Number(e.target.value)))} />
                <p className={`text-xs mt-1 ${validQuantity ? 'text-ink-muted' : 'text-red-600'}`}>
                  {t('sms.quantityHint', { min: info.minPurchase, max: info.maxPurchase.toLocaleString(locale) })}
                </p>
              </div>
              <button type="button" onClick={buy} disabled={!validQuantity || busy} className="btn btn-primary whitespace-nowrap sm:mb-5">
                <ShoppingCart size={16} /> {busy ? t('sms.redirecting') : t('sms.buy')}
              </button>
            </div>
            {unit != null && validQuantity && (
              <p className="text-sm font-medium text-ink">
                {t('sms.total', { total: `${quantity.toLocaleString(locale)} × ${fmtMoney(unit, 3)} = ${fmtMoney(Math.round(quantity * unit))}` })}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Які сповіщення надсилати */}
      <div>
        <h3 className="text-sm font-semibold text-ink mb-2 flex items-center gap-2">
          {t('sms.kindsTitle')}
          {kindsSaved && <span className="text-xs font-normal text-emerald-600 flex items-center gap-1"><Check size={12} /> {t('sms.kindsSaved')}</span>}
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {KINDS.map(kind => (
            <label key={kind} className="flex items-center gap-2 text-sm text-ink-secondary">
              <input type="checkbox" checked={info.kinds[kind]} onChange={e => toggleKind(kind, e.target.checked)} />
              {t(`platformAdmin.messagingKind_${kind}`)}
            </label>
          ))}
        </div>
      </div>

      {/* Історія поповнень */}
      <div>
        <h3 className="text-sm font-semibold text-ink mb-2">{t('sms.historyTitle')}</h3>
        {info.history.length === 0 ? (
          <p className="text-sm text-ink-muted">{t('sms.historyEmpty')}</p>
        ) : (
          <ul className="divide-y divide-line text-sm">
            {info.history.map(tx => (
              <li key={tx.id} className="py-2 flex items-center gap-3">
                <span className="text-ink-muted w-24 shrink-0">{new Date(tx.createdAt).toLocaleDateString(locale)}</span>
                <span className="flex-1 text-ink-secondary">
                  {tx.type === 'purchase' ? t('sms.txPurchase') : t(tx.credits < 0 ? 'sms.txManualMinus' : 'sms.txManual')}
                </span>
                <span className={`font-medium ${tx.credits < 0 ? 'text-red-600' : 'text-ink'}`}>
                  {tx.credits > 0 ? '+' : ''}{tx.credits.toLocaleString(locale)}
                </span>
                {tx.amount != null && tx.currency && (
                  <span className="text-ink-muted w-24 text-right">
                    {new Intl.NumberFormat(locale, { style: 'currency', currency: tx.currency.toUpperCase(), minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(tx.amount / 100)}
                  </span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
};

export default SmsCreditsCard;
