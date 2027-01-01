import { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router';
import BillingTab from '../components/settings/BillingTab';
import SmsCreditsCard from '../components/settings/SmsCreditsCard';
import { Settings as SettingsIcon, Clock, Lock, Save, Check, Link2, Palette, Send, X } from 'lucide-react';
import api, { authApi, settingsImageApi } from '../api';
import { useAuth } from '../context/AuthContext';
import { useLocale } from '../i18n/LocaleContext';
import { BookingFieldMode, BookingFields, ShopCountry, ShopSettings, SHOP_COUNTRIES, WorkingDay } from '../api/types';
import { getErrorMessage } from '../utils/errors';
import { getSiteUrl } from '../utils/siteUrl';
import { getPasswordError } from '../utils/passwordValidation';
import { useRefreshShopSettings } from '../context/SettingsContext';
import BookingLinkCard from '../components/BookingLinkCard';
import ImageCropField, { ImageChange } from '../components/ImageCropField';
import { BOOKING_LANGS, BookingLang } from '../i18n/bookingTranslations';
import { CURRENCIES } from '../constants/currencies';
import { TIMEZONES } from '../constants/timezones';

const DAY_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;

type Tab = 'general' | 'booking' | 'notifications' | 'security' | 'billing';

// Варіанти «Мінімальний час до запису», хв (Settings.bookingMinLeadMinutes).
const LEAD_OPTIONS = [0, 30, 60, 120, 180, 240, 360, 720, 1440];

// Додаткові поля форми бронювання (Settings.bookingFields) і їхні режими.
const BOOKING_FIELD_KEYS = ['birthday', 'instagram', 'comment'] as const;
const BOOKING_FIELD_MODES: BookingFieldMode[] = ['off', 'optional', 'required'];
const BOOKING_FIELD_LABEL_KEYS: Record<keyof BookingFields, string> = {
  birthday: 'settings.bookingFieldBirthday',
  instagram: 'settings.bookingFieldInstagram',
  comment: 'settings.bookingFieldComment',
};
const BOOKING_FIELD_MODE_LABEL_KEYS: Record<BookingFieldMode, string> = {
  off: 'settings.bookingFieldOff',
  optional: 'settings.bookingFieldOptional',
  required: 'settings.bookingFieldRequired',
};
const DEFAULT_BOOKING_FIELDS: BookingFields = { birthday: 'off', instagram: 'off', comment: 'off' };

const Settings = () => {
  const { user, salonSlug } = useAuth();
  const { t } = useLocale();
  const refreshShopSettings = useRefreshShopSettings();
  const DAYS = DAY_KEYS.map(key => ({ key, label: t(`settings.days.${key}`) }));

  const isAdmin = user?.role === 'admin';
  // ?tab=billing — посилання з банера підписки і повернення зі Stripe.
  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<Tab>(
    isAdmin && searchParams.get('tab') === 'billing' ? 'billing' : isAdmin ? 'general' : 'notifications'
  );

  const [settings, setSettings] = useState<ShopSettings>({
    shopName: '', address: '', phone: '', email: '',
    coverImageUrl: '', logoUrl: '', tagline: '', accentColor: '',
    latitude: null, longitude: null, websiteUrl: '',
    workingHours: {},
    bookingLanguages: ['uk', 'en'], defaultBookingLanguage: 'uk',
    currency: 'UAH', timezone: 'Europe/Kyiv', country: 'UA', invoicekTabEnabled: true,
    serviceRangesEnabled: false,
    durationDisplayUnit: 'minutes',
    bookingGroupByCategory: false,
    bookingOpenUntil: '',
    bookingMinLeadMinutes: 0,
    reviewRequestsEnabled: true,
    staffBookingConfirmation: false,
    bookingFields: { ...DEFAULT_BOOKING_FIELDS },
  });

  const [passwords, setPasswords] = useState({
    currentPassword: '', newPassword: '', confirmPassword: '',
  });

  const [loading, setLoading]       = useState(true);
  const [loadError, setLoadError]   = useState('');
  const [saving, setSaving]         = useState(false);
  const [savingPass, setSavingPass] = useState(false);
  const [savedInfo, setSavedInfo]   = useState(false);
  const [savedPass, setSavedPass]   = useState(false);
  const [errorPass, setErrorPass]   = useState('');

  const [telegramLinked, setTelegramLinked] = useState<boolean | null>(null);
  const [telegramDeepLink, setTelegramDeepLink] = useState<string | null>(null);
  const [telegramBusy, setTelegramBusy] = useState(false);
  const [telegramError, setTelegramError] = useState('');
  // Telegram для клієнтів салону (кнопка підписки після бронювання) —
  // зберігається одразу при перемиканні, окремо від загальної форми.
  const [clientTg, setClientTg] = useState<boolean | null>(null);
  const [clientTgBusy, setClientTgBusy] = useState(false);
  const [clientTgError, setClientTgError] = useState('');

  const loadSettings = () => {
    setLoading(true);
    setLoadError('');
    api.get('/settings').then(r => {
      const data = r.data;
      setClientTg(data.clientTelegramEnabled !== false);
      setSettings({
        ...data,
        workingHours: data.workingHours || {},
        bookingLanguages: data.bookingLanguages?.length ? data.bookingLanguages : ['uk', 'en'],
        defaultBookingLanguage: data.defaultBookingLanguage || 'uk',
        currency: data.currency || 'UAH',
        timezone: data.timezone || 'Europe/Kyiv',
        country: data.country || 'OTHER',
        invoicekTabEnabled: data.invoicekTabEnabled !== false,
        serviceRangesEnabled: !!data.serviceRangesEnabled,
        durationDisplayUnit: data.durationDisplayUnit === 'hours' ? 'hours' : 'minutes',
        bookingGroupByCategory: !!data.bookingGroupByCategory,
        bookingOpenUntil: data.bookingOpenUntil || '',
        bookingMinLeadMinutes: data.bookingMinLeadMinutes || 0,
        reviewRequestsEnabled: data.reviewRequestsEnabled !== false,
        staffBookingConfirmation: !!data.staffBookingConfirmation,
        bookingFields: { ...DEFAULT_BOOKING_FIELDS, ...(data.bookingFields || {}) },
      });
    }).catch(err => {
      setLoadError(getErrorMessage(err) || t('settings.loadError'));
    }).finally(() => {
      setLoading(false);
    });
  };

  useEffect(() => {
    loadSettings();
    authApi.getTelegramStatus().then(r => setTelegramLinked(r.linked)).catch(() => setTelegramLinked(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Прив'язка завершується в Telegram (окрема вкладка/застосунок), не на
  // цій сторінці — без опитування статусу користувач не побачив би, що
  // підключення вже спрацювало, доки сам не перезавантажить сторінку.
  useEffect(() => {
    if (!telegramDeepLink || telegramLinked) return;
    const interval = setInterval(() => {
      authApi.getTelegramStatus().then(r => { if (r.linked) setTelegramLinked(true); }).catch(() => {});
    }, 3000);
    return () => clearInterval(interval);
  }, [telegramDeepLink, telegramLinked]);

  const handleInfoSave = async () => {
    setSaving(true);
    try {
      await api.put('/settings', settings);
      await refreshShopSettings();
      setSavedInfo(true);
      setTimeout(() => setSavedInfo(false), 3000);
    } catch {
      alert(t('settings.saveError'));
    } finally {
      setSaving(false);
    }
  };

  // Лого/обкладинка зберігаються одразу після кадрування, окремо від кнопки
  // "Зберегти": так файл не загубиться, якщо адмін забуде натиснути її.
  // URL з відповіді кладемо в стан форми, щоб наступний PUT /settings
  // відправив той самий URL і не вважав зображення заміненим.
  const [uploadingImage, setUploadingImage] = useState<'logo' | 'cover' | null>(null);
  const handleBrandingImage = async (kind: 'logo' | 'cover', change: ImageChange) => {
    if (!change) return;
    setUploadingImage(kind);
    try {
      const updated = change === 'remove'
        ? await settingsImageApi.delete(kind)
        : await settingsImageApi.upload(kind, change.blob);
      setSettings(prev => ({ ...prev, logoUrl: updated.logoUrl, coverImageUrl: updated.coverImageUrl }));
    } catch (err) {
      alert(getErrorMessage(err) || t('settings.branding.imageError'));
    } finally {
      setUploadingImage(null);
    }
  };

  const handlePasswordSave = async () => {
    setErrorPass('');
    if (!passwords.currentPassword || !passwords.newPassword || !passwords.confirmPassword) {
      setErrorPass(t('settings.fillAll')); return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setErrorPass(t('settings.passwordsMismatch')); return;
    }
    const pwError = getPasswordError(passwords.newPassword);
    if (pwError === 'tooShort') { setErrorPass(t('settings.passwordTooShort')); return; }
    if (pwError === 'tooWeak') { setErrorPass(t('settings.passwordTooWeak')); return; }
    setSavingPass(true);
    try {
      await api.put('/settings/change-password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setSavedPass(true);
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setTimeout(() => setSavedPass(false), 3000);
    } catch (err) {
      setErrorPass(getErrorMessage(err) || t('settings.changePasswordError'));
    } finally {
      setSavingPass(false);
    }
  };

  const handleGenerateTelegramLink = async () => {
    setTelegramError('');
    setTelegramBusy(true);
    try {
      const { deepLink } = await authApi.generateTelegramLinkCode();
      setTelegramDeepLink(deepLink);
      if (!deepLink) setTelegramError(t('settings.telegramNotConfigured'));
    } catch (err) {
      setTelegramError(getErrorMessage(err) || t('settings.telegramError'));
    } finally {
      setTelegramBusy(false);
    }
  };

  const handleClientTgToggle = async (value: boolean) => {
    setClientTgError('');
    setClientTg(value);
    setClientTgBusy(true);
    try {
      await api.put('/settings', { clientTelegramEnabled: value });
    } catch (err) {
      setClientTg(!value);
      setClientTgError(getErrorMessage(err) || t('settings.clientTgError'));
    } finally {
      setClientTgBusy(false);
    }
  };

  const handleUnlinkTelegram = async () => {
    setTelegramError('');
    setTelegramBusy(true);
    try {
      await authApi.unlinkTelegram();
      setTelegramLinked(false);
      setTelegramDeepLink(null);
    } catch (err) {
      setTelegramError(getErrorMessage(err) || t('settings.telegramError'));
    } finally {
      setTelegramBusy(false);
    }
  };

  const toggleBookingLanguage = (l: BookingLang) => {
    setSettings(prev => {
      const current = prev.bookingLanguages?.length ? prev.bookingLanguages : ['uk', 'en'];
      const isEnabled = current.includes(l);
      if (isEnabled && current.length === 1) return prev; // at least one language must stay enabled
      const next = isEnabled ? current.filter(x => x !== l) : [...current, l];
      const defaultLang = next.includes(prev.defaultBookingLanguage || 'uk') ? prev.defaultBookingLanguage : next[0];
      return { ...prev, bookingLanguages: next, defaultBookingLanguage: defaultLang };
    });
  };

  const updateWorkingHour = (day: string, field: keyof WorkingDay, value: string | boolean) => {
    setSettings(prev => ({
      ...prev,
      workingHours: {
        ...prev.workingHours,
        [day]: { ...prev.workingHours[day], [field]: value },
      },
    }));
  };

  if (loading) return <div className="text-center py-12 text-ink-muted">{t('common.loading')}</div>;
  if (loadError) return (
    <div className="text-center py-12">
      <p className="text-sm text-red-600 mb-3">{loadError}</p>
      <button onClick={loadSettings} className="btn btn-secondary">{t('common.retry')}</button>
    </div>
  );

  // Telegram-сповіщення персональні для кожного користувача — окрема вкладка
  // «Сповіщення», однакова для адміна й майстра.
  const telegramCard = (
    <div className="ds-card overflow-hidden">
      <div className="ds-card-header">
        <div>
          <h2 className="text-base font-semibold text-ink flex items-center gap-2">
            <Send size={18} className="text-brand" /> {t('settings.telegramTitle')}
          </h2>
          <p className="text-sm text-ink-muted mt-0.5">{t('settings.telegramDesc')}</p>
        </div>
      </div>
      <div className="px-6 py-5 space-y-4">
        {telegramLinked === true ? (
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-brand-dark text-sm font-medium">
              <Check size={16} /> {t('settings.telegramLinked')}
            </div>
            <button onClick={handleUnlinkTelegram} disabled={telegramBusy} className="btn btn-secondary">
              <X size={16} /> {t('settings.telegramUnlink')}
            </button>
          </div>
        ) : telegramDeepLink ? (
          <div className="space-y-3">
            <p className="text-sm text-ink-secondary">{t('settings.telegramOpenLink')}</p>
            <a href={telegramDeepLink} target="_blank" rel="noopener noreferrer" className="btn btn-primary inline-flex">
              <Send size={16} /> {t('settings.telegramOpenBtn')}
            </a>
            <p className="text-xs text-ink-muted">{t('settings.telegramWaiting')}</p>
          </div>
        ) : (
          <button onClick={handleGenerateTelegramLink} disabled={telegramBusy} className="btn btn-primary">
            <Send size={16} /> {t('settings.telegramConnectBtn')}
          </button>
        )}
        {telegramError && (
          <div className="bg-red-50 border border-red-200 rounded-sm px-4 py-3">
            <p className="text-sm text-red-600">{telegramError}</p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold text-ink tracking-tight flex items-center gap-2">
        <SettingsIcon size={24} className="text-brand" />
        {t('settings.title')}
      </h1>

      {/* Tabs — "Загальне"/"Бронювання" редагує лише admin (PUT /settings admin-only на бекенді) */}
      <div className="flex flex-wrap gap-1 bg-canvas-soft p-1 rounded-sm w-fit">
        {(isAdmin ? [
          ['general', t('settings.tabGeneral')],
          ['booking', t('settings.tabBookingPage')],
          ['notifications', t('settings.tabNotifications')],
          ['security', t('settings.tabSecurity')],
          ['billing', t('billing.tab')],
        ] as const : [
          ['notifications', t('settings.tabNotifications')],
          ['security', t('settings.tabSecurity')],
        ] as const).map(([tab, label]) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-xs text-sm font-medium transition-all
              ${activeTab === tab ? 'bg-surface text-brand-dark shadow-sm' : 'text-ink-secondary hover:text-ink'}`}>
            {label}
          </button>
        ))}
      </div>

      {activeTab === 'billing' && isAdmin && <BillingTab />}

      {/* Заклад: загальна інформація + години роботи */}
      {activeTab === 'general' && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Загальна інформація */}
          <div className="ds-card overflow-hidden h-fit">
            <div className="ds-card-header">
              <div>
                <h2 className="text-base font-semibold text-ink">{t('settings.generalInfo')}</h2>
                <p className="text-sm text-ink-muted mt-0.5">{t('settings.generalInfoDesc')}</p>
              </div>
            </div>
            <div className="px-6 py-5 space-y-4">
              {[
                { label: t('settings.fieldShopName'), key: 'shopName' as const,  type: 'text',  placeholder: 'BarberShop' },
                { label: t('settings.fieldAddress'),        key: 'address' as const,   type: 'text',  placeholder: t('settings.addressPlaceholder') },
                { label: t('settings.fieldPhone'),       key: 'phone' as const,     type: 'tel',   placeholder: '+380671234567' },
                { label: t('settings.fieldEmail'),         key: 'email' as const,     type: 'email', placeholder: 'shop@gmail.com' },
                { label: t('settings.fieldWebsite'),         key: 'websiteUrl' as const,     type: 'text', placeholder: 'https://instagram.com/yourshop' },
              ].map(({ label, key, type, placeholder }) => (
                <div key={key}>
                  <label className="field-label">{label}</label>
                  <input
                    type={type}
                    value={settings[key] || ''}
                    onChange={e => setSettings(prev => ({ ...prev, [key]: e.target.value }))}
                    placeholder={placeholder}
                    className="field-input"
                  />
                </div>
              ))}
              <div>
                <label className="field-label">{t('settings.fieldCoordinates')}</label>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number" step="0.000001"
                    value={settings.latitude ?? ''}
                    onChange={e => setSettings(prev => ({ ...prev, latitude: e.target.value === '' ? null : Number(e.target.value) }))}
                    placeholder={t('settings.fieldLatitude')}
                    className="field-input"
                  />
                  <input
                    type="number" step="0.000001"
                    value={settings.longitude ?? ''}
                    onChange={e => setSettings(prev => ({ ...prev, longitude: e.target.value === '' ? null : Number(e.target.value) }))}
                    placeholder={t('settings.fieldLongitude')}
                    className="field-input"
                  />
                </div>
                <p className="text-xs text-ink-muted mt-1.5">{t('settings.coordinatesHint')}</p>
              </div>
              <div>
                <label className="field-label">{t('settings.fieldCountry')}</label>
                <select
                  value={settings.country || 'OTHER'}
                  onChange={e => setSettings(prev => ({ ...prev, country: e.target.value as ShopCountry }))}
                  className="field-input"
                >
                  {SHOP_COUNTRIES.map(c => (
                    <option key={c} value={c}>{t(`settings.country${c}`)}</option>
                  ))}
                </select>
                <p className="text-xs text-ink-muted mt-1.5">{t('settings.fieldCountryHint')}</p>
              </div>
              <div>
                <label className="field-label">{t('settings.fieldCurrency')}</label>
                <select
                  value={settings.currency || 'UAH'}
                  onChange={e => setSettings(prev => ({ ...prev, currency: e.target.value }))}
                  className="field-input"
                >
                  {CURRENCIES.map(c => (
                    <option key={c.code} value={c.code}>{c.code} ({c.symbol})</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label">{t('settings.fieldTimezone')}</label>
                <select
                  value={settings.timezone || 'Europe/Kyiv'}
                  onChange={e => setSettings(prev => ({ ...prev, timezone: e.target.value }))}
                  className="field-input"
                >
                  {TIMEZONES.map(tz => (
                    <option key={tz.value} value={tz.value}>{tz.label}</option>
                  ))}
                </select>
                <p className="text-xs text-ink-muted mt-1.5">{t('settings.fieldTimezoneHint')}</p>
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="serviceRangesEnabled"
                    checked={!!settings.serviceRangesEnabled}
                    onChange={e => setSettings(prev => ({ ...prev, serviceRangesEnabled: e.target.checked }))}
                    className="w-4 h-4 text-brand rounded flex-shrink-0 focus:ring-brand"
                  />
                  <label htmlFor="serviceRangesEnabled" className="field-label !mb-0">{t('settings.fieldServiceRanges')}</label>
                </div>
                <p className="text-xs text-ink-muted mt-1.5">{t('settings.fieldServiceRangesHint')}</p>
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="bookingGroupByCategory"
                    checked={!!settings.bookingGroupByCategory}
                    onChange={e => setSettings(prev => ({ ...prev, bookingGroupByCategory: e.target.checked }))}
                    className="w-4 h-4 text-brand rounded flex-shrink-0 focus:ring-brand"
                  />
                  <label htmlFor="bookingGroupByCategory" className="field-label !mb-0">{t('settings.fieldGroupByCategory')}</label>
                </div>
                <p className="text-xs text-ink-muted mt-1.5">{t('settings.fieldGroupByCategoryHint')}</p>
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="reviewRequestsEnabled"
                    checked={settings.reviewRequestsEnabled !== false}
                    onChange={e => setSettings(prev => ({ ...prev, reviewRequestsEnabled: e.target.checked }))}
                    className="w-4 h-4 text-brand rounded flex-shrink-0 focus:ring-brand"
                  />
                  <label htmlFor="reviewRequestsEnabled" className="field-label !mb-0">{t('settings.fieldReviewRequests')}</label>
                </div>
                <p className="text-xs text-ink-muted mt-1.5">{t('settings.fieldReviewRequestsHint')}</p>
              </div>
              <div>
                <div className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    id="staffBookingConfirmation"
                    checked={!!settings.staffBookingConfirmation}
                    onChange={e => setSettings(prev => ({ ...prev, staffBookingConfirmation: e.target.checked }))}
                    className="w-4 h-4 text-brand rounded flex-shrink-0 focus:ring-brand"
                  />
                  <label htmlFor="staffBookingConfirmation" className="field-label !mb-0">{t('settings.fieldStaffBookingConfirmation')}</label>
                </div>
                <p className="text-xs text-ink-muted mt-1.5">{t('settings.fieldStaffBookingConfirmationHint')}</p>
              </div>
              {/* Вкладка Invoicek існує лише для салонів у Чехії — тож і перемикач. */}
              {settings.country === 'CZ' && (
                <div>
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      id="invoicekTabEnabled"
                      checked={settings.invoicekTabEnabled !== false}
                      onChange={e => setSettings(prev => ({ ...prev, invoicekTabEnabled: e.target.checked }))}
                      className="w-4 h-4 text-brand rounded flex-shrink-0 focus:ring-brand"
                    />
                    <label htmlFor="invoicekTabEnabled" className="field-label !mb-0">{t('settings.fieldInvoicekTab')}</label>
                  </div>
                  <p className="text-xs text-ink-muted mt-1.5">{t('settings.fieldInvoicekTabHint')}</p>
                </div>
              )}
              <div>
                <label className="field-label" htmlFor="bookingOpenUntil">{t('settings.fieldBookingOpenUntil')}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="date"
                    id="bookingOpenUntil"
                    value={settings.bookingOpenUntil || ''}
                    onChange={e => setSettings(prev => ({ ...prev, bookingOpenUntil: e.target.value }))}
                    className="field-input"
                  />
                  {settings.bookingOpenUntil && (
                    <button type="button" onClick={() => setSettings(prev => ({ ...prev, bookingOpenUntil: '' }))}
                      className="btn btn-secondary whitespace-nowrap">
                      {t('settings.bookingOpenUntilClear')}
                    </button>
                  )}
                </div>
                <p className="text-xs text-ink-muted mt-1.5">{t('settings.fieldBookingOpenUntilHint')}</p>
              </div>
              <div>
                <label className="field-label" htmlFor="bookingMinLeadMinutes">{t('settings.fieldBookingMinLead')}</label>
                <select
                  id="bookingMinLeadMinutes"
                  value={settings.bookingMinLeadMinutes || 0}
                  onChange={e => setSettings(prev => ({ ...prev, bookingMinLeadMinutes: Number(e.target.value) }))}
                  className="field-input"
                >
                  {LEAD_OPTIONS.map(min => (
                    <option key={min} value={min}>
                      {min === 0 ? t('settings.bookingMinLeadNone')
                        : min < 60 ? t('settings.bookingMinLeadMinutes', { n: min })
                        : t('settings.bookingMinLeadHours', { n: min / 60 })}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-ink-muted mt-1.5">{t('settings.fieldBookingMinLeadHint')}</p>
              </div>
              <div>
                <p className="field-label">{t('settings.bookingFieldsTitle')}</p>
                <div className="space-y-2">
                  {BOOKING_FIELD_KEYS.map(key => {
                    const current = settings.bookingFields?.[key] || 'off';
                    return (
                      <div key={key} className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 sm:gap-3">
                        <span className="text-sm text-ink">{t(BOOKING_FIELD_LABEL_KEYS[key])}</span>
                        <div role="radiogroup" aria-label={t(BOOKING_FIELD_LABEL_KEYS[key])}
                          className="inline-flex rounded-sm border border-line overflow-hidden self-start sm:self-auto">
                          {BOOKING_FIELD_MODES.map(mode => (
                            <button
                              key={mode}
                              type="button"
                              role="radio"
                              aria-checked={current === mode}
                              onClick={() => setSettings(prev => ({
                                ...prev,
                                bookingFields: { ...DEFAULT_BOOKING_FIELDS, ...prev.bookingFields, [key]: mode },
                              }))}
                              className={`px-3 py-1.5 text-xs font-medium border-l border-line first:border-l-0 transition-colors ${
                                current === mode ? 'bg-brand text-white' : 'bg-surface text-ink-secondary hover:bg-canvas'
                              }`}
                            >
                              {t(BOOKING_FIELD_MODE_LABEL_KEYS[mode])}
                            </button>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-ink-muted mt-1.5">{t('settings.bookingFieldsHint')}</p>
              </div>
              <div>
                <label className="field-label">{t('settings.fieldDurationUnit')}</label>
                <select
                  value={settings.durationDisplayUnit || 'minutes'}
                  onChange={e => setSettings(prev => ({ ...prev, durationDisplayUnit: e.target.value === 'hours' ? 'hours' : 'minutes' }))}
                  className="field-input"
                >
                  <option value="minutes">{t('settings.durationUnitMinutes')}</option>
                  <option value="hours">{t('settings.durationUnitHours')}</option>
                </select>
                <p className="text-xs text-ink-muted mt-1.5">{t('settings.fieldDurationUnitHint')}</p>
              </div>
              <div className="flex justify-end pt-2">
                <button onClick={handleInfoSave} disabled={saving} className="btn btn-primary">
                  {savedInfo ? <><Check size={16}/> {t('settings.saved')}</> : <><Save size={16}/> {t('common.save')}</>}
                </button>
              </div>
            </div>
          </div>

          {/* Години роботи */}
          <div className="ds-card overflow-hidden h-fit">
            <div className="ds-card-header">
              <div>
                <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                  <Clock size={18} className="text-brand" /> {t('settings.workingHours')}
                </h2>
                <p className="text-sm text-ink-muted mt-0.5">{t('settings.workingHoursDesc')}</p>
              </div>
            </div>
            <div className="px-6 py-5 space-y-4">
              {DAYS.map(({ key, label }) => {
                const day = settings.workingHours[key] || { isOpen: true, from: '09:00', to: '19:00' };
                return (
                  <div key={key} className="flex flex-wrap items-center gap-3">
                    <input
                      type="checkbox"
                      checked={day.isOpen}
                      onChange={e => updateWorkingHour(key, 'isOpen', e.target.checked)}
                      className="w-4 h-4 text-brand rounded flex-shrink-0 focus:ring-brand"
                    />
                    <span className={`text-sm font-medium w-24 flex-shrink-0 ${day.isOpen ? 'text-ink-secondary' : 'text-ink-muted'}`}>
                      {label}
                    </span>
                    {day.isOpen ? (
                      <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                        <input
                          type="time"
                          value={day.from}
                          onChange={e => updateWorkingHour(key, 'from', e.target.value)}
                          className="field-input flex-1 py-1.5"
                        />
                        <span className="text-ink-muted text-sm">—</span>
                        <input
                          type="time"
                          value={day.to}
                          onChange={e => updateWorkingHour(key, 'to', e.target.value)}
                          className="field-input flex-1 py-1.5"
                        />
                      </div>
                    ) : (
                      <span className="text-sm text-ink-muted italic">{t('settings.dayOff')}</span>
                    )}
                  </div>
                );
              })}
              <div className="flex justify-end pt-4 border-t border-line">
                <button onClick={handleInfoSave} disabled={saving} className="btn btn-primary">
                  {savedInfo ? <><Check size={16}/> {t('settings.saved')}</> : <><Save size={16}/> {t('common.save')}</>}
                </button>
              </div>
            </div>
          </div>

      </div>
      )}

      {/* Сторінка бронювання: посилання/QR + оформлення */}
      {activeTab === 'booking' && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          <div className="space-y-6 h-fit">
          {/* Посилання для запису */}
          {salonSlug && (
            <div className="ds-card overflow-hidden h-fit">
              <div className="ds-card-header">
                <div>
                  <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                    <Link2 size={18} className="text-brand" /> {t('settings.bookingLink.title')}
                  </h2>
                  <p className="text-sm text-ink-muted mt-0.5">{t('settings.bookingLink.desc')}</p>
                </div>
              </div>
              <div className="px-6 py-5">
                <BookingLinkCard slug={salonSlug} />
              </div>
            </div>
          )}
          </div>

          {/* Оформлення сторінки бронювання */}
          <div className="ds-card overflow-hidden h-fit">
            <div className="ds-card-header">
              <div>
                <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                  <Palette size={18} className="text-brand" /> {t('settings.branding.title')}
                </h2>
                <p className="text-sm text-ink-muted mt-0.5">{t('settings.branding.desc')}</p>
              </div>
            </div>
            <div className="px-6 py-5 space-y-4">
              <ImageCropField
                label={t('settings.branding.coverImageUrl')}
                hint={t('settings.branding.coverHint')}
                existingUrl={settings.coverImageUrl || undefined}
                value={null}
                onChange={change => handleBrandingImage('cover', change)}
                aspect={3}
                maxOutputWidth={1800}
                previewClassName="w-48 h-16"
                busy={uploadingImage === 'cover'}
              />
              <ImageCropField
                label={t('settings.branding.logoUrl')}
                hint={t('settings.branding.logoHint')}
                existingUrl={settings.logoUrl || undefined}
                value={null}
                onChange={change => handleBrandingImage('logo', change)}
                aspect={1}
                maxOutputWidth={1000}
                outputType="image/png"
                previewClassName="w-16 h-16"
                busy={uploadingImage === 'logo'}
              />
              <div>
                <label className="field-label">{t('settings.branding.tagline')}</label>
                <input
                  type="text"
                  value={settings.tagline || ''}
                  onChange={e => setSettings(prev => ({ ...prev, tagline: e.target.value }))}
                  placeholder={t('settings.branding.taglinePlaceholder')}
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">{t('settings.branding.accentColor')}</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={settings.accentColor || '#c08a34'}
                    onChange={e => setSettings(prev => ({ ...prev, accentColor: e.target.value }))}
                    className="h-9 w-14 rounded-xs border border-line cursor-pointer bg-transparent"
                  />
                  <button
                    type="button"
                    onClick={() => setSettings(prev => ({ ...prev, accentColor: '' }))}
                    className="text-xs text-ink-muted hover:text-ink"
                  >
                    {t('settings.branding.resetColor')}
                  </button>
                </div>
              </div>
              <div>
                <label className="field-label">{t('settings.branding.languagesTitle')}</label>
                <p className="text-xs text-ink-muted mb-2">{t('settings.branding.languagesDesc')}</p>
                <div className="space-y-2">
                  {BOOKING_LANGS.map(l => {
                    const enabled = (settings.bookingLanguages?.length ? settings.bookingLanguages : ['uk', 'en']).includes(l);
                    const isDefault = (settings.defaultBookingLanguage || 'uk') === l;
                    return (
                      <div key={l} className="flex items-center gap-3">
                        <input
                          type="checkbox"
                          id={`lang-${l}`}
                          checked={enabled}
                          onChange={() => toggleBookingLanguage(l)}
                          className="w-4 h-4 text-brand rounded flex-shrink-0 focus:ring-brand"
                        />
                        <label htmlFor={`lang-${l}`} className="text-sm text-ink-secondary flex-1">
                          {t(`settings.branding.language${l[0].toUpperCase()}${l.slice(1)}`)}
                        </label>
                        <label className={`flex items-center gap-1.5 text-xs ${enabled ? 'text-ink-muted' : 'text-line-medium'}`}>
                          <input
                            type="radio"
                            name="defaultBookingLanguage"
                            disabled={!enabled}
                            checked={isDefault}
                            onChange={() => setSettings(prev => ({ ...prev, defaultBookingLanguage: l }))}
                            className="w-3.5 h-3.5 text-brand focus:ring-brand"
                          />
                          {t('settings.branding.defaultLanguageLabel')}
                        </label>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-ink-muted mt-1.5">{t('settings.branding.languagesMinHint')}</p>
              </div>
              {salonSlug && (
                <a href={`${getSiteUrl()}/book/${salonSlug}`} target="_blank" rel="noreferrer"
                  className="text-xs text-brand hover:text-brand-dark font-medium w-fit block">
                  {t('settings.branding.previewLink')}
                </a>
              )}
              <div className="flex justify-end pt-2">
                <button onClick={handleInfoSave} disabled={saving} className="btn btn-primary">
                  {savedInfo ? <><Check size={16}/> {t('settings.saved')}</> : <><Save size={16}/> {t('common.save')}</>}
                </button>
              </div>
            </div>
          </div>

      </div>
      )}

      {/* Безпека: зміна пароля */}
      {activeTab === 'security' && (
      <div className="max-w-xl">
          <div className="ds-card overflow-hidden">
            <div className="ds-card-header">
              <div>
                <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                  <Lock size={18} className="text-brand" /> {t('settings.changePassword')}
                </h2>
                <p className="text-sm text-ink-muted mt-0.5">{t('settings.changePasswordDesc')}</p>
              </div>
            </div>
            <div className="px-6 py-5 space-y-4">
              {[
                { label: t('settings.fieldCurrentPassword'),          key: 'currentPassword' as const },
                { label: t('settings.fieldNewPassword'),              key: 'newPassword' as const },
                { label: t('settings.fieldConfirmPassword'),  key: 'confirmPassword' as const },
              ].map(({ label, key }) => (
                <div key={key}>
                  <label className="field-label">{label}</label>
                  <input
                    type="password"
                    value={passwords[key]}
                    onChange={e => setPasswords(prev => ({ ...prev, [key]: e.target.value }))}
                    placeholder="••••••••"
                    className="field-input"
                  />
                </div>
              ))}
              {errorPass && (
                <div className="bg-red-50 border border-red-200 rounded-sm px-4 py-3">
                  <p className="text-sm text-red-600">{errorPass}</p>
                </div>
              )}
              {savedPass && (
                <div className="bg-brand-soft border border-brand/20 rounded-sm px-4 py-3">
                  <p className="text-sm text-brand-dark">{t('settings.passwordChanged')}</p>
                </div>
              )}
              <div className="flex justify-end pt-2">
                <button onClick={handlePasswordSave} disabled={savingPass} className="btn btn-primary">
                  {savedPass ? <><Check size={16}/> {t('settings.changed')}</> : <><Lock size={16}/> {t('settings.changePasswordBtn')}</>}
                </button>
              </div>
            </div>
          </div>

      </div>
      )}

      {/* Сповіщення: Telegram */}
      {activeTab === 'notifications' && (
      <div className="max-w-xl space-y-4">
        {telegramCard}
        {telegramLinked === true && <p className="text-sm text-ink-muted px-1">{t('settings.telegramPrefsInBot')}</p>}
        {isAdmin && clientTg !== null && (
          <div className="ds-card overflow-hidden">
            <div className="ds-card-header">
              <div>
                <h2 className="text-base font-semibold text-ink flex items-center gap-2">
                  <Send size={18} className="text-brand" /> {t('settings.clientTgTitle')}
                </h2>
                <p className="text-sm text-ink-muted mt-0.5">{t('settings.clientTgDesc')}</p>
              </div>
            </div>
            <div className="px-6 py-5 space-y-2">
              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="clientTelegramEnabled"
                  checked={clientTg}
                  disabled={clientTgBusy}
                  onChange={e => handleClientTgToggle(e.target.checked)}
                  className="w-4 h-4 text-brand rounded flex-shrink-0 focus:ring-brand"
                />
                <label htmlFor="clientTelegramEnabled" className="field-label !mb-0">{t('settings.clientTgToggle')}</label>
              </div>
              <p className="text-xs text-ink-muted">{clientTg ? t('settings.clientTgOnHint') : t('settings.clientTgOffHint')}</p>
              {clientTgError && <p className="text-sm text-red-600">{clientTgError}</p>}
            </div>
          </div>
        )}
        {isAdmin && <SmsCreditsCard />}
      </div>
      )}
    </div>
  );
};

export default Settings;