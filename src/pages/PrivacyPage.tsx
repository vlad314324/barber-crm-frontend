import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router';
import axios from 'axios';
import { API_BASE_URL } from '../api';
import { BOOKING_LANGS, BookingLang } from '../i18n/bookingTranslations';
import { privacyTranslations, fillSalon } from '../i18n/privacyTranslations';

interface SalonInfo {
  shopName: string;
  logoUrl?: string;
  address?: string;
  phone?: string;
  email?: string;
  websiteUrl?: string;
  defaultBookingLanguage?: string;
}

const isLang = (l?: string | null): l is BookingLang => !!l && (BOOKING_LANGS as readonly string[]).includes(l);

// Публічна сторінка «Обробка персональних даних» салону (ст. 13 GDPR):
// /book/:salonSlug/privacy[?lang=cs]. Мова: ?lang → вибір на сторінці
// запису (localStorage bookingLang:<slug>) → мова салону за замовчуванням.
const PrivacyPage = () => {
  const { salonSlug } = useParams<{ salonSlug: string }>();
  const [searchParams] = useSearchParams();
  const api = useMemo(() => axios.create({ baseURL: `${API_BASE_URL}/${salonSlug}` }), [salonSlug]);
  const [info, setInfo] = useState<SalonInfo | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    api.get('/booking/settings').then(r => setInfo(r.data)).catch(() => setFailed(true));
  }, [api]);

  const lang: BookingLang = (() => {
    const fromQuery = searchParams.get('lang');
    if (isLang(fromQuery)) return fromQuery;
    let saved: string | null = null;
    try { saved = localStorage.getItem(`bookingLang:${salonSlug}`); } catch { /* приватний режим */ }
    if (isLang(saved)) return saved;
    return isLang(info?.defaultBookingLanguage) ? info.defaultBookingLanguage : 'uk';
  })();
  const d = privacyTranslations[lang];
  const salon = info?.shopName || '';

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);

  return (
    <div className="min-h-screen bg-canvas flex flex-col items-center px-4 py-8 sm:py-14">
      <div className="w-full max-w-2xl">
        <div className="flex items-center justify-center gap-3 mb-6 min-h-[44px]">
          {info?.logoUrl
            ? <img src={info.logoUrl} alt={salon} className="h-11 max-w-[180px] object-contain"/>
            : salon && <span className="text-xl font-bold text-ink">{salon}</span>}
        </div>

        <div className="ds-card p-6 sm:p-8">
          {!info ? (
            <p className={`text-sm text-center py-6 ${failed ? 'text-red-600' : 'text-ink-muted'}`}>{failed ? d.error : d.loading}</p>
          ) : (
            <article className="space-y-6 text-sm text-ink-secondary leading-relaxed">
              <header>
                <h1 className="text-xl font-bold text-ink">{d.title}</h1>
                <p className="mt-2">{fillSalon(d.intro, salon)}</p>
              </header>

              {d.sections.map(s => (
                <section key={s.title}>
                  <h2 className="text-base font-semibold text-ink mb-2">{s.title}</h2>
                  {s.body?.map(p => <p key={p} className="mb-2">{fillSalon(p, salon)}</p>)}
                  {s.list && (
                    <ul className="list-disc pl-5 space-y-1">
                      {s.list.map(item => <li key={item}>{fillSalon(item, salon)}</li>)}
                    </ul>
                  )}
                </section>
              ))}

              <section>
                <h2 className="text-base font-semibold text-ink mb-2">{d.contactTitle}</h2>
                <p className="font-medium text-ink">{salon}</p>
                {info.address && <p>{info.address}</p>}
                {info.email && <p><a href={`mailto:${info.email}`} className="text-brand hover:underline">{info.email}</a></p>}
                {info.phone && <p><a href={`tel:${info.phone.replace(/\s+/g, '')}`} className="text-brand hover:underline">{info.phone}</a></p>}
                {info.websiteUrl && <p><a href={info.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-brand hover:underline">{info.websiteUrl}</a></p>}
              </section>

              <footer className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line">
                <span className="text-xs text-ink-muted">{d.updated}</span>
                {salonSlug && <Link to={`/book/${salonSlug}`} className="btn btn-secondary">{d.back}</Link>}
              </footer>
            </article>
          )}
        </div>
      </div>
    </div>
  );
};

export default PrivacyPage;
