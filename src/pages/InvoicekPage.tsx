import { useEffect, useRef } from 'react';
import { Navigate } from 'react-router';
import {
  ArrowUpRight, Building2, CalendarClock, Check, ChevronDown, CheckCircle2, ReceiptText, Send,
} from 'lucide-react';
import api from '../api';
import { useLocale } from '../i18n/LocaleContext';
import { useShopCountryCode } from '../context/SettingsContext';
import InvoicekLogo from '../components/invoicek/InvoicekLogo';

// Партнерська вкладка «Рахунки та EET»: лише пояснення й посилання в
// Invoicek, без інтеграції — дані між системами не передаються. Показується
// адміністраторам салонів у Чехії (Sidebar). Параметри посилань дав партнер:
// за ними він рахує переходи від нас, тож міняємо лише lang.

type PartnerEvent = 'tab_view' | 'register_click' | 'login_click' | 'app_click' | 'eet_test_click';

const APP_STORE_URL = 'https://apps.apple.com/cz/app/invoicek-invoicing-in-czechia/id6845623638';
const invoicekUrl = (to: 'register' | 'login', lang: string) =>
  `https://invoicek.cz/r/hirnix?to=${to}&lang=${lang}&from=${to === 'register' ? 'documents' : 'login'}`;
const eetTestUrl = (lang: string) => `https://invoicek.cz/${lang}/eet-2-0`;

// Best-effort: лічильник не має заважати переходу.
const track = (event: PartnerEvent, lang: string) => {
  api.post('/partner-links/events', { partner: 'invoicek', event, lang }).catch(() => {});
};

interface ExternalLinkProps {
  href: string;
  onClick: () => void;
  className: string;
  children: React.ReactNode;
  newTabLabel: string;
}
const ExternalLink = ({ href, onClick, className, children, newTabLabel }: ExternalLinkProps) => (
  // relative: інакше sr-only (position:absolute) виходить за прокручуваний
  // <main> і розтягує всю сторінку — внизу з'являлось порожнє поле.
  <a href={href} target="_blank" rel="noopener" onClick={onClick} className={`relative ${className}`}>
    {children}
    <ArrowUpRight size={18} aria-hidden="true" />
    <span className="sr-only">({newTabLabel})</span>
  </a>
);

