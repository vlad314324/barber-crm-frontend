import { useLocale } from '../../i18n/LocaleContext';
import { TermMode } from '../../utils/partners';

interface Props {
  mode: TermMode;
  months: string;
  onModeChange: (mode: TermMode) => void;
  onMonthsChange: (months: string) => void;
}

// Перемикач терміну комісії: «N міс.» / «Безстроково» / «Лише перша оплата».
const TermPicker = ({ mode, months, onModeChange, onMonthsChange }: Props) => {
  const { t } = useLocale();
  const options: { key: TermMode; label: string }[] = [
    { key: 'months', label: t('partners.termModeMonths') },
    { key: 'forever', label: t('partners.termForever') },
    { key: 'first', label: t('partners.termFirstOnly') },
  ];
  return (
    <div>
      <label className="field-label">{t('partners.termLabel')}</label>
      <div className="flex flex-wrap gap-1.5">
        {options.map(o => (
          <button key={o.key} type="button" onClick={() => onModeChange(o.key)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              mode === o.key ? 'bg-brand text-white' : 'bg-canvas-soft text-ink-secondary hover:text-ink'
            }`}>
            {o.label}
          </button>
        ))}
      </div>
      {mode === 'months' && (
        <div className="flex items-center gap-2 mt-2">
          <input type="number" min={1} max={120} className="field-input py-2 w-24" value={months} onChange={e => onMonthsChange(e.target.value)} />
          <span className="text-sm text-ink-secondary">{t('partners.monthsFromFirst')}</span>
        </div>
      )}
      {mode === 'first' && <p className="text-xs text-ink-muted mt-2">{t('partners.firstOnlyHint')}</p>}
    </div>
  );
};

export default TermPicker;
