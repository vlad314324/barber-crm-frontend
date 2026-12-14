import { useEffect, useState } from 'react';
import { useLocale } from '../../i18n/LocaleContext';
import { platformAuthApi, Partner } from '../../api/platformApi';
import { getErrorMessage } from '../../utils/errors';
import { formatMinor } from '../../utils/money';
import PartnerDetailModal from './PartnerDetailModal';
import CopyPartnerLinkButton from './CopyPartnerLinkButton';
import TermPicker from './TermPicker';
import { partnerLink, termLabel, termPayload, TermMode } from '../../utils/partners';

const PartnersTab = () => {
  const { t, lang } = useLocale();
  const [partners, setPartners] = useState<Partner[] | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [percent, setPercent] = useState('20');
  const [termMode, setTermMode] = useState<TermMode>('months');
  const [months, setMonths] = useState('12');
  const [code, setCode] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const load = () => platformAuthApi.getPartners().then(setPartners).catch(() => setPartners([]));
  useEffect(() => { load(); }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) { setError(t('partners.nameRequired')); return; }
    setSaving(true);
    setError('');
    try {
      const created = await platformAuthApi.createPartner({
        name: name.trim(),
        contact: contact.trim(),
        commissionPercent: Number(percent),
        commissionMonths: termPayload(termMode, months).months,
        commissionFirstOnly: termPayload(termMode, months).firstOnly,
        ...(code.trim() ? { code: code.trim().toLowerCase() } : {}),
      });
      setPartners(prev => [created, ...(prev || [])]);
      setName(''); setContact(''); setCode('');
    } catch (err) {
      setError(getErrorMessage(err) || 'Error');
    } finally {
      setSaving(false);
    }
  };

  const owedTotals = (p: Partner) => p.totals.filter(x => x.owed > 0);

  return (
    <div className="space-y-6">
      <div className="ds-card p-6">
        <h2 className="text-lg font-bold text-ink mb-1">{t('partners.createTitle')}</h2>
        <p className="text-sm text-ink-secondary mb-5">{t('partners.createHint')}</p>
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="field-label">{t('partners.nameLabel')}</label>
            <input className="field-input py-2.5" value={name} onChange={e => setName(e.target.value)} placeholder={t('partners.namePlaceholder')} />
          </div>
          <div>
            <label className="field-label">{t('partners.contactLabel')}</label>
            <input className="field-input py-2.5" value={contact} onChange={e => setContact(e.target.value)} placeholder={t('partners.contactPlaceholder')} />
          </div>
          <div>
            <label className="field-label">{t('partners.percentLabel')}</label>
            <input type="number" min={0.01} max={100} step={0.01} className="field-input py-2.5" value={percent} onChange={e => setPercent(e.target.value)} />
          </div>
          <TermPicker mode={termMode} months={months} onModeChange={setTermMode} onMonthsChange={setMonths} />
          <div className="sm:col-span-2">
            <label className="field-label">{t('partners.codeLabel')}</label>
            <input className="field-input py-2.5" value={code} onChange={e => setCode(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              placeholder={t('partners.codePlaceholder')} maxLength={32} />
            <p className="text-xs text-ink-muted mt-1.5">
              {t('partners.codeHint')} {code && <span className="text-ink-secondary">{partnerLink(code)}</span>}
            </p>
          </div>
          {error && <p className="sm:col-span-2 text-sm text-red-600">{error}</p>}
          <div className="sm:col-span-2">
            <button type="submit" disabled={saving} className="btn btn-primary">
              {saving ? t('platformAdmin.creating') : t('partners.createBtn')}
            </button>
          </div>
        </form>
      </div>

      <div className="ds-card p-6">
        <h2 className="text-lg font-bold text-ink mb-5">{t('partners.listTitle')}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-ink-muted border-b border-line">
                <th className="pb-2 font-medium">{t('partners.colPartner')}</th>
                <th className="pb-2 font-medium">{t('partners.colTerms')}</th>
                <th className="pb-2 font-medium">{t('partners.colSalons')}</th>
                <th className="pb-2 font-medium">{t('partners.colOwed')}</th>
                <th className="pb-2 font-medium">{t('partners.colLink')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {(partners || []).map(p => (
                <tr key={p.id} className="hover:bg-canvas-soft cursor-pointer" onClick={() => setOpenId(p.id)}>
                  <td className="py-2.5">
                    <div className="font-medium text-ink">{p.name}</div>
                    <div className="text-xs text-ink-muted">
                      {p.code}{!p.isActive && <span className="ml-2 text-amber-600">{t('partners.inactive')}</span>}
                    </div>
                  </td>
                  <td className="py-2.5 text-ink-secondary">{p.commissionPercent}% · {termLabel(p.commissionMonths, p.commissionFirstOnly, t)}</td>
                  <td className="py-2.5 text-ink-secondary">{p.salonCount}</td>
                  <td className="py-2.5">
                    {owedTotals(p).length === 0
                      ? <span className="text-ink-muted">—</span>
                      : owedTotals(p).map(x => (
                        <div key={x.currency} className="font-semibold text-ink tabular-nums">{formatMinor(x.owed, x.currency, lang)}</div>
                      ))}
                  </td>
                  <td className="py-2.5"><CopyPartnerLinkButton code={p.code} /></td>
                </tr>
              ))}
              {partners && partners.length === 0 && (
                <tr><td colSpan={5} className="py-4 text-center text-ink-muted">{t('partners.empty')}</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {openId && (
        <PartnerDetailModal
          partnerId={openId}
          onClose={() => setOpenId(null)}
          onChanged={load}
        />
      )}
    </div>
  );
};

export default PartnersTab;
