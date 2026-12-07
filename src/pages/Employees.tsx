import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router';
import { User, Plus, Star, Scissors, Pencil, UserX, UserCheck, ChevronUp, ChevronDown } from 'lucide-react';
import { employeeApi, reviewApi, clientApi, serviceApi, authApi } from '../api';
import { Employee, Client, Review, Service } from '../api/types';
import Modal from '../components/Modal';
import { useLocale } from '../i18n/LocaleContext';
import { getErrorCode, getErrorMessage } from '../utils/errors';
import { getPasswordError } from '../utils/passwordValidation';
import { missingFields, errorFieldClass } from '../utils/formValidation';
import PhoneInput from '../components/PhoneInput';
import Stars from '../components/reviews/Stars';
import ReviewsList from '../components/reviews/ReviewsList';
import { useShopCurrency, useShopBookingLanguages, useShopDefaultBookingLanguage, useShopServiceRangesEnabled } from '../context/SettingsContext';
import { formatPrice } from '../utils/money';
import { getCurrencySymbol } from '../constants/currencies';
import { BookingLang, BOOKING_LANG_LABELS } from '../i18n/bookingTranslations';

// Локальний стан форми зберігає спеціалізації рядком через кому — так само,
// як базове поле specialties — і розбивається на масив лише перед відправкою.
type EmployeeTranslationsForm = Partial<Record<BookingLang, { bio: string; specialtiesText: string; customRoleLabel: string }>>;

// Індивідуальні ціни майстра у формі — рядками (порожнє = базове значення).
const OVERRIDE_FIELDS = ['price', 'priceMax', 'duration', 'durationMax'] as const;
type OverrideField = typeof OVERRIDE_FIELDS[number];
// description / descTr — свій опис майстра (основна мова і переклади).
// imageUrl — схвалене фото майстра (лише показ); removeImage — адмін його прибирає.
type OverrideForm = Partial<Record<OverrideField, string>> & { description?: string; descTr?: Partial<Record<string, string>>; imageUrl?: string; removeImage?: boolean };
type OverridesForm = Record<string, OverrideForm>;
const hasOwnDescription = (ov: OverrideForm) =>
  !!ov.description?.trim() || Object.values(ov.descTr || {}).some(v => !!v?.trim());

const DAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

const DAY_LABELS: Record<'uk' | 'en', Record<typeof DAY_KEYS[number], string>> = {
  uk: { mon: 'Пн', tue: 'Вт', wed: 'Ср', thu: 'Чт', fri: 'Пт', sat: 'Сб', sun: 'Нд' },
  en: { mon: 'Mo', tue: 'Tu', wed: 'We', thu: 'Th', fri: 'Fr', sat: 'Sa', sun: 'Su' },
};

const defaultSchedule: Record<typeof DAY_KEYS[number], { isOpen: boolean; from: string; to: string }> = {
  mon: { isOpen: true,  from: '09:00', to: '18:00' },
  tue: { isOpen: true,  from: '09:00', to: '18:00' },
  wed: { isOpen: true,  from: '09:00', to: '18:00' },
  thu: { isOpen: true,  from: '09:00', to: '18:00' },
  fri: { isOpen: true,  from: '09:00', to: '18:00' },
  sat: { isOpen: true,  from: '10:00', to: '16:00' },
  sun: { isOpen: false, from: '10:00', to: '16:00' },
};

const EMP_TABS = ['main', 'schedule', 'services', 'translations'] as const;

const defaultForm = {
  name: '', phone: '', email: '',
  role: 'Barber' as Employee['role'],
  customRoleLabel: '',
  hourlyRate: 0, isAvailable: true,
  specialties: '', bio: '',
  serviceIds: [] as string[],
  overrides: {} as OverridesForm,
  schedule: { ...defaultSchedule },
  translations: {} as EmployeeTranslationsForm,
};


