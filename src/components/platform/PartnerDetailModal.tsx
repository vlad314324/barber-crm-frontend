import { useEffect, useState } from 'react';
import { useLocale } from '../../i18n/LocaleContext';
import { platformAuthApi, PartnerDetail } from '../../api/platformApi';
import { getErrorMessage } from '../../utils/errors';
import { formatMinor } from '../../utils/money';
import Modal from '../Modal';
import CopyPartnerLinkButton from './CopyPartnerLinkButton';
import TermPicker from './TermPicker';
import { partnerLink, termLabel, termModeOf, termPayload, TermMode } from '../../utils/partners';

interface Props {
  partnerId: string;
  onClose: () => void;
  // Список партнерів оновлює суми після змін.
  onChanged: () => void;
}

const STATUS_CLASS: Record<string, string> = {
  pending: 'bg-amber-50 text-amber-700',
  paid: 'bg-emerald-50 text-emerald-700',
  void: 'bg-canvas-soft text-ink-muted line-through',
};

const PartnerDetailModal = ({ partnerId, onClose, onChanged }: Props) => {
  const { t, lang } = useLocale();
  const locale = lang === 'uk' ? 'uk-UA' : 'en-US';
  const fmtDate = (d: string | null) => (d ? new Date(d).toLocaleDateString(locale) : '—');

  const [data, setData] = useState<PartnerDetail | null>(null);
  const [loadError, setLoadError] = useState('');

  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [percent, setPercent] = useState('');
  const [termMode, setTermMode] = useState<TermMode>('months');
  const [months, setMonths] = useState('12');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  const [payoutNote, setPayoutNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');

  const load = async () => {
    try {
      const d = await platformAuthApi.getPartner(partnerId);
      setData(d);
      return d;
    } catch (err) {
      setLoadError(getErrorMessage(err) || 'Error');
      return null;
    }
  };

  useEffect(() => {
    load().then(d => {
      if (!d) return;
      setName(d.partner.name);
      setContact(d.partner.contact);
      setPercent(String(d.partner.commissionPercent));
      setTermMode(termModeOf(d.partner.commissionMonths, d.partner.commissionFirstOnly));
      setMonths(String(d.partner.commissionMonths ?? 12));
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partnerId]);

  const refresh = async () => { await load(); onChanged(); };

  const handleSave = async () => {
    setSaving(true);
    setSaveError('');
    try {
      await platformAuthApi.updatePartner(partnerId, {
        name: name.trim(),
        contact: contact.trim(),
        commissionPercent: Number(percent),
        commissionMonths: termPayload(termMode, months).months,
        commissionFirstOnly: termPayload(termMode, months).firstOnly,
      });
      await refresh();
    } catch (err) {
      setSaveError(getErrorMessage(err) || 'Error');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async () => {
    if (!data) return;
    setBusy(true);
    try {
      await platformAuthApi.updatePartner(partnerId, { isActive: !data.partner.isActive });
      await refresh();
    } finally {
      setBusy(false);
    }
  };

  const markPaid = async (currency: string, owed: number) => {
    if (!window.confirm(t('partners.payoutConfirm', { amount: formatMinor(owed, currency, lang) }))) return;
    setBusy(true);
    setActionError('');
    try {
      await platformAuthApi.markPartnerPaid(partnerId, currency, payoutNote.trim() || undefined);
      setPayoutNote('');
      await refresh();
    } catch (err) {
      setActionError(getErrorMessage(err) || 'Error');
    } finally {
      setBusy(false);
    }
  };

  const voidCommission = async (id: string) => {
    if (!window.confirm(t('partners.voidConfirm'))) return;
    setBusy(true);
    setActionError('');
    try {
      await platformAuthApi.voidPartnerCommission(id);
      await refresh();
    } catch (err) {
      setActionError(getErrorMessage(err) || 'Error');
    } finally {
      setBusy(false);
    }
  };

  const p = data?.partner;
  const owed = p ? p.totals.filter(x => x.owed > 0) : [];

  return (
    <Modal isOpen onClose={onClose} title={p ? p.name : t('partners.listTitle')} size="lg">
      {loadError && <p className="text-sm text-red-600">{loadError}</p>}
      {!data && !loadError && <p className="text-sm text-ink-muted">{t('common.loading')}</p>}
      {data && p && (
        <div className="space-y-6">
          {/* Посилання */}
          <div>
            <label className="field-label">{t('partners.colLink')}</label>
            <div className="flex gap-2 items-center">
              <input readOnly className="field-input flex-1 min-w-0 truncate py-2" value={partnerLink(p.code)} onFocus={e => e.target.select()} />
              <CopyPartnerLinkButton code={p.code} />
            </div>
            {!p.isActive && <p className="text-xs text-amber-600 mt-1.5">{t('partners.inactiveHint')}</p>}
          </div>

          {/* До виплати */}
          <div className="pt-5 border-t border-line">
            <h3 className="text-sm font-semibold text-ink mb-1">{t('partners.owedTitle')}</h3>
            <p className="text-xs text-ink-muted mb-3">{t('partners.owedHint')}</p>
            {owed.length === 0 && <p className="text-sm text-ink-muted">{t('partners.nothingOwed')}</p>}
            {owed.length > 0 && (
              <>
                <div className="space-y-2">
                  {owed.map(x => (
                    <div key={x.currency} className="flex items-center justify-between gap-3 bg-canvas-soft rounded-sm px-3 py-2.5">
                      <div>
                        <div className="text-lg font-bold text-ink tabular-nums">{formatMinor(x.owed, x.currency, lang)}</div>
                        <div className="text-xs text-ink-muted">
                          {t('partners.accruedPaid', { accrued: formatMinor(x.accrued, x.currency, lang), paid: formatMinor(x.paid, x.currency, lang) })}
                        </div>
                      </div>
                      <button disabled={busy} onClick={() => markPaid(x.currency, x.owed)} className="btn btn-primary text-sm">
                        {t('partners.markPaid')}
                      </button>
                    </div>
                  ))}
                </div>
                <input className="field-input py-2 mt-2" value={payoutNote} onChange={e => setPayoutNote(e.target.value)}
                  placeholder={t('partners.payoutNotePlaceholder')} maxLength={500} />
              </>
            )}
            {actionError && <p className="text-sm text-red-600 mt-2">{actionError}</p>}
          </div>

          {/* Салони */}
          <div className="pt-5 border-t border-line">
            <h3 className="text-sm font-semibold text-ink mb-3">{t('partners.salonsTitle', { n: data.salons.length })}</h3>
            {data.salons.length === 0 && <p className="text-sm text-ink-muted">{t('partners.noSalons')}</p>}
            {data.salons.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-ink-muted border-b border-line">
                      <th className="pb-2 font-medium">{t('platformAdmin.tableName')}</th>
                      <th className="pb-2 font-medium">{t('platformAdmin.tableOwner')}</th>
                      <th className="pb-2 font-medium">{t('partners.colTerms')}</th>
                      <th className="pb-2 font-medium">{t('platformAdmin.tableStatus')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.salons.map(s => (
                      <tr key={s.id}>
                        <td className="py-2">
                          <div className="font-medium text-ink">{s.name}</div>
                          <div className="text-xs text-ink-muted">{fmtDate(s.createdAt)}</div>
                        </td>
                        <td className="py-2 text-ink-secondary">
                          <div>{s.ownerEmail}</div>
                          {s.ownerPhone && <a href={`tel:${s.ownerPhone}`} className="text-xs text-brand hover:underline">{s.ownerPhone}</a>}
                        </td>
                        <td className="py-2 text-ink-secondary">{s.percent}% · {termLabel(s.months, s.firstOnly, t)}</td>
                        <td className="py-2 text-ink-secondary">{s.billingStatus ? t(`platformAdmin.billingStatus_${s.billingStatus}`) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Нарахування */}
          <div className="pt-5 border-t border-line">
            <h3 className="text-sm font-semibold text-ink mb-3">{t('partners.commissionsTitle')}</h3>
            {data.commissions.length === 0 && <p className="text-sm text-ink-muted">{t('partners.noCommissions')}</p>}
            {data.commissions.length > 0 && (
              <div className="overflow-x-auto max-h-80 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-xs text-ink-muted border-b border-line">
                      <th className="pb-2 font-medium">{t('partners.colDate')}</th>
                      <th className="pb-2 font-medium">{t('platformAdmin.tableName')}</th>
                      <th className="pb-2 font-medium text-right">{t('partners.colPayment')}</th>
                      <th className="pb-2 font-medium text-right">{t('partners.colCommission')}</th>
                      <th className="pb-2 font-medium">{t('platformAdmin.tableStatus')}</th>
                      <th className="pb-2" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {data.commissions.map(c => (
                      <tr key={c.id}>
                        <td className="py-2 text-ink-muted whitespace-nowrap">{fmtDate(c.paidAt)}</td>
                        <td className="py-2 text-ink">
                          {c.salonName}
                          <span className="text-xs text-ink-muted ml-1">· {t(c.source === 'stripe' ? 'partners.sourceStripe' : 'partners.sourceManual')}</span>
                        </td>
                        <td className="py-2 text-right text-ink-secondary tabular-nums whitespace-nowrap">{formatMinor(c.baseAmount, c.currency, lang)}</td>
                        <td className="py-2 text-right font-semibold text-ink tabular-nums whitespace-nowrap">
                          {formatMinor(c.amount, c.currency, lang)} <span className="text-xs font-normal text-ink-muted">({c.percent}%)</span>
                        </td>
                        <td className="py-2">
                          <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_CLASS[c.status]}`}>{t(`partners.status_${c.status}`)}</span>
                        </td>
                        <td className="py-2 text-right">
                          {c.status === 'pending' && (
                            <button disabled={busy} onClick={() => voidCommission(c.id)} className="text-xs text-ink-muted hover:text-red-600">
                              {t('partners.voidBtn')}
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Виплати */}
          {data.payouts.length > 0 && (
            <div className="pt-5 border-t border-line">
              <h3 className="text-sm font-semibold text-ink mb-3">{t('partners.payoutsTitle')}</h3>
              <div className="space-y-1.5">
                {data.payouts.map(po => (
                  <div key={po.id} className="flex items-center justify-between text-sm">
                    <span className="text-ink-secondary">
                      {fmtDate(po.paidAt)}{po.note && <span className="text-ink-muted"> · {po.note}</span>}
                    </span>
                    <span className="font-semibold text-ink tabular-nums">{formatMinor(po.amount, po.currency, lang)}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Умови */}
          <div className="pt-5 border-t border-line">
            <h3 className="text-sm font-semibold text-ink mb-1">{t('partners.termsTitle')}</h3>
            <p className="text-xs text-ink-muted mb-3">{t('partners.termsHint')}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="field-label">{t('partners.nameLabel')}</label>
                <input className="field-input py-2.5" value={name} onChange={e => setName(e.target.value)} />
              </div>
              <div>
                <label className="field-label">{t('partners.contactLabel')}</label>
                <input className="field-input py-2.5" value={contact} onChange={e => setContact(e.target.value)} />
              </div>
              <div>
                <label className="field-label">{t('partners.percentLabel')}</label>
                <input type="number" min={0.01} max={100} step={0.01} className="field-input py-2.5" value={percent} onChange={e => setPercent(e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <TermPicker mode={termMode} months={months} onModeChange={setTermMode} onMonthsChange={setMonths} />
              </div>
            </div>
            {saveError && <p className="text-sm text-red-600 mt-2">{saveError}</p>}
            <div className="flex flex-wrap gap-2 mt-3">
              <button onClick={handleSave} disabled={saving} className="btn btn-primary">
                {saving ? t('platformAdmin.saving') : t('platformAdmin.saveBtn')}
              </button>
              <button onClick={toggleActive} disabled={busy} className="btn btn-secondary">
                {p.isActive ? t('partners.deactivate') : t('partners.activate')}
              </button>
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default PartnerDetailModal;
