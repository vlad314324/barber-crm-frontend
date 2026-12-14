import { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { useLocale } from '../../i18n/LocaleContext';
import { partnerLink } from '../../utils/partners';

// Копіює партнерське посилання; коротко показує галочку.
const CopyPartnerLinkButton = ({ code }: { code: string }) => {
  const { t } = useLocale();
  const [copied, setCopied] = useState(false);
  const copy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(partnerLink(code));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // clipboard недоступний — посилання видно в картці партнера
    }
  };
  return (
    <button type="button" onClick={copy} className="btn btn-secondary px-2.5 py-1.5 text-xs gap-1.5 whitespace-nowrap" title={partnerLink(code)}>
      {copied ? <Check size={14} /> : <Copy size={14} />}
      {copied ? t('platformAdmin.copiedLabel') : t('partners.copyLink')}
    </button>
  );
};

export default CopyPartnerLinkButton;
