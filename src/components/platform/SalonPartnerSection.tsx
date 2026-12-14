import { useEffect, useState } from 'react';
import { useLocale } from '../../i18n/LocaleContext';
import { platformAuthApi, Partner, PlatformSalon } from '../../api/platformApi';
import { getErrorMessage } from '../../utils/errors';
import TermPicker from './TermPicker';
import { termLabel, termModeOf, termPayload, TermMode } from '../../utils/partners';

interface Props {
  salon: PlatformSalon;
  onUpdated: (salon: PlatformSalon) => void;
}

// Партнер, що привів салон: показати, призначити вручну, змінити умови, прибрати.
const SalonPartnerSection = ({ salon, onUpdated }: Props) => {
  const { t, lang } = useLocale();
  const ref = salon.referral || null;
  const [partners, setPartners] = useState<Partner[]>([]);
  const [editing, setEditing] = useState(false);
  const [partnerId, setPartnerId] = useState(ref?.partnerId || '');
  const [percent, setPercent] = useState(ref ? String(ref.percent) : '');
  const [termMode, setTermMode] = useState<TermMode>(ref ? termModeOf(ref.months, ref.firstOnly) : 'months');
  const [months, setMonths] = useState(String(ref?.months ?? 12));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (editing && partners.length === 0) platformAuthApi.getPartners().then(setPartners).catch(() => {});
  }, [editing, partners.length]);

  const pickPartner = (id: string) => {
    setPartnerId(id);
    const p = partners.find(x => x.id === id);
    if (p && id !== ref?.partnerId) {
      setPercent(String(p.commissionPercent));
      setTermMode(termModeOf(p.commissionMonths, p.commissionFirstOnly));
      setMonths(String(p.commissionMonths ?? 12));
    }
  };

  const save = async (remove = false) => {
    if (remove && !window.confirm(t('partners.removeConfirm'))) return;
    setSaving(true);
    setError('');
    try {
      const updated = await platformAuthApi.setSalonReferral(salon.id, remove || !partnerId
        ? { partnerId: null }
        : { partnerId, percent: Number(percent), ...termPayload(termMode, months) });
      onUpdated(updated);
      setEditing(false);
    } catch (err) {
      setError(getErrorMessage(err) || 'Error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h3 className="text-sm font-semibold text-ink mb-3">{t('partners.salonSectionTitle')}</h3>
      {!editing && (
        <div className="flex flex-wrap items-center gap-3">
          {ref ? (
            <p className="text-sm text-ink-secondary">
              <span className="font-medium text-ink">{ref.partnerName || ref.code}</span>
              {' · '}{ref.percent}% · {termLabel(ref.months, ref.firstOnly, t)}
              {ref.firstPaidAt && <span className="text-ink-muted"> · {t('partners.firstPaid')} {new Date(ref.firstPaidAt).toLocaleDateString(lang === 'uk' ? 'uk-UA' : 'en-US')}</span>}
            </p>
          ) : (
            <p className="text-sm text-ink-muted">{t('partners.noPartner')}</p>
          )}
          <button onClick={() => setEditing(true)} className="btn btn-secondary text-sm">
            {ref ? t('partners.change') : t('partners.assign')}
          </button>
          {ref && (
            <button onClick={() => save(true)} disabled={saving} className="text-sm text-ink-muted hover:text-red-600">
              {t('partners.remove')}
            </button>
          )}
        </div>
      )}
      {editing && (
        <div className="space-y-3">
          <select className="field-input py-2.5" value={partnerId} onChange={e => pickPartner(e.target.value)}>
            <option value="">{t('partners.choosePartner')}</option>
            {partners.map(p => <option key={p.id} value={p.id}>{p.name}{!p.isActive ? ` (${t('partners.inactive')})` : ''}</option>)}
          </select>
          {partnerId && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="field-label">{t('partners.percentLabel')}</label>
                <input type="number" min={0.01} max={100} step={0.01} className="field-input py-2.5" value={percent} onChange={e => setPercent(e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <TermPicker mode={termMode} months={months} onModeChange={setTermMode} onMonthsChange={setMonths} />
              </div>
            </div>
          )}
          {error && <p className="text-sm text-red-600">{error}</p>}
          <div className="flex gap-2">
            <button onClick={() => save()} disabled={saving || !partnerId} className="btn btn-primary text-sm">
              {saving ? t('platformAdmin.saving') : t('platformAdmin.saveBtn')}
            </button>
            <button onClick={() => { setEditing(false); setError(''); }} className="btn btn-secondary text-sm">{t('common.cancel')}</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalonPartnerSection;
