import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router';
import { Eye, EyeOff, Handshake, Link2, LogIn, Info, ArrowUpRight } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { salonApi } from '../api';
import { useLocale } from '../i18n/LocaleContext';
import LanguageToggle from '../components/LanguageToggle';
import PhoneInput from '../components/PhoneInput';
import LoginShowcase from '../components/login/LoginShowcase';
import { defaultRouteForRole } from '../utils/roleRoutes';
import { resolveErrorMessage } from '../utils/errors';
import { getPasswordError } from '../utils/passwordValidation';

// 32 символи — межа, зумовлена лімітом MongoDB Atlas на довжину назви бази
// даних (38 байт мінус префікс `salon_`, 6 символів). Див. routes/salonRoutes.js.
const MAX_SLUG_LEN = 32;

// Сайт про hirnix — та сама кнопка «Дізнатися більше», що на сторінці входу.
const MARKETING_URL = 'https://hirnix.studio/?utm_source=app&utm_medium=register';

// Без обрізання — потрібно окремо, щоб визначити, чи довелось обрізати
// (для попередження користувачу), не втрачаючи саму інформацію про це.
const sanitizeSlug = (value: string): string =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

const slugify = (value: string): string =>
  sanitizeSlug(value).slice(0, MAX_SLUG_LEN).replace(/-+$/, '');

// + і 8–15 цифр — та сама перевірка, що на сервері.
const isValidPhone = (value: string) => /^\+\d{8,15}$/.test(value.replace(/[\s\-()]/g, ''));