const InvoicekPage = () => {
  const { t, lang } = useLocale();
  const country = useShopCountryCode();
  const viewed = useRef(false);

  useEffect(() => {
    if (country !== 'CZ' || viewed.current) return;
    viewed.current = true;
    track('tab_view', lang);
  }, [country, lang]);

  if (country === null) return null; // налаштування ще вантажаться
  if (country !== 'CZ') return <Navigate to="/" replace />;

  const newTab = t('invoicek.newTab');
  const features = [
    { icon: ReceiptText, title: t('invoicek.f1Title'), text: t('invoicek.f1Text') },
    { icon: Send, title: t('invoicek.f2Title'), text: t('invoicek.f2Text') },
    { icon: Building2, title: t('invoicek.f3Title'), text: t('invoicek.f3Text') },
    { icon: CalendarClock, title: t('invoicek.f4Title'), text: t('invoicek.f4Text') },
  ];
  const steps = [1, 2, 3, 4].map(n => ({ n, title: t(`invoicek.s${n}Title`), text: t(`invoicek.s${n}Text`) }));
  const faq = [1, 2, 3, 4].map(n => ({ q: t(`invoicek.q${n}`), a: t(`invoicek.a${n}`) }));
  const whereColumns = [
    { title: t('invoicek.whereHirnix'), items: [1, 2, 3].map(n => t(`invoicek.whereHirnix${n}`)) },
    { title: t('invoicek.whereInvoicek'), items: [1, 2, 3].map(n => t(`invoicek.whereInvoicek${n}`)) },
  ];

  return (
    <div className="max-w-6xl space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-ink tracking-tight">{t('invoicek.title')}</h1>
        <p className="text-sm text-ink-muted mt-1">{t('invoicek.subtitle')}</p>
      </div>

      {/* Партнерство та кнопки переходу */}
      <section className="ds-card overflow-hidden grid lg:grid-cols-[1.35fr_1fr]">
        <div className="p-6 sm:p-8">
          <div className="flex items-center gap-3 text-ink-muted mb-5">
            <span className="inline-flex items-baseline text-xl font-extrabold text-ink" style={{ letterSpacing: '-0.03em' }}>
              hirnix
              <span className="w-1 h-1 rounded-full bg-brand ml-0.5 self-end mb-1" />
            </span>
            <span aria-hidden="true">×</span>
            <InvoicekLogo className="h-5 w-auto text-ink" />
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight text-balance">{t('invoicek.heroTitle')}</h2>
          <p className="text-ink-secondary mt-3 mb-6 max-w-prose">{t('invoicek.heroText')}</p>
          <div className="flex flex-col sm:flex-row gap-3">
            <ExternalLink href={invoicekUrl('register', lang)} onClick={() => track('register_click', lang)}
              className="btn btn-primary" newTabLabel={newTab}>
              {t('invoicek.register')}
            </ExternalLink>
            <ExternalLink href={invoicekUrl('login', lang)} onClick={() => track('login_click', lang)}
              className="btn btn-secondary" newTabLabel={newTab}>
              {t('invoicek.login')}
            </ExternalLink>
          </div>
          <p className="text-sm text-ink-muted mt-4">{t('invoicek.trial')}</p>
        </div>

        <div className="bg-brand-soft p-6 sm:p-8 flex flex-col items-center justify-center" aria-hidden="true">
          <div className="w-full max-w-[290px] rounded-lg bg-white text-gray-900 shadow-md px-5 py-5">
            <p className="text-lg font-extrabold mb-2">{t('invoicek.receipt')}</p>
            <div className="flex justify-between py-2 border-b border-gray-200 text-sm">
              <span className="text-gray-500">{t('invoicek.receiptService')}</span><span>840 Kč</span>
            </div>
            <div className="flex justify-between py-2 border-b border-gray-200 text-sm">
              <span className="text-gray-500">{t('invoicek.receiptPayment')}</span><span>{t('invoicek.receiptCash')}</span>
            </div>
            <div className="flex justify-between pt-3 text-xl font-extrabold">
              <span>{t('invoicek.receiptTotal')}</span><span>840 Kč</span>
            </div>
            <div className="mt-3 flex items-center gap-2 rounded-md bg-emerald-50 text-emerald-800 px-3 py-2 text-sm font-semibold">
              <CheckCircle2 size={18} /> {t('invoicek.receiptSent')}
            </div>
          </div>
          <p className="text-xs text-brand-dark mt-3">{t('invoicek.receiptCaption')}</p>
        </div>
      </section>

      {/* Чим допомагає Invoicek */}
      <section className="grid sm:grid-cols-2 gap-x-8 gap-y-5 px-1">
        {features.map(({ icon: Icon, title, text }) => (
          <div key={title} className="flex gap-3.5">
            <span className="w-10 h-10 rounded-md bg-brand-soft text-brand-dark flex items-center justify-center flex-shrink-0">
              <Icon size={20} />
            </span>
            <div>
              <h3 className="font-semibold text-ink">{title}</h3>
              <p className="text-sm text-ink-muted">{text}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Застосунок для iPhone */}
      <section className="ds-card overflow-hidden grid md:grid-cols-[1fr_280px]">
        <div className="p-6 sm:p-8">
          <h2 className="text-xl font-extrabold text-ink tracking-tight">{t('invoicek.appTitle')}</h2>
          <p className="text-ink-secondary mt-2 max-w-prose">{t('invoicek.appText')}</p>
          <div className="flex items-center gap-5 my-5">
            <img src="/partners/invoicek/app-store-qr.svg" alt="QR App Store"
              className="hidden sm:block w-28 h-28 rounded-md bg-white p-1 border border-line flex-shrink-0" />
            <div className="w-full sm:w-auto">
              <p className="hidden sm:block text-sm text-ink-secondary mb-3">{t('invoicek.appScan')}</p>
              <ExternalLink href={APP_STORE_URL} onClick={() => track('app_click', lang)}
                className="btn btn-secondary w-full sm:w-auto" newTabLabel={newTab}>
                {t('invoicek.appButton')}
              </ExternalLink>
            </div>
          </div>
          <p className="text-sm text-ink-muted">{t('invoicek.appNote')}</p>
        </div>
        <div className="bg-brand-soft flex justify-center items-start pt-6 h-72 md:h-auto overflow-hidden" aria-hidden="true">
          <img src="/partners/invoicek/app-uk.jpg" alt="" loading="lazy"
            className="w-52 rounded-[2rem] border-[6px] border-gray-900 shadow-lg" />
        </div>
      </section>

      {/* Що де робити */}
      <section className="ds-card p-6 sm:p-8">
        <h2 className="text-xl font-extrabold text-ink tracking-tight mb-4">{t('invoicek.whereTitle')}</h2>
        <div className="grid md:grid-cols-2 gap-6 md:divide-x divide-line">
          {whereColumns.map((col, i) => (
            <div key={col.title} className={i ? 'md:pl-6 border-t md:border-t-0 border-line pt-5 md:pt-0' : ''}>
              <h3 className="font-semibold text-ink mb-2">{col.title}</h3>
              <ul className="space-y-1.5">
                {col.items.map(item => (
                  <li key={item} className="flex gap-2.5 text-ink-secondary">
                    <Check size={18} className="text-brand mt-0.5 flex-shrink-0" /> {item}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Як почати */}
      <section className="ds-card p-6 sm:p-8">
        <h2 className="text-xl font-extrabold text-ink tracking-tight mb-4">{t('invoicek.startTitle')}</h2>
        <ol className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {steps.map(s => (
            <li key={s.n} className="flex gap-3">
              <span className="w-7 h-7 rounded-full border border-brand text-brand-dark text-sm font-semibold flex items-center justify-center flex-shrink-0">
                {s.n}
              </span>
              <div>
                <h3 className="font-semibold text-ink">{s.title}</h3>
                <p className="text-sm text-ink-muted">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* Часті запитання */}
      <section className="ds-card p-6 sm:p-8">
        <h2 className="text-xl font-extrabold text-ink tracking-tight mb-2">{t('invoicek.faqTitle')}</h2>
        {faq.map((item, i) => (
          <details key={item.q} className="group border-t border-line first-of-type:border-t-0">
            <summary className="flex items-center justify-between gap-3 py-3.5 cursor-pointer list-none font-semibold text-ink [&::-webkit-details-marker]:hidden">
              {item.q}
              <ChevronDown size={18} className="text-ink-muted transition-transform group-open:rotate-180 flex-shrink-0" />
            </summary>
            <p className="pb-4 text-ink-secondary max-w-3xl">
              {item.a}
              {i === 3 && (
                <>
                  {' '}
                  <a href={eetTestUrl(lang)} target="_blank" rel="noopener" onClick={() => track('eet_test_click', lang)}
                    className="relative inline-flex items-center gap-0.5 font-semibold text-brand-dark hover:underline">
                    {t('invoicek.eetTest')} <ArrowUpRight size={15} aria-hidden="true" />
                    <span className="sr-only">({newTab})</span>
                  </a>
                </>
              )}
            </p>
          </details>
        ))}
      </section>
    </div>
  );
};

export default InvoicekPage;
