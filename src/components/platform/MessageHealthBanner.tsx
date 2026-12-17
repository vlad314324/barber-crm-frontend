import { useEffect, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { platformAuthApi, type PlatformMessageHealth } from '../../api/platformApi';
import { useLocale } from '../../i18n/LocaleContext';

// Червоний банер у платформній адмінці, якщо за добу були збої надсилання
// клієнтам з нашого боку (ліміт/ключ Brevo, Telegram-бот). Салони в цей час
// бачать лише «проблема з нашого боку — зв'яжіться з нами».
export default function MessageHealthBanner() {
  const { t, lang } = useLocale();
  const [health, setHealth] = useState<PlatformMessageHealth | null>(null);

  useEffect(() => {
    platformAuthApi.getMessageHealth().then(setHealth).catch(() => setHealth(null));
  }, []);

  if (!health || health.count === 0) return null;
  const when = health.last ? new Date(health.last.at).toLocaleString(lang === 'uk' ? 'uk-UA' : 'en-GB') : '';

  return (
    <div className="rounded-xl border border-red-300 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300 p-4 flex gap-3">
      <AlertTriangle size={20} className="flex-shrink-0 mt-0.5" />
      <div className="min-w-0 text-sm space-y-1">
        <div className="font-semibold">{t('platformAdmin.healthTitle', { count: health.count, salons: health.salons })}</div>
        {health.last && (
          <div>
            {t('platformAdmin.healthLast', { channel: health.last.channel, when })}{' '}
            <code className="break-all text-xs">{health.last.detail}</code>
          </div>
        )}
        <div className="opacity-80">{t('platformAdmin.healthHint')}</div>
      </div>
    </div>
  );
}