const RegisterSalon = () => {
  const { t, lang } = useLocale();
  const navigate = useNavigate();
  const { registerSalon } = useAuth();
  const [searchParams] = useSearchParams();
  const invitationToken = searchParams.get('token') || '';
  // Партнерське посилання (/register-salon?ref=КОД) — реєстрація без
  // запрошення, але з обовʼязковим телефоном власника.
  const partnerCode = searchParams.get('ref') || '';
  const viaPartner = !invitationToken && !!partnerCode;

  const [invitationStatus, setInvitationStatus] = useState<'checking' | 'valid' | 'invalid'>('checking');
  const [partnerName, setPartnerName] = useState('');

  const [salonName, setSalonName] = useState('');
  const [slug, setSlug]           = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [slugTruncated, setSlugTruncated] = useState(false);
  const [ownerName, setOwnerName]   = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [ownerPassword, setOwnerPassword]   = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  // Пояснення «що таке адреса салону» — за кнопкою «і».
  const [slugInfoOpen, setSlugInfoOpen] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (viaPartner) {
      salonApi.validatePartner(partnerCode)
        .then(res => {
          setPartnerName(res.partnerName);
          setInvitationStatus('valid');
        })
        .catch(() => setInvitationStatus('invalid'));
      return;
    }
    if (!invitationToken) {
      setInvitationStatus('invalid');
      return;
    }
    salonApi.validateInvitation(invitationToken)
      .then(res => {
        setOwnerEmail(res.email);
        setInvitationStatus('valid');
      })
      .catch(() => setInvitationStatus('invalid'));
  }, [invitationToken, partnerCode, viaPartner]);

  const phoneOk = isValidPhone(ownerPhone);
  // Лише код країни без номера — вважаємо порожнім.
  const phoneEntered = /\d{4,}/.test(ownerPhone.replace(/^\+\d{1,3}/, ''));

  const handleSalonNameChange = (value: string) => {
    setSalonName(value);
    if (!slugTouched) {
      setSlug(slugify(value));
      setSlugTruncated(sanitizeSlug(value).length > MAX_SLUG_LEN);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!salonName || !ownerName || !ownerEmail || !ownerPassword) {
      setError(t('registerSalon.fillAll'));
      return;
    }
    const pwError = getPasswordError(ownerPassword);
    if (pwError === 'tooShort') { setError(t('registerSalon.passwordTooShort')); return; }
    if (pwError === 'tooWeak') { setError(t('registerSalon.passwordTooWeak')); return; }
    if (ownerPassword !== confirmPassword) {
      setError(t('registerSalon.passwordMismatch'));
      return;
    }
    if (viaPartner && !phoneEntered) {
      setError(t('registerSalon.phoneRequired'));
      return;
    }
    if (phoneEntered && !phoneOk) {
      setError(t('registerSalon.phoneInvalid'));
      return;
    }
    setLoading(true); setError('');
    try {
      const user = await registerSalon({
        salonName,
        slug: slug.trim() || undefined,
        ownerName,
        ownerEmail,
        ownerPassword,
        ...(viaPartner ? { ref: partnerCode } : { token: invitationToken }),
        ...(phoneEntered ? { ownerPhone } : {}),
        lang,
      });
      navigate(defaultRouteForRole(user.role));
    } catch (err) {
      setError(resolveErrorMessage(err, t, t('registerSalon.fillAll')));
    } finally {
      setLoading(false);
    }
  };

  const logo = (
    <div className="inline-flex items-center gap-2.5">
      <img src="/icon.png" alt="" className="w-9 h-9 rounded-md shadow-brand"/>
      <span className="text-2xl font-extrabold text-ink inline-flex items-baseline" style={{ letterSpacing: '-0.03em' }}>
        hirnix
        <span className="w-1.5 h-1.5 rounded-full bg-brand ml-0.5 self-end mb-1" />
      </span>
    </div>
  );

  // Ті самі пункти, що на сторінці входу; партнерським — ще «ми зателефонуємо».
  const points = [
    t('login.heroPoint1'),
    t('login.heroPoint2'),
    t('login.heroPoint3'),
    ...(viaPartner ? [t('registerSalon.heroPointCall')] : []),
  ];

  return (
    // Той самий макет, що й вхід (pages/Login.tsx): зліва — що дає hirnix,
    // справа — окрема панель із формою. На телефоні спершу форма.
    <div className="min-h-screen bg-canvas flex flex-col lg:flex-row">
      {/* Шапка для телефона */}
      <header className="lg:hidden px-4 sm:px-6 pt-5 flex items-center justify-between">
        {logo}
        <LanguageToggle />
      </header>

      <div className="order-2 lg:order-1 flex-1 min-w-0 flex flex-col">
        <header className="hidden lg:flex px-10 xl:px-16 pt-8">{logo}</header>
        <main className="flex-1 flex items-center px-4 sm:px-6 lg:px-10 xl:px-16 py-10 lg:py-12">
          <div className="w-full flex items-center justify-center gap-12 2xl:gap-16">
            <section className="max-w-xl">
              <p className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
                <span className="w-1.5 h-1.5 rounded-full bg-brand" />{t('login.heroEyebrow')}
              </p>
              <h1 className="mt-4 text-3xl sm:text-4xl xl:text-5xl font-extrabold text-ink leading-[1.08]" style={{ letterSpacing: '-0.03em' }}>
                {t('registerSalon.heroTitle')}
              </h1>
              <p className="mt-5 text-base sm:text-lg text-ink-secondary leading-relaxed">{t('registerSalon.heroSub')}</p>
              <ul className="mt-6 border-l-2 border-brand pl-4 space-y-2">
                {points.map(text => (
                  <li key={text} className="text-sm sm:text-[15px] font-medium text-ink">{text}</li>
                ))}
              </ul>
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                <a href={MARKETING_URL} target="_blank" rel="noopener" className="btn btn-primary !rounded-full px-7 py-3.5 text-base">
                  {t('login.heroCta')} <ArrowUpRight size={18}/>
                </a>
                <span className="text-sm text-ink-muted">{t('login.heroOffer')}</span>
              </div>
              <div className="lg:hidden mt-10 pb-4 flex justify-center">
                <LoginShowcase compact />
              </div>
            </section>
            <div className="hidden 2xl:block shrink-0">
              <LoginShowcase />
            </div>
          </div>
        </main>
      </div>

      {/* Форма — окрема панель праворуч */}
      <aside className="order-1 lg:order-2 lg:w-[500px] xl:w-[560px] shrink-0 lg:min-h-screen lg:bg-surface lg:border-l lg:border-line flex flex-col">
        <div className="hidden lg:flex justify-end px-10 pt-8"><LanguageToggle /></div>
        <div className="flex-1 flex flex-col justify-center px-4 sm:px-6 lg:px-12 xl:px-16 py-6 lg:py-10">
          <div className="w-full max-w-md mx-auto">
            <div className="bg-surface border border-line rounded-lg shadow-lg p-6 sm:p-8 lg:border-0 lg:shadow-none lg:p-0 lg:rounded-none">
              {invitationStatus === 'checking' && (
                <p className="text-center text-sm text-ink-secondary py-10">{t('registerSalon.invitationCheckingTitle')}</p>
              )}

              {invitationStatus === 'invalid' && (
                <div className="py-6">
                  <h2 className="text-xl lg:text-2xl font-bold text-ink mb-2">
                    {t(viaPartner ? 'registerSalon.partnerInvalidTitle' : 'registerSalon.invitationInvalidTitle')}
                  </h2>
                  <p className="text-sm text-ink-secondary">
                    {t(viaPartner ? 'registerSalon.partnerInvalidDesc' : 'registerSalon.invitationInvalidDesc')}
                  </p>
                </div>
              )}

              {invitationStatus === 'valid' && (
                <>
                  <div className="mb-6">
                    <h2 className="text-xl lg:text-2xl font-bold text-ink">{t('registerSalon.title')}</h2>
                    <p className="text-sm text-ink-muted mt-1">{t('registerSalon.cardSubtitle')}</p>
                  </div>
                  {viaPartner && partnerName && (
                    <div className="flex items-center gap-2 bg-brand-extra-soft text-brand-dark rounded-sm px-3 py-2.5 mb-6 text-sm">
                      <Handshake size={16} className="shrink-0" />
                      <span>{t('registerSalon.partnerInviteBadge', { name: partnerName })}</span>
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-6">
                    {/* Салон */}
                    <fieldset className="space-y-4">
                      <legend className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted mb-3">{t('registerSalon.sectionSalon')}</legend>
                      <div>
                        <label className="field-label">{t('registerSalon.salonNameLabel')}</label>
                        <input
                          type="text"
                          className="field-input py-3"
                          placeholder={t('registerSalon.salonNamePlaceholder')}
                          value={salonName}
                          onChange={e => handleSalonNameChange(e.target.value)}
                          autoFocus
                        />
                      </div>
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <div className="flex items-center gap-1.5">
                            <label className="field-label !mb-0" htmlFor="salon-slug">{t('registerSalon.slugLabel')}</label>
                            <button
                              type="button"
                              onClick={() => setSlugInfoOpen(v => !v)}
                              aria-expanded={slugInfoOpen}
                              aria-controls="slug-info"
                              aria-label={t('registerSalon.slugInfoToggle')}
                              title={t('registerSalon.slugInfoToggle')}
                              className={`inline-flex items-center justify-center w-5 h-5 rounded-full transition-colors ${
                                slugInfoOpen ? 'bg-brand text-white' : 'text-ink-muted hover:text-brand'
                              }`}
                            >
                              <Info size={14} />
                            </button>
                          </div>
                          <span className={`text-xs ${slug.length >= MAX_SLUG_LEN ? 'text-amber-500 font-medium' : 'text-ink-muted'}`}>
                            {slug.length}/{MAX_SLUG_LEN}
                          </span>
                        </div>
                        <div className="flex items-stretch rounded-sm border border-line bg-surface transition-shadow duration-150 focus-within:border-brand focus-within:ring-4 focus-within:ring-brand/15 overflow-hidden">
                          <span className="hidden sm:flex items-center pl-3.5 pr-1 text-sm text-ink-muted bg-canvas-soft border-r border-line select-none">
                            {window.location.host}/book/
                          </span>
                          <input
                            id="salon-slug"
                            type="text"
                            className="flex-1 min-w-0 bg-transparent px-3 py-3 text-sm text-ink outline-none placeholder:text-ink-muted dark:placeholder:text-ink-secondary"
                            placeholder={t('registerSalon.slugExample')}
                            value={slug}
                            onChange={e => {
                              setSlug(slugify(e.target.value));
                              setSlugTouched(true);
                              setSlugTruncated(sanitizeSlug(e.target.value).length > MAX_SLUG_LEN);
                            }}
                          />
                        </div>
                        {!slugInfoOpen && (
                          <p className="text-xs text-ink-muted mt-1.5">{t('registerSalon.slugShort')}</p>
                        )}
                        {slugInfoOpen && (
                        <div id="slug-info" className="mt-2 rounded-sm bg-canvas-soft border border-line px-3.5 py-3 text-xs text-ink-secondary space-y-2">
                          <p>{t('registerSalon.slugWhat')}</p>
                          <ul className="space-y-1.5">
                            <li className="flex gap-2">
                              <Link2 size={14} className="shrink-0 mt-px text-brand" />
                              <span>
                                {t('registerSalon.slugUseBooking')}{' '}
                                <span className="font-medium text-ink break-all">{window.location.host}/book/{slug || t('registerSalon.slugExample')}</span>
                              </span>
                            </li>
                            <li className="flex gap-2">
                              <LogIn size={14} className="shrink-0 mt-px text-brand" />
                              <span>{t('registerSalon.slugUseLogin')}</span>
                            </li>
                          </ul>
                          <p>{t('registerSalon.slugTip')}</p>
                          <p className="font-medium text-amber-600 dark:text-amber-500">{t('registerSalon.slugPermanent')}</p>
                        </div>
                        )}
                        {slugTruncated && (
                          <p className="text-xs text-amber-500 mt-1">{t('registerSalon.slugTruncated', { max: MAX_SLUG_LEN })}</p>
                        )}
                      </div>
                    </fieldset>

                    {/* Власник */}
                    <fieldset className="space-y-4 pt-5 border-t border-line">
                      <legend className="sr-only">{t('registerSalon.sectionOwner')}</legend>
                      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted" aria-hidden="true">{t('registerSalon.sectionOwner')}</p>
                      <div>
                        <label className="field-label">{t('registerSalon.ownerNameLabel')}</label>
                        <input
                          type="text"
                          className="field-input py-3"
                          placeholder={t('registerSalon.ownerNamePlaceholder')}
                          value={ownerName}
                          onChange={e => setOwnerName(e.target.value)}
                          autoComplete="name"
                        />
                      </div>
                      <div>
                        <label className="field-label">{t('registerSalon.ownerEmailLabel')}</label>
                        <input
                          type="email"
                          className={`field-input py-3 ${viaPartner ? '' : 'bg-canvas-soft text-ink-secondary'}`}
                          placeholder="your@email.com"
                          value={ownerEmail}
                          onChange={e => setOwnerEmail(e.target.value)}
                          autoComplete="email"
                          readOnly={!viaPartner}
                        />
                        {!viaPartner && <p className="text-xs text-ink-muted mt-1.5">{t('registerSalon.emailLockedHint')}</p>}
                      </div>
                      <div>
                        <label className="field-label" htmlFor="owner-phone">
                          {t('registerSalon.ownerPhoneLabel')}
                          {viaPartner
                            ? <span className="text-red-500"> *</span>
                            : <span className="text-ink-muted font-normal"> ({t('registerSalon.ownerPhoneOptional')})</span>}
                        </label>
                        <PhoneInput
                          id="owner-phone"
                          value={ownerPhone}
                          onChange={setOwnerPhone}
                          invalid={phoneEntered && !phoneOk}
                        />
                        <p className="text-xs text-ink-muted mt-1.5">{t('registerSalon.ownerPhoneHint')}</p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="field-label">{t('registerSalon.ownerPasswordLabel')}</label>
                          <div className="relative">
                            <input
                              type={showPass ? 'text' : 'password'}
                              className="field-input py-3 pr-11"
                              placeholder="••••••••"
                              value={ownerPassword}
                              onChange={e => setOwnerPassword(e.target.value)}
                              autoComplete="new-password"
                            />
                            <button type="button"
                              onClick={() => setShowPass(!showPass)}
                              aria-label={showPass ? 'Hide password' : 'Show password'}
                              className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink-secondary">
                              {showPass ? <EyeOff size={18}/> : <Eye size={18}/>}
                            </button>
                          </div>
                        </div>
                        <div>
                          <label className="field-label">{t('registerSalon.confirmPasswordLabel')}</label>
                          <input
                            type={showPass ? 'text' : 'password'}
                            className="field-input py-3"
                            placeholder="••••••••"
                            value={confirmPassword}
                            onChange={e => setConfirmPassword(e.target.value)}
                            autoComplete="new-password"
                          />
                        </div>
                      </div>
                      <p className="text-xs text-ink-muted -mt-1">{t('registerSalon.passwordHint')}</p>
                    </fieldset>

                    {error && (
                      <div className="bg-red-50 border border-red-200 rounded-sm px-4 py-3">
                        <p className="text-sm text-red-600">{error}</p>
                      </div>
                    )}

                    <div>
                      <button type="submit" disabled={loading || (viaPartner && !phoneOk)} className="btn btn-primary w-full py-3">
                        {loading ? t('registerSalon.submitting') : t('registerSalon.submit')}
                      </button>
                      <p className="text-xs text-ink-muted text-center mt-3">{t('registerSalon.trialNote')}</p>
                    </div>
                  </form>
                </>
              )}

              <div className="mt-8 pt-6 border-t border-line text-center text-sm text-ink-secondary">
                {t('registerSalon.haveSalon')}{' '}
                <Link to="/login" className="text-brand hover:text-brand-dark font-semibold">
                  {t('registerSalon.signIn')}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
};

export default RegisterSalon;
