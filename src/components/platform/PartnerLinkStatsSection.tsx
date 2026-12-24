import { useEffect, useState } from 'react';
import { useLocale } from '../../i18n/LocaleContext';
import { platformAuthApi, PartnerLinkEvent, PartnerLinkStats } from '../../api/platformApi';

// Скільки разів відкрили партнерську вкладку Invoicek і натиснули її кнопки
// (routes/partnerLinkRoutes.js в API) — щоб звірити цифри з партнером.
const EVENTS: PartnerLinkEvent[] = ['tab_view', 'register_click', 'login_click', 'app_click', 'eet_test_click'];

const PartnerLinkStatsSection = ({ days }: { days: number }) => {
  const { t } = useLocale();
  const [stats, setStats] = useState<PartnerLinkStats | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    setError(false);
    platformAuthApi.getPartnerLinkStats(days)
      .then(setStats)
      .catch(() => setError(true));
  }, [days]);

  return (
    <div>
      <h2 className="text-lg font-bold text-ink">{t('platformAdmin.partnerLinksTitle', { days })}</h2>
      <p className="text-sm text-ink-muted mt-1 mb-4">{t('platformAdmin.partnerLinksHint')}</p>
      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{t('platformAdmin.partnerLinksError')}</p>
      ) : (
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-ink-muted border-b border-line">
              <th className="py-2 font-medium">{t('platformAdmin.partnerLinksEvent')}</th>
              <th className="py-2 font-medium text-right">{t('platformAdmin.partnerLinksTotal')}</th>
              <th className="py-2 font-medium text-right">{t('platformAdmin.partnerLinksSalons')}</th>
            </tr>
          </thead>
          <tbody>
            {EVENTS.map(e => (
              <tr key={e} className="border-b border-line last:border-0">
                <td className="py-2 text-ink">{t(`platformAdmin.partnerLink_${e}`)}</td>
                <td className="py-2 text-right text-ink-secondary">{stats ? stats.events[e].total : '…'}</td>
                <td className="py-2 text-right text-ink-secondary">{stats ? stats.events[e].salons : '…'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
};

export default PartnerLinkStatsSection;