const Employees = () => {
  const { t, lang } = useLocale();
  const navigate = useNavigate();
  const currency = useShopCurrency();
  const rangesEnabled = useShopServiceRangesEnabled();
  const bookingLanguages = useShopBookingLanguages();
  const defaultBookingLanguage = useShopDefaultBookingLanguage();
  const translationLangs = bookingLanguages.filter(l => l !== defaultBookingLanguage);
  const DAYS = DAY_KEYS.map(key => ({ key, label: DAY_LABELS[lang][key] }));
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [clients,   setClients]   = useState<Client[]>([]);
  const [services,  setServices]  = useState<Service[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState<string|null>(null);
  const [activeTab, setActiveTab] = useState<'active' | 'deactivated'>('active');

  // add/edit modal
  const [isModalOpen,    setIsModalOpen]    = useState(false);
  const [editingEmployee,setEditingEmployee]= useState<Employee|null>(null);
  const [formData,       setFormData]       = useState(defaultForm);
  const [fieldErrors,    setFieldErrors]    = useState<Set<string>>(new Set());
  const [saving,         setSaving]         = useState(false);
  const [empTab, setEmpTab] = useState<typeof EMP_TABS[number]>('main');
  // Послуги, де розгорнуто поле «Свій опис» (із заданим описом — завжди).
  const [descOpen, setDescOpen] = useState<Set<string>>(new Set());
  const [trLang, setTrLang] = useState('');

  // reviews modal
  const [reviewsEmp,    setReviewsEmp]    = useState<Employee|null>(null);
  const [reviews,       setReviews]       = useState<Review[]>([]);
  const [reviewsLoading,setReviewsLoading]= useState(false);
  const [newReview,     setNewReview]     = useState({ rating: 5, text: '', clientId: '' });
  const [addingReview,  setAddingReview]  = useState(false);

  // create login modal
  const [loginEmp,    setLoginEmp]    = useState<Employee|null>(null);
  const [loginForm,   setLoginForm]   = useState({ name: '', email: '', password: '', confirmPassword: '', role: 'barber' as 'admin' | 'barber' });
  const [loginSaving, setLoginSaving] = useState(false);

  const fetchEmployees = useCallback(async () => {
    try {
      setLoading(true);
      setEmployees(await employeeApi.getAll());
    } catch { setError(t('employees.fetchError')); }
    finally { setLoading(false); }
  }, [t]);
  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);
  useEffect(() => { clientApi.getAll().then(setClients).catch(() => setClients([])); }, []);
  useEffect(() => { serviceApi.getAll().then(setServices).catch(() => setServices([])); }, []);
  // Основні послуги, під кожною — її додаткові (один раз, під першою основною).
  const orderedServices = (() => {
    const used = new Set<string>();
    const out = services.filter(s => !s.isAddon).flatMap(m => {
      const own = services.filter(a => a.isAddon && !used.has(a._id) && a.addonFor?.includes(m._id));
      own.forEach(a => used.add(a._id));
      return [m, ...own];
    });
    return out.concat(services.filter(s => s.isAddon && !used.has(s._id)));
  })();

  // ── open add/edit ──────────────────────────────────────────────────────────
  const openAdd = () => {
    setEditingEmployee(null);
    setFormData(defaultForm);
    setFieldErrors(new Set());
    setEmpTab('main'); setDescOpen(new Set());
    setIsModalOpen(true);
  };

  const openEdit = (emp: Employee) => {
    setEditingEmployee(emp);
    setFormData({
      name: emp.name, phone: emp.phone, email: emp.email,
      role: emp.role, customRoleLabel: emp.customRoleLabel || '',
      hourlyRate: emp.hourlyRate,
      isAvailable: emp.isAvailable,
      specialties: emp.specialties?.join(', ') || '',
      bio: emp.bio || '',
      serviceIds: emp.services || [],
      overrides: Object.fromEntries((emp.serviceOverrides || []).map(o => [o.service, {
        ...Object.fromEntries(OVERRIDE_FIELDS.filter(f => o[f] !== undefined && o[f] !== null).map(f => [f, String(o[f])])),
        description: o.description || '',
        descTr: { ...(o.descriptionTranslations || {}) },
        imageUrl: o.imageUrl || '',
      }])),
      schedule: emp.schedule
        ? { ...defaultSchedule, ...emp.schedule }
        : { ...defaultSchedule },
      translations: Object.fromEntries(
        Object.entries(emp.translations || {}).map(([l, v]) => [l, { bio: v.bio, specialtiesText: v.specialties.join(', '), customRoleLabel: v.customRoleLabel || '' }])
      ),
    });
    setFieldErrors(new Set());
    setEmpTab('main'); setDescOpen(new Set());
    setIsModalOpen(true);
  };

  const updateTranslation = (lang: BookingLang, field: 'bio' | 'specialtiesText' | 'customRoleLabel', value: string) => {
    setFormData(p => ({
      ...p,
      translations: {
        ...p.translations,
        [lang]: {
          bio: p.translations[lang]?.bio || '',
          specialtiesText: p.translations[lang]?.specialtiesText || '',
          customRoleLabel: p.translations[lang]?.customRoleLabel || '',
          [field]: value,
        },
      },
    }));
  };

  // ── schedule helpers ───────────────────────────────────────────────────────
  const toggleDay = (day: keyof typeof defaultSchedule) => {
    setFormData(p => ({
      ...p,
      schedule: {
        ...p.schedule,
        [day]: { ...p.schedule[day], isOpen: !p.schedule[day].isOpen },
      },
    }));
  };

  const setDayTime = (day: keyof typeof defaultSchedule, field: 'from' | 'to', value: string) => {
    setFormData(p => ({ ...p, schedule: { ...p.schedule, [day]: { ...p.schedule[day], [field]: value } } }));
  };

  // Години понеділка — на всі інші робочі дні.
  const copyMondayHours = () => {
    setFormData(p => {
      const { from, to } = p.schedule.mon;
      const schedule = { ...p.schedule };
      DAY_KEYS.forEach(k => { if (schedule[k].isOpen) schedule[k] = { ...schedule[k], from, to }; });
      return { ...p, schedule };
    });
  };

  const clearFieldError = (key: string) =>
    setFieldErrors(prev => { const n = new Set(prev); n.delete(key); return n; });


  // ── save ───────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    const missing = missingFields({ name: formData.name, email: formData.email, phone: formData.phone }, ['name', 'email', 'phone']);
    if (formData.phone.replace(/\D/g, '').length < 7) missing.add('phone');
    if (missing.size > 0) {
      setFieldErrors(missing);
      setEmpTab('main');
      return;
    }
    setSaving(true);
    try {
      const { serviceIds, translations, overrides, ...rest } = formData;
      // Лише для послуг, які майстер виконує (порожній список — усі).
      const serviceOverrides = Object.entries(overrides)
        .filter(([id]) => serviceIds.length === 0 || serviceIds.includes(id))
        .filter(([id]) => services.some(s => s._id === id))
        .map(([service, v]) => {
          const descTr = Object.fromEntries(translationLangs.map(l => [l, v.descTr?.[l]?.trim() || '']).filter(([, text]) => text));
          return { service, ...Object.fromEntries(
            OVERRIDE_FIELDS.filter(f => (rangesEnabled || !f.endsWith('Max')) && (v[f] ?? '').trim() !== '').map(f => [f, Number(v[f])])
          ),
          ...(v.description?.trim() ? { description: v.description.trim() } : {}),
          ...(Object.keys(descTr).length ? { descriptionTranslations: descTr } : {}),
          ...(v.removeImage ? { removeImage: true } : {}) };
        })
        .filter(o => Object.keys(o).length > 1);
      const payload = {
        ...rest,
        serviceOverrides,
        specialties: formData.specialties.split(',').map(s => s.trim()).filter(Boolean),
        services: serviceIds,
        translations: Object.fromEntries(
          Object.entries(translations).map(([l, v]) => [l, {
            bio: v?.bio || '',
            specialties: (v?.specialtiesText || '').split(',').map(s => s.trim()).filter(Boolean),
            customRoleLabel: v?.customRoleLabel?.trim() || '',
          }])
        ),
      };
      if (editingEmployee) {
        await employeeApi.update(editingEmployee._id, payload);
      } else {
        await employeeApi.create(payload);
      }
      setIsModalOpen(false);
      fetchEmployees();
    } catch (err) {
      if (!offerUpgrade(err)) alert(getErrorMessage(err) || t('employees.saveError'));
    } finally { setSaving(false); }
  };

  // Ліміт тарифу (Соло — 1 майстер, Студія — 5): пояснення від сервера і
  // пропозиція відкрити налаштування підписки.
  const offerUpgrade = (err: unknown) => {
    if (getErrorCode(err) !== 'PLAN_MASTER_LIMIT') return false;
    if (confirm(`${getErrorMessage(err) || ''}\n\n${t('billing.limitGoToBilling')}`)) navigate('/settings?tab=billing');
    return true;
  };

  const handleDeactivate = async (id: string) => {
    if (!confirm(t('employees.deactivateConfirm'))) return;
    try {
      const updated = await employeeApi.deactivate(id);
      setEmployees(p => p.map(e => e._id === id ? updated : e));
    } catch (err) { alert(getErrorMessage(err) || t('employees.deactivateError')); }
  };

  const handleReactivate = async (id: string) => {
    try {
      const updated = await employeeApi.reactivate(id);
      setEmployees(p => p.map(e => e._id === id ? updated : e));
    } catch (err) {
      if (!offerUpgrade(err)) alert(getErrorMessage(err) || t('employees.reactivateError'));
    }
  };

  // ── create / manage login ───────────────────────────────────────────────────
  const isManageMode = !!loginEmp?.userId;

  const openLogin = (emp: Employee) => {
    setLoginEmp(emp);
    setLoginForm({
      name: emp.name,
      email: emp.email,
      password: '',
      confirmPassword: '',
      role: emp.role === 'Manager' ? 'admin' : 'barber',
    });
  };

  const submitLogin = async () => {
    if (!loginEmp) return;

    if (isManageMode) {
      if (loginForm.password) {
        const pwError = getPasswordError(loginForm.password);
        if (pwError === 'tooShort') { alert(t('employees.passwordTooShort')); return; }
        if (pwError === 'tooWeak') { alert(t('employees.passwordTooWeak')); return; }
        if (loginForm.password !== loginForm.confirmPassword) { alert(t('employees.passwordMismatch')); return; }
      }
      setLoginSaving(true);
      try {
        await authApi.updateStaffLogin(loginEmp._id, {
          role: loginForm.role,
          password: loginForm.password || undefined,
        });
        setLoginEmp(null);
      } catch (err) {
        alert(getErrorMessage(err) || t('employees.updateLoginError'));
      } finally { setLoginSaving(false); }
      return;
    }

    if (!loginForm.email || !loginForm.password) { alert(t('employees.fillRequired')); return; }
    const pwError = getPasswordError(loginForm.password);
    if (pwError === 'tooShort') { alert(t('employees.passwordTooShort')); return; }
    if (pwError === 'tooWeak') { alert(t('employees.passwordTooWeak')); return; }
    if (loginForm.password !== loginForm.confirmPassword) { alert(t('employees.passwordMismatch')); return; }
    setLoginSaving(true);
    try {
      const { user } = await authApi.createStaffLogin({
        name: loginForm.name,
        email: loginForm.email,
        password: loginForm.password,
        role: loginForm.role,
        employeeId: loginEmp._id,
      });
      // Токен у відповіді належить щойно створеному співробітнику, а не
      // поточному адміну — свідомо не чіпаємо localStorage/AuthContext тут.
      setEmployees(prev => prev.map(e => e._id === loginEmp._id ? { ...e, userId: user.id } : e));
      setLoginEmp(null);
    } catch (err) {
      alert(getErrorMessage(err) || t('employees.createLoginError'));
    } finally { setLoginSaving(false); }
  };

  // ── reviews ────────────────────────────────────────────────────────────────
  const openReviews = async (emp: Employee) => {
    setReviewsEmp(emp);
    setReviewsLoading(true);
    try {
      setReviews(await reviewApi.getByEmployee(emp._id));
    } catch { setReviews([]); }
    finally { setReviewsLoading(false); }
  };

  const submitReview = async () => {
    if (!reviewsEmp) return;
    if (!newReview.clientId) {
      alert(t('employees.chooseClientForReview'));
      return;
    }
    setAddingReview(true);
    try {
      await reviewApi.create({
        employee: reviewsEmp._id,
        client: newReview.clientId,
        rating: newReview.rating,
        text: newReview.text,
      });
      setNewReview({ rating: 5, text: '', clientId: '' });
      openReviews(reviewsEmp);
      fetchEmployees();
    } catch (err) {
      alert(getErrorMessage(err) || t('appointments.genericError'));
    } finally { setAddingReview(false); }
  };

  // ── render ─────────────────────────────────────────────────────────────────
  const visibleEmployees = employees.filter(e =>
    activeTab === 'active' ? e.isActive !== false : e.isActive === false
  );

  // Порядок майстрів (календар, сторінка онлайн-запису): міняємо сусідів
  // місцями й одразу зберігаємо весь порядок активних.
  const moveEmployee = async (id: string, dir: -1 | 1) => {
    const active = employees.filter(e => e.isActive !== false);
    const i = active.findIndex(e => e._id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= active.length) return;
    const next = [...active];
    [next[i], next[j]] = [next[j], next[i]];
    setEmployees([...next, ...employees.filter(e => e.isActive === false)]);
    try {
      await employeeApi.reorder(next.map(e => e._id));
    } catch (err) {
      alert(getErrorMessage(err) || t('appointments.genericError'));
      fetchEmployees();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center gap-2">
        <h1 className="text-xl sm:text-2xl font-extrabold text-ink tracking-tight flex items-center min-w-0">
          <User size={24} className="mr-2 text-brand flex-shrink-0"/> <span className="truncate">{t('employees.title')}</span>
        </h1>
        <div className="flex items-center gap-2 flex-shrink-0">
          <button onClick={openAdd} className="btn btn-primary">
            <Plus size={18}/> <span className="hidden sm:inline">{t('employees.addNew')}</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-canvas-soft p-1 rounded-sm w-fit">
        {([['active', t('employees.tabActive')], ['deactivated', t('employees.tabDeactivated')]] as const).map(([tab, label]) => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-xs text-sm font-medium transition-all
              ${activeTab === tab ? 'bg-surface text-brand-dark shadow-sm' : 'text-ink-secondary hover:text-ink'}`}>
            {label}
          </button>
        ))}
      </div>

      {loading ? <div className="text-center py-8 text-ink-muted">{t('common.loading')}</div>
      : error   ? <div className="text-center py-8 text-red-500">{error}</div>
      : visibleEmployees.length === 0 ? <div className="text-center py-8 text-ink-muted">{t('employees.notFound')}</div>
      : (
        <>
        {activeTab === 'active' && visibleEmployees.length > 1 && (
          <p className="text-sm text-ink-muted -mt-2">{t('employees.orderHint')}</p>
        )}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleEmployees.map((emp, idx) => (
            <div key={emp._id} className={`ds-card overflow-hidden flex flex-col ${emp.isActive === false ? 'opacity-70' : ''}`}>

              {/* Header */}
              <div className="p-5 flex items-start gap-4">
                <img src={`https://ui-avatars.com/api/?name=${encodeURIComponent(emp.name)}&background=random&size=128`}
                  alt={emp.name} className="h-14 w-14 rounded-full flex-shrink-0 ring-1 ring-line"/>
                <div className="flex-1 min-w-0">
                  <Link to={`/employees/${emp._id}`} className="text-base font-semibold text-ink truncate hover:text-brand block">
                    {emp.name}
                  </Link>
                  <p className="text-sm text-brand">{emp.customRoleLabel?.trim() || t(`roles.${emp.role}`)}</p>
                  <p className="text-xs text-ink-muted truncate">{emp.email}</p>
                  {(emp.rating || 0) > 0 ? (
                    <button onClick={() => openReviews(emp)}
                      className="flex items-center gap-1 mt-1 hover:opacity-80">
                      <Stars rating={emp.rating || 0}/>
                      <span className="text-xs text-ink-muted">
                        {(emp.rating || 0).toFixed(1)} ({emp.reviewCount || 0})
                      </span>
                    </button>
                  ) : (
                    <button onClick={() => openReviews(emp)}
                      className="text-xs text-ink-muted mt-1 hover:text-brand">
                      {t('employees.noReviews')}
                    </button>
                  )}
                </div>
                {activeTab === 'active' && visibleEmployees.length > 1 && (
                  <div className="flex flex-col -mr-2 -mt-1 flex-shrink-0">
                    <button type="button" onClick={() => moveEmployee(emp._id, -1)} disabled={idx === 0}
                      aria-label={t('employees.moveUp')} title={t('employees.moveUp')}
                      className="p-1.5 rounded-xs text-ink-muted hover:text-brand hover:bg-canvas-soft disabled:opacity-25 disabled:pointer-events-none">
                      <ChevronUp size={18}/>
                    </button>
                    <button type="button" onClick={() => moveEmployee(emp._id, 1)} disabled={idx === visibleEmployees.length - 1}
                      aria-label={t('employees.moveDown')} title={t('employees.moveDown')}
                      className="p-1.5 rounded-xs text-ink-muted hover:text-brand hover:bg-canvas-soft disabled:opacity-25 disabled:pointer-events-none">
                      <ChevronDown size={18}/>
                    </button>
                  </div>
                )}
              </div>

              {/* Bio */}
              {emp.bio && (
                <div className="px-5 pb-2">
                  <p className="text-xs text-ink-muted italic">{emp.bio}</p>
                </div>
              )}

              {/* Specialties */}
              {(emp.specialties?.length || 0) > 0 && (
                <div className="px-5 pb-3 flex flex-wrap gap-1">
                  {emp.specialties.map((s, i) => (
                    <span key={i} className="badge badge-neutral">
                      <Scissors size={10}/>{s}
                    </span>
                  ))}
                </div>
              )}

              {/* Призначені послуги */}
              {(emp.services?.length || 0) > 0 && (
                <div className="px-5 pb-3 flex flex-wrap gap-1">
                  {emp.services!.slice(0, 3).map(id => {
                    const svc = services.find(s => s._id === id);
                    const own = emp.serviceOverrides?.some(o => o.service === id);
                    return svc ? (
                      <span key={id} className="badge badge-neutral inline-flex items-center gap-1" title={own ? t('employees.ownPriceTitle') : undefined}>
                        {svc.name}{own && <span className="w-1.5 h-1.5 rounded-full bg-brand" />}
                      </span>
                    ) : null;
                  })}
                  {emp.services!.length > 3 && (
                    <span className="badge badge-neutral">+{emp.services!.length - 3}</span>
                  )}
                </div>
              )}

              {/* Schedule */}
              <div className="px-5 pb-4">
                <div className="grid grid-cols-7 gap-0.5 text-center">
                  {DAYS.map(({ key, label }) => {
                    const daySchedule = emp.schedule?.[key as keyof typeof emp.schedule];
                    const isOff = !daySchedule || !daySchedule.isOpen;
                    return (
                      <div key={key}>
                        <p className="text-xs font-medium text-ink-muted">{label}</p>
                        <div className={`mt-0.5 py-0.5 rounded-xs text-xs ${isOff ? 'bg-red-50 text-red-500' : 'bg-brand-soft text-brand-dark'}`}>
                          {isOff ? '×' : '✓'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Footer */}
              <div className="px-5 py-3 border-t border-line flex justify-between items-center mt-auto">
                <div className="flex gap-1.5 flex-wrap">
                  <span className={`badge ${emp.isAvailable ? 'badge-success' : 'badge-muted'}`}>
                    {emp.isAvailable ? t('employees.available') : t('employees.unavailable')}
                  </span>
                  {emp.isActive === false && (
                    <span className="badge badge-danger">{t('employees.deactivated')}</span>
                  )}
                </div>
                <div className="flex gap-3 items-center">
                  {emp.isActive !== false && (
                    <button onClick={() => openLogin(emp)} className="text-xs text-brand hover:text-brand-dark font-medium">
                      {emp.userId ? t('employees.manageLogin') : t('employees.createLogin')}
                    </button>
                  )}
                  <button onClick={() => openEdit(emp)} className="text-ink-secondary hover:text-ink">
                    <Pencil size={15}/>
                  </button>
                  {emp.isActive === false ? (
                    <button onClick={() => handleReactivate(emp._id)} className="text-emerald-500 hover:text-emerald-700" title={t('employees.reactivate')}>
                      <UserCheck size={15}/>
                    </button>
                  ) : (
                    <button onClick={() => handleDeactivate(emp._id)} className="text-red-400 hover:text-red-600" title={t('employees.deactivate')}>
                      <UserX size={15}/>
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
        </>
      )}

      {/* ── ADD/EDIT MODAL ── */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)}
        title={editingEmployee ? t('employees.editModalTitle') : t('employees.addModalTitle')} size="xl"
        subtitle={<>{t('common.requiredHintPre')} <span className="text-red-500">*</span> {t('common.requiredHintPost')}</>}
        headerExtra={
          <div role="tablist" className="flex gap-1 -mb-px overflow-x-auto">
            {EMP_TABS.map(tab => {
              const on = empTab === tab;
              const hasError = tab === 'main' && ['name', 'phone', 'email'].some(k => fieldErrors.has(k));
              return (
                <button key={tab} type="button" role="tab" aria-selected={on} onClick={() => setEmpTab(tab)}
                  className={`h-11 px-3.5 text-sm whitespace-nowrap inline-flex items-center gap-1.5 border-b-2 transition-colors
                    ${on ? 'font-bold text-brand-dark border-brand' : 'font-semibold text-ink-secondary border-transparent hover:text-ink'}`}>
                  {t(`employees.tab_${tab}`)}
                  {hasError && <span className="w-1.5 h-1.5 rounded-full bg-red-500" aria-label={t('common.fieldRequired')} />}
                </button>
              );
            })}
          </div>
        }
        footer={<>
          <span className="flex-1 min-w-0 text-sm text-ink-secondary truncate">
            {['name', 'phone', 'email'].some(k => fieldErrors.has(k))
              ? <span className="font-semibold text-red-600">{t('employees.fixMainTab')}</span>
              : t('employees.footerSummary', {
                  services: formData.serviceIds.length || services.length,
                  days: DAY_KEYS.filter(k => formData.schedule[k].isOpen).length,
                })}
          </span>
          <button onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
            {t('common.cancel')}
          </button>
          <button onClick={handleSave} disabled={saving} className="btn btn-primary">
            {saving ? t('common.saving') : editingEmployee ? t('common.save') : t('employees.addNew')}
          </button>
        </>}>
        {empTab === 'main' && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="min-w-0">
                <label htmlFor="emp-name" className="field-label">{t('employees.fieldName')} <span className="text-red-500">*</span></label>
                <input id="emp-name" type="text" autoFocus
                  className={`field-input ${errorFieldClass(fieldErrors.has('name'))}`}
                  value={formData.name} placeholder={t('employees.fieldNamePlaceholder')}
                  onChange={e => { setFormData({ ...formData, name: e.target.value }); clearFieldError('name'); }}/>
                {fieldErrors.has('name') && <p className="text-xs font-medium text-red-500 mt-1">{t('common.fieldRequired')}</p>}
              </div>
              <div className="min-w-0">
                <label htmlFor="emp-role" className="field-label">{t('employees.fieldCustomRole')}</label>
                <input id="emp-role" type="text" className="field-input"
                  value={formData.customRoleLabel}
                  onChange={e => setFormData({ ...formData, customRoleLabel: e.target.value })}
                  placeholder={t('employees.fieldCustomRolePlaceholder')} />
              </div>
              <div className="min-w-0">
                <label htmlFor="emp-phone" className="field-label">{t('employees.fieldPhone')} <span className="text-red-500">*</span></label>
                <PhoneInput id="emp-phone" value={formData.phone} invalid={fieldErrors.has('phone')}
                  onChange={v => { setFormData(f => ({ ...f, phone: v })); clearFieldError('phone'); }}/>
                {fieldErrors.has('phone') && <p className="text-xs font-medium text-red-500 mt-1">{t('common.fieldRequired')}</p>}
              </div>
              <div className="min-w-0">
                <label htmlFor="emp-email" className="field-label">{t('employees.fieldEmail')} <span className="text-red-500">*</span></label>
                <input id="emp-email" type="email"
                  className={`field-input ${errorFieldClass(fieldErrors.has('email'))}`}
                  value={formData.email} placeholder="email@example.com"
                  onChange={e => { setFormData({ ...formData, email: e.target.value }); clearFieldError('email'); }}/>
                {fieldErrors.has('email') && <p className="text-xs font-medium text-red-500 mt-1">{t('common.fieldRequired')}</p>}
              </div>
            </div>
            <div>
              <label htmlFor="emp-bio" className="field-label">{t('employees.fieldBio')}</label>
              <textarea id="emp-bio" rows={3} className="field-input"
                value={formData.bio} placeholder={t('employees.fieldBioPlaceholder')}
                onChange={e => setFormData({ ...formData, bio: e.target.value })}/>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="min-w-0">
                <label htmlFor="emp-spec" className="field-label">{t('employees.fieldSpecialties')}</label>
                <input id="emp-spec" type="text" className="field-input"
                  value={formData.specialties} placeholder={t('employees.fieldSpecialtiesPlaceholder')}
                  onChange={e => setFormData({ ...formData, specialties: e.target.value })}/>
              </div>
              <div className="min-w-0">
                <label htmlFor="emp-rate" className="field-label">{t('employees.fieldHourlyRate')}</label>
                <div className="field-input flex items-center gap-2 focus-within:border-brand">
                  <input id="emp-rate" type="number" min={0} className="flex-1 min-w-0 bg-transparent outline-none"
                    value={formData.hourlyRate} placeholder="0"
                    onChange={e => setFormData({ ...formData, hourlyRate: Number(e.target.value) })}/>
                  <span className="text-sm font-semibold text-ink-secondary">{getCurrencySymbol(currency)}</span>
                </div>
              </div>
              <div className="min-w-0">
                <label htmlFor="emp-sysrole" className="field-label">{t('employees.fieldRole')}</label>
                <select id="emp-sysrole" className="field-input"
                  value={formData.role}
                  onChange={e => setFormData({ ...formData, role: e.target.value as Employee['role'] })}>
                  <option value="Barber">{t('roles.Barber')}</option>
                  <option value="Manager">{t('roles.Manager')}</option>
                </select>
              </div>
              <label className="flex items-center gap-2.5 min-h-[44px] sm:mt-6 cursor-pointer">
                <input type="checkbox" checked={formData.isAvailable}
                  onChange={e => setFormData({ ...formData, isAvailable: e.target.checked })}
                  className="w-[18px] h-[18px] rounded border-line text-brand focus:ring-brand"/>
                <span className="text-sm font-medium text-ink">{t('employees.availableForAppointments')}</span>
              </label>
            </div>
            <p className="text-xs text-ink-secondary">{t('employees.fieldCustomRoleHint')}</p>
          </div>
        )}

        {empTab === 'schedule' && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
              <p className="text-sm text-ink-secondary">{t('employees.scheduleHint')}</p>
              <button type="button" onClick={copyMondayHours} className="btn btn-secondary !h-9 !px-3.5 text-sm">
                {t('employees.copyMonday')}
              </button>
            </div>
            {DAYS.map(({ key, label }) => {
              const day = formData.schedule[key];
              return (
                <div key={key} className="flex flex-wrap items-center gap-3 min-h-[52px] py-1.5 border-t border-line">
                  <span className="w-10 text-sm font-semibold text-ink">{label}</span>
                  <button type="button" role="switch" aria-checked={day.isOpen} aria-label={label}
                    onClick={() => toggleDay(key)}
                    className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors
                      ${day.isOpen ? 'bg-brand' : 'bg-line-medium'}`}>
                    <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform
                      ${day.isOpen ? 'translate-x-5' : 'translate-x-0'}`}/>
                  </button>
                  {day.isOpen ? (
                    <div className="flex items-center gap-2">
                      <input type="time" step={300} className="field-input !w-auto" aria-label={`${label} ${t('appointments.breakFrom')}`}
                        value={day.from} onChange={e => setDayTime(key, 'from', e.target.value)}/>
                      <span className="text-ink-secondary">–</span>
                      <input type="time" step={300} className="field-input !w-auto" aria-label={`${label} ${t('appointments.breakTo')}`}
                        value={day.to} onChange={e => setDayTime(key, 'to', e.target.value)}/>
                    </div>
                  ) : (
                    <span className="text-sm font-semibold text-ink-secondary">{t('appointments.dayOff')}</span>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {empTab === 'services' && (
          <div>
            <label className="field-label">{t('employees.fieldServices')}</label>
            <p className="text-xs text-ink-muted mb-1">{t('employees.fieldServicesHint')}</p>
            <p className="text-xs text-ink-muted mb-1">{t('employees.ownPriceHint')}</p>
            <div className="border border-line rounded-md divide-y divide-line">
              {orderedServices.map(s => {
                const active = formData.serviceIds.length === 0 || formData.serviceIds.includes(s._id);
                const ov = formData.overrides[s._id] || {};
                const changed = OVERRIDE_FIELDS.some(f => (ov[f] ?? '').trim() !== '') || hasOwnDescription(ov);
                const descShown = descOpen.has(s._id) || hasOwnDescription(ov);
                const setDesc = (lang: string | null, v: string) => setFormData(p => {
                  const cur = p.overrides[s._id] || {};
                  const next = lang === null ? { ...cur, description: v } : { ...cur, descTr: { ...(cur.descTr || {}), [lang]: v } };
                  return { ...p, overrides: { ...p.overrides, [s._id]: next } };
                });
                const setOv = (f: OverrideField, v: string) => setFormData(p => ({
                  ...p, overrides: { ...p.overrides, [s._id]: { ...p.overrides[s._id], [f]: v } },
                }));
                const base: Record<OverrideField, number | undefined> = { price: s.price, priceMax: s.priceMax, duration: s.duration, durationMax: s.durationMax };
                const input = (f: OverrideField, label: string) => (
                  <label className="flex flex-col gap-0.5 min-w-0">
                    <span className="text-[11px] text-ink-muted">{label}</span>
                    <input type="number" min={f.startsWith('price') ? 0 : 1} step={f.startsWith('price') ? 'any' : 5}
                      className={`field-input !py-1.5 !text-sm ${(ov[f] ?? '').trim() !== '' ? 'border-brand bg-brand-extra-soft' : ''}`}
                      placeholder={base[f] !== undefined ? String(base[f]) : '—'}
                      value={ov[f] ?? ''} onChange={e => setOv(f, e.target.value)} />
                  </label>
                );
                return (
                  <div key={s._id} className={`p-2 ${s.isAddon ? 'pl-8' : ''}`}>
                    <div className="flex items-center gap-2 text-sm">
                      <input type="checkbox" className="rounded border-line text-brand focus:ring-brand cursor-pointer"
                        id={`svc-${s._id}`}
                        checked={formData.serviceIds.includes(s._id)}
                        onChange={e => setFormData(p => ({
                          ...p,
                          serviceIds: e.target.checked ? [...p.serviceIds, s._id] : p.serviceIds.filter(id => id !== s._id),
                        }))}/>
                      <label htmlFor={`svc-${s._id}`} className="flex-1 min-w-0 truncate cursor-pointer">
                        {s.isAddon && <span className="text-ink-muted">+ </span>}{s.name}
                        {s.isAddon && <span className="ml-1.5 badge bg-brand-extra-soft text-brand-dark !text-[10px]">{t('services.addonBadge')}</span>}
                      </label>
                      <span className="text-xs text-ink-muted whitespace-nowrap">
                        {t('employees.basePrice', { price: formatPrice(s.price, currency), duration: s.duration })}
                      </span>
                      {changed && (
                        <button type="button" className="text-xs text-brand hover:text-brand-dark whitespace-nowrap"
                          onClick={() => setFormData(p => { const next = { ...p.overrides }; delete next[s._id]; return { ...p, overrides: next }; })}>
                          {t('employees.resetPrice')}
                        </button>
                      )}
                    </div>
                    {active && (
                      <div className={`grid gap-2 mt-1.5 pl-6 ${rangesEnabled ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2'}`}>
                        {input('price', `${t('employees.ownPrice')} (${getCurrencySymbol(currency)})`)}
                        {rangesEnabled && input('priceMax', t('employees.ownPriceMax'))}
                        {input('duration', t('employees.ownDuration'))}
                        {rangesEnabled && input('durationMax', t('employees.ownDurationMax'))}
                      </div>
                    )}
                    {active && ov.imageUrl && (
                      <div className="mt-2 pl-6 flex items-center gap-3">
                        <img src={ov.imageUrl} alt="" className={`w-12 h-12 rounded-sm object-cover ${ov.removeImage ? 'opacity-30' : ''}`} />
                        <span className="text-xs text-ink-muted flex-1">{ov.removeImage ? t('employees.ownPhotoRemoved') : t('employees.ownPhoto')}</span>
                        <button type="button" className="text-xs text-brand hover:text-brand-dark whitespace-nowrap"
                          onClick={() => setFormData(p => ({ ...p, overrides: { ...p.overrides, [s._id]: { ...p.overrides[s._id], removeImage: !ov.removeImage } } }))}>
                          {ov.removeImage ? t('common.cancel') : t('employees.ownPhotoRemove')}
                        </button>
                      </div>
                    )}
                    {active && !descShown && (
                      <button type="button" className="mt-1.5 ml-6 text-xs text-brand hover:text-brand-dark"
                        onClick={() => setDescOpen(prev => new Set(prev).add(s._id))}>
                        + {t('employees.ownDescription')}
                      </button>
                    )}
                    {active && descShown && (
                      <div className="mt-2 pl-6 space-y-1.5">
                        <span className="text-[11px] text-ink-muted">{t('employees.ownDescription')}</span>
                        <textarea rows={2} className={`field-input !py-1.5 !text-sm ${ov.description?.trim() ? 'border-brand bg-brand-extra-soft' : ''}`}
                          placeholder={s.description || t('employees.ownDescriptionPlaceholder')}
                          value={ov.description ?? ''} onChange={e => setDesc(null, e.target.value)} />
                        {translationLangs.map(l => (
                          <textarea key={l} rows={2} className={`field-input !py-1.5 !text-sm ${ov.descTr?.[l]?.trim() ? 'border-brand bg-brand-extra-soft' : ''}`}
                            placeholder={`${BOOKING_LANG_LABELS[l]} — ${s.translations?.[l]?.description || t('employees.ownDescriptionPlaceholder')}`}
                            value={ov.descTr?.[l] ?? ''} onChange={e => setDesc(l, e.target.value)} />
                        ))}
                        <p className="text-[11px] text-ink-muted">{t('employees.ownDescriptionHint')}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

        )}

        {empTab === 'translations' && (
          translationLangs.length === 0 ? (
            <p className="text-sm text-ink-secondary">{t('employees.noTranslationLangs')}</p>
          ) : (() => {
            const lng = translationLangs.includes(trLang as BookingLang) ? trLang as BookingLang : translationLangs[0];
            return (
              <div className="space-y-3">
                <p className="text-sm text-ink-secondary">{t('employees.translationsHint')}</p>
                <div role="tablist" className="inline-flex gap-1 bg-canvas-soft p-1 rounded-sm">
                  {translationLangs.map(l => (
                    <button key={l} type="button" role="tab" aria-selected={l === lng} onClick={() => setTrLang(l)}
                      className={`px-3 py-1.5 rounded-xs text-xs font-bold ${l === lng ? 'bg-surface text-brand-dark shadow-sm' : 'text-ink-secondary hover:text-ink'}`}>
                      {BOOKING_LANG_LABELS[l]}
                    </button>
                  ))}
                </div>
                <div>
                  <label className="field-label">{t('employees.fieldCustomRole')}</label>
                  <input type="text" className="field-input"
                    value={formData.translations[lng]?.customRoleLabel || ''}
                    onChange={e => updateTranslation(lng, 'customRoleLabel', e.target.value)}
                    placeholder={t('employees.fieldCustomRole')} />
                </div>
                <div>
                  <label className="field-label">{t('employees.fieldSpecialties')}</label>
                  <input type="text" className="field-input"
                    value={formData.translations[lng]?.specialtiesText || ''}
                    onChange={e => updateTranslation(lng, 'specialtiesText', e.target.value)}
                    placeholder={t('employees.fieldSpecialtiesPlaceholder')} />
                </div>
                <div>
                  <label className="field-label">{t('employees.fieldBio')}</label>
                  <textarea rows={3} className="field-input"
                    value={formData.translations[lng]?.bio || ''}
                    onChange={e => updateTranslation(lng, 'bio', e.target.value)}
                    placeholder={t('employees.fieldBioPlaceholder')} />
                </div>
              </div>
            );
          })()
        )}
      </Modal>

      {/* ── REVIEWS MODAL ── */}
      <Modal isOpen={!!reviewsEmp} onClose={() => setReviewsEmp(null)}
        title={t('employees.reviewsTitle', { name: reviewsEmp?.name || '' })} size="lg">
        <div className="space-y-4 max-h-[65vh] overflow-y-auto pr-1">

          {/* Rating summary — зі свіжого списку майстрів (рейтинг змінюється
              після приховування/видалення відгуку) */}
          {reviewsEmp && (() => {
            const cur = employees.find(e => e._id === reviewsEmp._id) || reviewsEmp;
            return (
              <div className="flex items-center gap-3 pb-3 border-b border-line">
                <span className="text-3xl font-bold text-ink tracking-tight">
                  {(cur.rating || 0).toFixed(1)}
                </span>
                <div>
                  <Stars rating={cur.rating || 0} size={16}/>
                  <p className="text-xs text-ink-muted mt-0.5">{t('employees.reviewsCount', { count: cur.reviewCount || 0 })}</p>
                </div>
              </div>
            );
          })()}

          {/* Reviews list */}
          {reviewsLoading ? (
            <p className="text-sm text-center text-ink-muted py-4">{t('common.loading')}</p>
          ) : (
            <ReviewsList reviews={reviews} onChanged={() => { if (reviewsEmp) openReviews(reviewsEmp); fetchEmployees(); }}/>
          )}

          {/* Add review */}
          <div className="border-t border-line pt-3 space-y-2">
            <p className="text-sm font-semibold text-ink">{t('employees.addReview')}</p>
            <div>
              <label className="text-xs text-ink-muted mb-1 block">{t('employees.reviewClientLabel')}</label>
              <select className="field-input"
                value={newReview.clientId}
                onChange={e => setNewReview(p => ({ ...p, clientId: e.target.value }))}>
                <option value="">{t('appointments.choosePlaceholder')}</option>
                {clients.map(c => <option key={c._id} value={c._id}>{c.name} · {c.phone}</option>)}
              </select>
            </div>
            <div className="flex gap-1">
              {[1,2,3,4,5].map(i => (
                <button key={i} onClick={() => setNewReview(p => ({ ...p, rating: i }))}>
                  <Star size={20}
                    className={i <= newReview.rating ? 'text-amber-400 fill-amber-400' : 'text-line-medium'}/>
                </button>
              ))}
            </div>
            <textarea
              className="field-input"
              rows={2} placeholder={t('employees.reviewPlaceholder')}
              value={newReview.text}
              onChange={e => setNewReview(p => ({ ...p, text: e.target.value }))}/>
            <button onClick={submitReview} disabled={addingReview} className="btn btn-primary w-full">
              {addingReview ? t('common.saving') : t('employees.leaveReview')}
            </button>
          </div>
        </div>
      </Modal>

      {/* ── CREATE / MANAGE LOGIN MODAL ── */}
      <Modal isOpen={!!loginEmp} onClose={() => setLoginEmp(null)}
        title={isManageMode
          ? t('employees.manageLoginModalTitle', { name: loginEmp?.name || '' })
          : t('employees.createLoginModalTitle', { name: loginEmp?.name || '' })} size="lg">
        <div className="space-y-3">
          {!isManageMode && (
            <>
              <div>
                <label className="field-label">{t('employees.fieldName')} <span className="text-red-500">*</span></label>
                <input className="field-input" value={loginForm.name}
                  onChange={e => setLoginForm(p => ({ ...p, name: e.target.value }))}/>
              </div>
              <div>
                <label className="field-label">{t('employees.fieldEmail')} <span className="text-red-500">*</span></label>
                <input type="email" className="field-input" value={loginForm.email}
                  onChange={e => setLoginForm(p => ({ ...p, email: e.target.value }))}/>
              </div>
            </>
          )}
          <div>
            <label className="field-label">{t('employees.fieldLoginRole')}</label>
            <select className="field-input" value={loginForm.role}
              onChange={e => setLoginForm(p => ({ ...p, role: e.target.value as 'admin' | 'barber' }))}>
              <option value="barber">{t('employees.loginRoleBarber')}</option>
              <option value="admin">{t('employees.loginRoleAdmin')}</option>
            </select>
          </div>
          <div>
            <label className="field-label">
              {isManageMode ? t('employees.fieldNewPassword') : t('employees.fieldPassword')} {!isManageMode && <span className="text-red-500">*</span>}
            </label>
            <input type="password" className="field-input" value={loginForm.password}
              placeholder={isManageMode ? t('employees.leavePasswordBlank') : ''}
              onChange={e => setLoginForm(p => ({ ...p, password: e.target.value }))}/>
          </div>
          {(!isManageMode || loginForm.password) && (
            <div>
              <label className="field-label">{t('employees.fieldConfirmPassword')}</label>
              <input type="password" className="field-input" value={loginForm.confirmPassword}
                onChange={e => setLoginForm(p => ({ ...p, confirmPassword: e.target.value }))}/>
            </div>
          )}
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setLoginEmp(null)} className="btn btn-secondary">
              {t('common.cancel')}
            </button>
            <button onClick={submitLogin} disabled={loginSaving} className="btn btn-primary">
              {loginSaving ? t('common.saving') : isManageMode ? t('common.save') : t('employees.createLogin')}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default Employees;