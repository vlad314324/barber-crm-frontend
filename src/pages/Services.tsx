import { useState, useEffect, useCallback } from 'react';
import {
  Scissors, ScissorsLineDashed, Droplet, ShowerHead, Wind, Sparkles,
  Heart, Flower2, Palette, Waves, Sun, Gem, Brush, Hand, Zap, SprayCan,
  Syringe, Sparkle, Vibrate, Stethoscope,
  Plus, Search, Pencil, Trash2, Clock, Banknote, Tags, X, Check, Globe, SlidersHorizontal, ChevronDown, ChevronUp, Inbox, MessageSquarePlus,
} from 'lucide-react';
import { useSearchParams } from 'react-router';
import { serviceApi, categoryApi } from '../api';
import { Service, Category } from '../api/types';
import Modal from '../components/Modal';
import { useLocale } from '../i18n/LocaleContext';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/errors';
import { errorFieldClass } from '../utils/formValidation';
import { useShopCurrency, useShopServiceRangesEnabled, useShopDurationUnit, useShopBookingLanguages, useShopDefaultBookingLanguage } from '../context/SettingsContext';
import { formatPrice, formatPriceRange } from '../utils/money';
import { formatDurationRangeForUnit, formatDurationForUnit } from '../utils/duration';
import DurationInput from '../components/DurationInput';
import ImageCropField, { ImageChange } from '../components/ImageCropField';
import { getCurrencySymbol } from '../constants/currencies';
import { MasterService, ServiceChangeRequest, serviceRequestApi, serviceRequestId } from '../api/serviceRequests';
import { ProposeChangesModal, ReviewRequestsModal } from '../components/services/ServiceRequestModals';
import { BookingLang, BOOKING_LANG_LABELS } from '../i18n/bookingTranslations';

type ServiceTranslations = Partial<Record<BookingLang, { name: string; description: string }>>;

const defaultForm = {
  name: '', description: '', price: 0, priceMax: undefined as number | undefined,
  duration: 30, durationMax: undefined as number | undefined,
  category: '',
  isAvailable: true,
  translations: {} as ServiceTranslations,
  cost: 0,
  prepTime: 0,
  isAddon: false,
  addonFor: [] as string[],
};

const MAX_PREP = 240;

// Прибуток і маржа послуги від базової ціни.
const marginOf = (price: number, cost: number) => ({
  profit: price - cost,
  percent: price > 0 ? Math.round(((price - cost) / price) * 100) : 0,
});

const DEFAULT_ICON = 'Sparkles';

// Набір іконок, з яких адміністратор обирає для власної категорії — той
// самий список, що бекенд валідує у `routes/categoryRoutes.js` (VALID_ICONS).
const ICON_OPTIONS: Record<string, typeof Scissors> = {
  Scissors, ScissorsLineDashed, Droplet, ShowerHead, Wind, Sparkles,
  Heart, Flower2, Palette, Waves, Sun, Gem, Brush, Hand, Zap, SprayCan,
  Syringe, Sparkle, Vibrate, Stethoscope,
};

const IconPicker = ({ value, onChange }: { value: string; onChange: (icon: string) => void }) => (
  <div className="flex flex-wrap gap-1.5">
    {Object.entries(ICON_OPTIONS).map(([key, Icon]) => (
      <button
        key={key}
        type="button"
        onClick={() => onChange(key)}
        className={`p-2 rounded-sm border transition-colors ${
          value === key ? 'border-brand bg-brand-extra-soft text-brand' : 'border-line text-ink-secondary hover:border-line-medium'
        }`}
      >
        <Icon size={16} />
      </button>
    ))}
  </div>
);

// Згорнуті секції категорій на сторінці «Послуги» (лише зручність у браузері).
const COLLAPSED_KEY = 'services.collapsed';

const Services = () => {
  const { t } = useLocale();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const currency = useShopCurrency();
  const rangesEnabled = useShopServiceRangesEnabled();
  const bookingLanguages = useShopBookingLanguages();
  const defaultBookingLanguage = useShopDefaultBookingLanguage();
  const translationLangs = bookingLanguages.filter(l => l !== defaultBookingLanguage);
  const [searchTerm, setSearchTerm] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const [services, setServices] = useState<Service[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingService, setEditingService] = useState<Service | null>(null);
  const [formData, setFormData] = useState(defaultForm);
  const [fieldErrors, setFieldErrors] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [imageChange, setImageChange] = useState<ImageChange>(null);
  // Згорнуті розділи форми: переклади й додаткові налаштування.
  const [trOpen, setTrOpen] = useState(false);
  const [trLang, setTrLang] = useState('');
  const [advOpen, setAdvOpen] = useState(false);
  // Одиниця відображення/вводу тривалості — керується глобальним
  // налаштуванням закладу (Settings > Загальні), а не локальним перемикачем.
  const durationUnit = useShopDurationUnit();
  const durationLabels = { hour: t('services.hours'), minute: t('services.minutes') };

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryIcon, setNewCategoryIcon] = useState(DEFAULT_ICON);
  const [savingCategory, setSavingCategory] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editCategoryName, setEditCategoryName] = useState('');
  const [editCategoryIcon, setEditCategoryIcon] = useState(DEFAULT_ICON);
  const [newCategoryTranslations, setNewCategoryTranslations] = useState<NonNullable<Category['translations']>>({});
  const [editCategoryTranslations, setEditCategoryTranslations] = useState<NonNullable<Category['translations']>>({});

  const categoryLabel = (name: string) => {
    const translated = t(`categories.${name}`);
    return translated === `categories.${name}` ? name : translated;
  };

  const iconForCategory = (categoryName: string) => {
    const iconKey = categories.find(c => c.name === categoryName)?.icon || DEFAULT_ICON;
    return ICON_OPTIONS[iconKey] || Sparkles;
  };

  const fetchCategories = useCallback(async () => {
    try {
      setCategories(await categoryApi.getAll());
    } catch {
      setCategories([]);
    }
  }, []);

  const fetchServices = useCallback(async () => {
    try {
      setLoading(true);
      const data = await serviceApi.getAll();
      setServices(data);
    } catch {
      setError(t('services.fetchError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  // Пропозиції майстрів змінити свій опис/фото: адміну — відкриті всіх
  // майстрів, майстру — свої відкриті й відхилені.
  const [requests, setRequests] = useState<ServiceChangeRequest[]>([]);
  const [proposeFor, setProposeFor] = useState<MasterService | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const fetchRequests = useCallback(async () => {
    try { setRequests(await serviceRequestApi.list()); } catch { setRequests([]); }
  }, []);
  const requestFor = (serviceId: string) => requests.find(r => serviceRequestId(r.service) === serviceId);
  const dismissRejected = async (serviceId: string) => {
    try { await serviceRequestApi.cancel(serviceId); } catch { /* не критично */ }
    fetchRequests();
  };

  useEffect(() => { fetchServices(); fetchCategories(); fetchRequests(); }, [fetchServices, fetchCategories, fetchRequests]);

  const filteredServices = services.filter(s =>
    s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    s.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Секції за категоріями — у порядку, який адмін задав у «Категоріях» (той
  // самий на сторінці онлайн-запису); невідомі категорії — у кінці.
  const serviceGroups = (() => {
    const groups = new Map<string, Service[]>();
    filteredServices.forEach(s => {
      const list = groups.get(s.category);
      if (list) list.push(s); else groups.set(s.category, [s]);
    });
    const rank = (name: string) => { const i = categories.findIndex(c => c.name === name); return i === -1 ? categories.length : i; };
    return [...groups.entries()]
      .map(([category, items], i) => ({ category, items, i }))
      .sort((a, b) => rank(a.category) - rank(b.category) || a.i - b.i);
  })();

  // Згорнуті секції пам'ятаємо в браузері; під час пошуку все розгорнуто.
  const [collapsed, setCollapsed] = useState<Set<string>>(() => {
    try { return new Set(JSON.parse(localStorage.getItem(COLLAPSED_KEY) || '[]')); } catch { return new Set(); }
  });
  const toggleSection = (category: string) => {
    setCollapsed(prev => {
      const next = new Set(prev);
      if (next.has(category)) next.delete(category); else next.add(category);
      try { localStorage.setItem(COLLAPSED_KEY, JSON.stringify([...next])); } catch { /* не критично */ }
      return next;
    });
  };
  const searching = searchTerm.trim() !== '';

  const moveCategory = async (id: string, dir: -1 | 1) => {
    const i = categories.findIndex(c => c._id === id);
    const j = i + dir;
    if (i === -1 || j < 0 || j >= categories.length) return;
    const next = [...categories];
    [next[i], next[j]] = [next[j], next[i]];
    setCategories(next);
    try {
      await categoryApi.reorder(next.map(c => c._id));
    } catch (err) {
      alert(getErrorMessage(err) || t('services.categoryOrderError'));
      fetchCategories();
    }
  };

  const openAddModal = () => {
    setEditingService(null);
    setFormData({ ...defaultForm, category: categories[0]?.name || '' });
    setImageChange(null);
    setFieldErrors(new Set());
    setTrOpen(false); setAdvOpen(false);
    setIsModalOpen(true);
  };

  const openEditModal = (service: Service) => {
    setEditingService(service);
    setFormData({
      name: service.name,
      description: service.description,
      price: service.price,
      priceMax: service.priceMax,
      duration: service.duration,
      durationMax: service.durationMax,
      category: service.category,
      isAvailable: service.isAvailable,
      translations: service.translations || {},
      cost: service.cost ?? 0,
      prepTime: service.prepTime ?? 0,
      isAddon: !!service.isAddon,
      addonFor: service.addonFor || [],
    });
    setImageChange(null);
    setFieldErrors(new Set());
    setTrOpen(false); setAdvOpen(false);
    setIsModalOpen(true);
  };

  // `/services?serviceId=…` (з «Популярних послуг» на дашборді) одразу
  // відкриває вікно редагування цієї послуги.
  useEffect(() => {
    const id = searchParams.get('serviceId');
    if (!id || services.length === 0) return;
    const service = services.find(s => s._id === id);
    if (service) openEditModal(service);
    setSearchParams(prev => { prev.delete('serviceId'); return prev; }, { replace: true });
  }, [services, searchParams, setSearchParams]);

  const updateTranslation = (lang: BookingLang, field: 'name' | 'description', value: string) => {
    setFormData(p => ({
      ...p,
      translations: {
        ...p.translations,
        [lang]: { name: p.translations[lang]?.name || '', description: p.translations[lang]?.description || '', [field]: value },
      },
    }));
  };

  const handleSave = async () => {
    const missing = new Set<string>();
    if (!formData.name.trim()) missing.add('name');
    if (!formData.category) missing.add('category');
    if (!(formData.price > 0)) missing.add('price');
    if (!(formData.duration > 0)) missing.add('duration');
    if (formData.prepTime < 0 || formData.prepTime > MAX_PREP) missing.add('actualDuration');
    if (formData.isAddon && formData.addonFor.length === 0) missing.add('addonFor');
    if (missing.size > 0) {
      setFieldErrors(missing);
      return;
    }
    if (rangesEnabled && formData.priceMax !== undefined && formData.priceMax < formData.price) {
      alert(t('services.priceMaxError'));
      return;
    }
    if (rangesEnabled && formData.durationMax !== undefined && formData.durationMax < formData.duration) {
      alert(t('services.durationMaxError'));
      return;
    }
    setSaving(true);
    let saved;
    try {
      saved = editingService
        ? await serviceApi.update(editingService._id, formData)
        : await serviceApi.create(formData);
    } catch (err) {
      alert(getErrorMessage(err) || t('services.saveError'));
      setSaving(false);
      return;
    }
    // Фото — окремим запитом уже після збереження послуги (для нової
    // послуги інакше ще немає id). Його помилка не скасовує збережене.
    try {
      if (imageChange === 'remove') await serviceApi.deleteImage(saved._id);
      else if (imageChange) await serviceApi.uploadImage(saved._id, imageChange.blob);
    } catch (err) {
      alert(`${t('services.photoSaveError')}: ${getErrorMessage(err) || t('services.saveError')}`);
    }
    setSaving(false);
    setIsModalOpen(false);
    fetchServices();
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('services.deleteConfirm'))) return;
    try {
      await serviceApi.delete(id);
      setServices(prev => prev.filter(s => s._id !== id));
    } catch {
      alert(t('services.deleteError'));
    }
  };

  const handleAddCategory = async () => {
    const name = newCategoryName.trim();
    if (!name) return;
    setSavingCategory(true);
    try {
      const created = await categoryApi.create({ name, icon: newCategoryIcon, translations: newCategoryTranslations });
      setCategories(prev => [...prev, created]);
      setNewCategoryName('');
      setNewCategoryIcon(DEFAULT_ICON);
      setNewCategoryTranslations({});
    } catch (err) {
      alert(getErrorMessage(err) || t('services.categorySaveError'));
    } finally {
      setSavingCategory(false);
    }
  };

  const startEditCategory = (cat: Category) => {
    setEditingCategoryId(cat._id);
    setEditCategoryName(cat.name);
    setEditCategoryIcon(cat.icon || DEFAULT_ICON);
    setEditCategoryTranslations(cat.translations || {});
  };

  // Поля перекладу назви категорії — по одному на кожну додаткову мову
  // сторінки бронювання (як у формі послуги).
  const renderCategoryTranslationInputs = (
    value: NonNullable<Category['translations']>,
    onChange: (next: NonNullable<Category['translations']>) => void,
  ) => translationLangs.map(lang => (
    <input
      key={lang}
      type="text"
      className="field-input"
      value={value[lang] || ''}
      onChange={(e) => onChange({ ...value, [lang]: e.target.value })}
      placeholder={`${BOOKING_LANG_LABELS[lang]} — ${t('services.categoryNamePlaceholder')}`}
    />
  ));

  const cancelEditCategory = () => setEditingCategoryId(null);

  const saveEditCategory = async () => {
    if (!editingCategoryId) return;
    const name = editCategoryName.trim();
    if (!name) return;
    try {
      const updated = await categoryApi.update(editingCategoryId, { name, icon: editCategoryIcon, translations: editCategoryTranslations });
      setCategories(prev => prev.map(c => c._id === editingCategoryId ? updated : c));
      setEditingCategoryId(null);
      fetchServices();
    } catch (err) {
      alert(getErrorMessage(err) || t('services.categorySaveError'));
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    if (!confirm(t('services.categoryDeleteConfirm', { name: categoryLabel(cat.name) }))) return;
    try {
      await categoryApi.delete(cat._id);
      setCategories(prev => prev.filter(c => c._id !== cat._id));
    } catch (err) {
      alert(getErrorMessage(err) || t('services.categoryDeleteError'));
    }
  };

  if (loading) return (
    <div className="flex justify-center items-center py-12">
      <div className="text-ink-muted">{t('common.loading')}</div>
    </div>
  );

  if (error) return (
    <div className="flex justify-center items-center py-12">
      <div className="text-red-500">{error}</div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center gap-2">
        <h1 className="text-xl sm:text-2xl font-extrabold text-ink tracking-tight flex items-center min-w-0">
          <Scissors size={24} className="mr-2 text-brand flex-shrink-0" />
          <span className="truncate">{t('services.title')}</span>
        </h1>
        {/* Майстер лише переглядає послуги */}
        {isAdmin && (
        <div className="flex items-center gap-2 flex-shrink-0">
          {requests.length > 0 && (
            <button onClick={() => setReviewOpen(true)} className="btn btn-secondary relative" title={t('serviceRequests.reviewTitle')}>
              <Inbox size={16} /> <span className="hidden sm:inline">{t('serviceRequests.reviewBtn')}</span>
              <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-brand text-white text-[11px] leading-[18px] text-center font-semibold">{requests.length}</span>
            </button>
          )}
          <button onClick={() => setIsCategoryModalOpen(true)} className="btn btn-secondary">
            <Tags size={16} /> <span className="hidden sm:inline">{t('services.categoriesBtn')}</span>
          </button>
          <button onClick={openAddModal} className="btn btn-primary">
            <Plus size={16} />
            <span className="hidden sm:inline">{t('services.addNew')}</span>
          </button>
        </div>
        )}
      </div>

      <div className="relative max-w-sm">
        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none">
          <Search className="h-4 w-4 text-ink-muted" />
        </div>
        <input
          className="field-input pl-10"
          placeholder={t('services.searchPlaceholder')}
          type="search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
      </div>

      {filteredServices.length === 0 ? (
        <div className="text-center py-12 text-ink-muted">{t('services.notFound')}</div>
      ) : (
        <div className="space-y-6">
          {serviceGroups.map(({ category, items }) => {
            const isOpen = searching || !collapsed.has(category);
            const SectionIcon = iconForCategory(category);
            return (
            <section key={category}>
              <button
                type="button"
                onClick={() => toggleSection(category)}
                aria-expanded={isOpen}
                disabled={searching}
                className="w-full flex items-center gap-2 py-2 text-left border-b border-line mb-4 group"
              >
                <ChevronDown size={18} className={`text-ink-muted flex-shrink-0 transition-transform ${isOpen ? '' : '-rotate-90'}`} />
                <SectionIcon size={18} className="text-brand flex-shrink-0" />
                <h2 className="flex-1 min-w-0 truncate text-base font-semibold text-ink group-hover:text-brand">{categoryLabel(category)}</h2>
                <span className="badge badge-neutral flex-shrink-0">{items.length}</span>
              </button>
              {isOpen && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((service) => {
            const CategoryIcon = iconForCategory(service.category);
            return (
            <div key={service._id} className="ds-card overflow-hidden flex flex-col">

              {/* Фото послуги, а без нього — мінімалістична іконка категорії */}
              {service.imageUrl ? (
                <img src={service.imageUrl} alt="" loading="lazy" className="h-32 w-full object-cover" />
              ) : (
                <div className="h-32 flex items-center justify-center bg-brand-extra-soft">
                  <CategoryIcon size={40} strokeWidth={1.5} className="text-brand" />
                </div>
              )}

              <div className="p-5 flex-1">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <h3 className="text-base font-semibold text-ink">{service.name}</h3>
                    {service.isAddon && (
                      <div className="flex flex-wrap gap-1 mt-1">
                        <span className="badge bg-brand-extra-soft text-brand-dark">{t('services.addonBadge')}</span>
                      </div>
                    )}
                  </div>
                  <span className={`badge ${service.isAvailable ? 'badge-success' : 'badge-muted'}`}>
                    {service.isAvailable ? t('services.active') : t('services.inactive')}
                  </span>
                </div>
                <p className="text-sm text-ink-muted mt-2">{service.description}</p>
                {(() => {
                  // Додаткова — до яких основних; основна — які додаткові має.
                  const names = service.isAddon
                    ? (service.addonFor || []).map(id => services.find(s => s._id === id)?.name).filter(Boolean)
                    : services.filter(s => s.isAddon && s.addonFor?.includes(service._id)).map(s => s.name);
                  if (names.length === 0) return null;
                  return (
                    <p className="text-xs text-ink-secondary mt-2">
                      {t(service.isAddon ? 'services.addonForLine' : 'services.addonsLine', { names: names.join(', ') })}
                    </p>
                  );
                })()}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-4">
                  <div className="flex items-center text-sm text-ink-secondary">
                    <Banknote size={14} className="mr-1 text-brand" />
                    <span className="font-semibold">
                      {rangesEnabled ? formatPriceRange(service.price, service.priceMax, currency) : formatPrice(service.price, currency)}
                    </span>
                  </div>
                  <div className="flex items-center text-sm text-ink-muted">
                    <Clock size={14} className="mr-1" />
                    {formatDurationRangeForUnit(service.duration, rangesEnabled ? service.durationMax : undefined, durationUnit, durationLabels)}
                  </div>
                  {service.employeePrices && (
                    <span className="text-xs text-ink-muted" title={t('services.employeePricesTitle', { count: service.employeePrices.count })}>
                      {t('services.employeePricesLine', {
                        price: formatPriceRange(service.employeePrices.minPrice, service.employeePrices.maxPrice, currency),
                        duration: formatDurationRangeForUnit(service.employeePrices.minDuration, service.employeePrices.maxDuration, durationUnit, durationLabels),
                      })}
                    </span>
                  )}
                  {(service.prepTime ?? 0) > 0 && (
                    <span className="text-xs text-ink-muted" title={t('services.prepTitle')}>
                      {t('services.prepLine', { prep: formatDurationForUnit(service.prepTime ?? 0, durationUnit, durationLabels) })}
                    </span>
                  )}
                </div>
                {isAdmin && (service.cost ?? 0) > 0 && (() => {
                  const m = marginOf(service.price, service.cost ?? 0);
                  return (
                    <p className={`text-xs mt-2 ${m.profit < 0 ? 'text-red-600' : 'text-ink-muted'}`}>
                      {t('services.costLine', { cost: formatPrice(service.cost ?? 0, currency), profit: formatPrice(m.profit, currency), percent: m.percent })}
                    </p>
                  );
                })()}
              </div>

              {isAdmin && (
              <div className="px-5 py-3 border-t border-line flex justify-end gap-3">
                <button
                  onClick={() => openEditModal(service)}
                  className="inline-flex items-center text-sm text-brand hover:text-brand-dark"
                >
                  <Pencil size={14} className="mr-1" /> {t('common.edit')}
                </button>
                <button
                  onClick={() => handleDelete(service._id)}
                  className="inline-flex items-center text-sm text-red-500 hover:text-red-700"
                >
                  <Trash2 size={14} className="mr-1" /> {t('common.delete')}
                </button>
              </div>
              )}
              {/* Майстер пропонує свій опис/фото — після погодження адміном */}
              {!isAdmin && (() => {
                const req = requestFor(service._id);
                return (
                  <div className="px-5 py-3 border-t border-line space-y-2">
                    {req?.status === 'pending' && (
                      <p className="text-xs text-amber-700 dark:text-amber-400">{t('serviceRequests.statusPending')}</p>
                    )}
                    {req?.status === 'rejected' && (
                      <div className="text-xs text-red-600 flex items-start gap-2">
                        <span className="flex-1">{t('serviceRequests.statusRejected')}{req.rejectReason ? `: ${req.rejectReason}` : ''}</span>
                        <button onClick={() => dismissRejected(service._id)} className="text-ink-muted hover:text-ink" aria-label={t('common.close')}><X size={14} /></button>
                      </div>
                    )}
                    <div className="flex justify-end">
                      <button onClick={() => setProposeFor(service as MasterService)}
                        className="inline-flex items-center text-sm text-brand hover:text-brand-dark">
                        <MessageSquarePlus size={14} className="mr-1" />
                        {req?.status === 'pending' ? t('serviceRequests.editRequest') : t('serviceRequests.proposeBtn')}
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>
            );
          })}
        </div>
              )}
            </section>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingService ? t('services.editModalTitle') : t('services.addModalTitle')}
        subtitle={<>{t('common.requiredHintPre')} <span className="text-red-500">*</span> {t('common.requiredHintPost')}</>}
        size="lg"
        footer={<>
          <p className="flex-1 min-w-0 text-sm font-bold text-ink truncate">
            {formData.price > 0 ? formatPrice(formData.price, currency) : ''}
            {formData.duration > 0 ? ` · ${formatDurationForUnit(formData.duration, durationUnit, durationLabels)}` : ''}
            {formData.prepTime > 0 && <span className="font-medium text-ink-secondary"> · {t('appointments.prepSuffix', { min: formData.prepTime })}</span>}
          </p>
          <button onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
            {t('common.cancel')}
          </button>
          <button onClick={handleSave} disabled={saving} className="btn btn-primary">
            {saving ? t('common.saving') : editingService ? t('common.save') : t('services.addNew')}
          </button>
        </>}
      >
        <div className="space-y-6">
          <section className="space-y-3">
            <ImageCropField
              label={t('services.fieldPhoto')}
              hint={t('services.photoHint')}
              existingUrl={editingService?.imageUrl}
              value={imageChange}
              onChange={setImageChange}
              aspect={1}
              maxOutputWidth={1000}
              previewClassName="w-24 h-24"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="field-label">{t('services.fieldName')} <span className="text-red-500">*</span></label>
                <input
                  type="text"
                  className={`field-input ${errorFieldClass(fieldErrors.has('name'))}`}
                  value={formData.name}
                  onChange={(e) => { setFormData({ ...formData, name: e.target.value }); setFieldErrors(prev => { const n = new Set(prev); n.delete('name'); return n; }); }}
                  placeholder={t('services.fieldNamePlaceholder')}
                />
                {fieldErrors.has('name') && <p className="text-xs text-red-500 mt-1">{t('common.fieldRequired')}</p>}
              </div>
              <div>
                <label className="field-label">{t('services.fieldCategory')} <span className="text-red-500">*</span></label>
                <select
                  className={`field-input ${errorFieldClass(fieldErrors.has('category'))}`}
                  value={formData.category}
                  onChange={(e) => { setFormData({ ...formData, category: e.target.value }); setFieldErrors(prev => { const n = new Set(prev); n.delete('category'); return n; }); }}
                >
                  {categories.length === 0 && <option value="">{t('services.noCategoriesYet')}</option>}
                  {categories.map(c => <option key={c._id} value={c.name}>{categoryLabel(c.name)}</option>)}
                </select>
                {fieldErrors.has('category') && <p className="text-xs text-red-500 mt-1">{t('common.fieldRequired')}</p>}
              </div>
            </div>
            <div>
              <label className="field-label">{t('services.fieldDescription')}</label>
              <textarea
                className="field-input"
                rows={2}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder={t('services.fieldDescriptionPlaceholder')}
              />
            </div>
          </section>

          <section className="space-y-3">
            <h4 className="form-section-title">{t('services.sectionPriceTime')}</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-start">
              <div>
                <label className="field-label">{t('services.fieldPrice')} ({getCurrencySymbol(currency)}) <span className="text-red-500">*</span></label>
                <input
                  type="number"
                  className={`field-input ${errorFieldClass(fieldErrors.has('price'))}`}
                  value={formData.price}
                  onChange={(e) => { setFormData({ ...formData, price: Number(e.target.value) }); setFieldErrors(prev => { const n = new Set(prev); n.delete('price'); return n; }); }}
                  onFocus={(e) => e.target.select()}
                  min="0"
                />
                {fieldErrors.has('price') && <p className="text-xs text-red-500 mt-1">{t('services.priceMustBePositive')}</p>}
              </div>
              <div>
                <label className="field-label">{t('services.fieldDuration')}{durationUnit === 'min' ? ` (${durationLabels.minute})` : ''} <span className="text-red-500">*</span></label>
                <DurationInput
                  unit={durationUnit}
                  value={formData.duration}
                  min={5}
                  onChange={(v) => { setFormData({ ...formData, duration: v ?? 0 }); setFieldErrors(prev => { const n = new Set(prev); n.delete('duration'); return n; }); }}
                />
                {fieldErrors.has('duration') && <p className="text-xs text-red-500 mt-1">{t('services.durationMustBePositive')}</p>}
              </div>
              {(() => {
                // Фактичний час майстра = час для клієнта (макс. з діапазону) + підготовка.
                const clientDur = rangesEnabled ? (formData.durationMax ?? formData.duration) : formData.duration;
                const actual = clientDur + formData.prepTime;
                const fmt = (m: number) => formatDurationForUnit(m, durationUnit, durationLabels);
                const invalid = fieldErrors.has('actualDuration') || formData.prepTime < 0 || formData.prepTime > MAX_PREP;
                return (
                  <div>
                    <label className="field-label">{t('services.fieldActualDuration')}{durationUnit === 'min' ? ` (${durationLabels.minute})` : ''}</label>
                    <DurationInput
                      key={clientDur}
                      unit={durationUnit}
                      value={actual}
                      min={clientDur}
                      onChange={(v) => { setFormData({ ...formData, prepTime: (v ?? clientDur) - clientDur }); setFieldErrors(prev => { const n = new Set(prev); n.delete('actualDuration'); return n; }); }}
                    />
                    {invalid ? (
                      <p className="text-xs text-red-600 mt-1 font-medium">
                        {formData.prepTime < 0 ? t('services.actualTooShort') : t('services.actualTooLong', { max: fmt(MAX_PREP) })}
                      </p>
                    ) : formData.prepTime > 0 ? (
                      <p className="text-xs text-brand-dark mt-1 font-medium">
                        {t('services.actualHint', { client: fmt(clientDur), actual: fmt(actual), prep: fmt(formData.prepTime) })}
                      </p>
                    ) : (
                      <p className="text-xs text-ink-muted mt-1">{t('services.actualEmptyHint')}</p>
                    )}
                  </div>
                );
              })()}
            </div>
            {rangesEnabled && (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="field-label">{t('services.fieldPriceMax')}</label>
                  <input
                    type="number"
                    className="field-input"
                    value={formData.priceMax ?? ''}
                    placeholder="—"
                    min={formData.price}
                    onChange={(e) => setFormData({ ...formData, priceMax: e.target.value === '' ? undefined : Number(e.target.value) })}
                    onFocus={(e) => e.target.select()}
                  />
                </div>
                <div>
                  <label className="field-label">{t('services.fieldDurationMax')}{durationUnit === 'min' ? ` (${durationLabels.minute})` : ''}</label>
                  <DurationInput
                    unit={durationUnit}
                    value={formData.durationMax}
                    min={formData.duration}
                    onChange={(v) => setFormData({ ...formData, durationMax: v })}
                  />
                </div>
              </div>
            )}
            <div>
              <label className="field-label">{t('services.fieldCost')} ({getCurrencySymbol(currency)})</label>
              <input
                type="number"
                className="field-input"
                value={formData.cost || ''}
                placeholder="0"
                min="0"
                onChange={(e) => setFormData({ ...formData, cost: e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)) })}
                onFocus={(e) => e.target.select()}
              />
              {formData.cost > 0 && formData.price > 0 ? (() => {
                const m = marginOf(formData.price, formData.cost);
                return (
                  <p className={`text-xs mt-1 font-medium ${m.profit < 0 ? 'text-red-600' : 'text-brand-dark'}`}>
                    {m.profit < 0
                      ? t('services.costAbovePrice')
                      : t('services.profitHint', { profit: formatPrice(m.profit, currency), percent: m.percent })}
                  </p>
                );
              })() : (
                <p className="text-xs text-ink-muted mt-1">{t('services.costHint')}</p>
              )}
            </div>
          </section>

          {translationLangs.length > 0 && (() => {
            const filled = translationLangs.filter(l => formData.translations[l]?.name?.trim()).length;
            const lang = translationLangs.includes(trLang as BookingLang) ? trLang as BookingLang : translationLangs[0];
            return (
              <section className="border border-line rounded-md overflow-hidden">
                <button type="button" onClick={() => setTrOpen(o => !o)} aria-expanded={trOpen}
                  className="w-full flex items-center gap-3 px-4 py-3 bg-canvas-soft/60 hover:bg-canvas-soft text-left">
                  <Globe size={17} className="text-ink-secondary shrink-0" />
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-bold text-ink">{t('services.translationsTitle')}</span>
                    <span className="block text-xs text-ink-secondary">{t('services.translationsHint')}</span>
                  </span>
                  <span className="text-xs font-bold text-brand-dark bg-brand-soft rounded-full px-2.5 py-1 whitespace-nowrap">
                    {t('services.translationsFilled', { filled, total: translationLangs.length })}
                  </span>
                  <ChevronDown size={16} className={`text-ink-secondary transition-transform ${trOpen ? 'rotate-180' : ''}`} />
                </button>
                {trOpen && (
                  <div className="p-4 space-y-3 border-t border-line">
                    <div role="tablist" className="inline-flex gap-1 bg-canvas-soft p-1 rounded-sm">
                      {translationLangs.map(l => (
                        <button key={l} type="button" role="tab" aria-selected={l === lang} onClick={() => setTrLang(l)}
                          className={`px-3 py-1.5 rounded-xs text-xs font-bold inline-flex items-center gap-1.5 ${l === lang ? 'bg-surface text-brand-dark shadow-sm' : 'text-ink-secondary hover:text-ink'}`}>
                          {BOOKING_LANG_LABELS[l]}
                          <span className={`w-1.5 h-1.5 rounded-full ${formData.translations[l]?.name?.trim() ? 'bg-brand' : 'bg-line-medium'}`} />
                        </button>
                      ))}
                    </div>
                    <input
                      type="text"
                      className="field-input"
                      aria-label={`${t('services.fieldName')} (${BOOKING_LANG_LABELS[lang]})`}
                      value={formData.translations[lang]?.name || ''}
                      onChange={(e) => updateTranslation(lang, 'name', e.target.value)}
                      placeholder={t('services.fieldNamePlaceholder')}
                    />
                    <textarea
                      className="field-input"
                      rows={2}
                      aria-label={`${t('services.fieldDescription')} (${BOOKING_LANG_LABELS[lang]})`}
                      value={formData.translations[lang]?.description || ''}
                      onChange={(e) => updateTranslation(lang, 'description', e.target.value)}
                      placeholder={t('services.fieldDescriptionPlaceholder')}
                    />
                  </div>
                )}
              </section>
            );
          })()}

          {(() => {
            const open = advOpen || fieldErrors.has('addonFor');
            return (
              <section className={`border rounded-md overflow-hidden ${fieldErrors.has('addonFor') ? 'border-red-400' : 'border-line'}`}>
                <button type="button" onClick={() => setAdvOpen(o => !o)} aria-expanded={open}
                  className="w-full flex items-center gap-3 px-4 py-3 bg-canvas-soft/60 hover:bg-canvas-soft text-left">
                  <SlidersHorizontal size={17} className="text-ink-secondary shrink-0" />
                  <span className="flex-1 min-w-0 text-sm font-bold text-ink">{t('services.sectionAdvanced')}</span>
                  <span className="text-xs text-ink-secondary truncate">
                    {formData.isAvailable ? t('services.fieldAvailable') : t('services.inactive')}{formData.isAddon ? ` · ${t('services.isAddon')}` : ''}
                  </span>
                  <ChevronDown size={16} className={`text-ink-secondary transition-transform ${open ? 'rotate-180' : ''}`} />
                </button>
                {open && (
                  <div className="px-4 py-3 border-t border-line space-y-1">
                <div className="flex items-center gap-2 min-h-[40px]">
                  <input
                    type="checkbox"
                    id="isAvailable"
                    checked={formData.isAvailable}
                    onChange={(e) => setFormData({ ...formData, isAvailable: e.target.checked })}
                    className="rounded border-line text-brand focus:ring-brand"
                  />
                  <label htmlFor="isAvailable" className="text-sm text-ink-secondary">{t('services.fieldAvailable')}</label>
                </div>
                <div className="space-y-2 pt-3 border-t border-line">
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input type="checkbox" className="rounded border-line text-brand focus:ring-brand mt-0.5"
                      checked={formData.isAddon}
                      onChange={(e) => { setFormData({ ...formData, isAddon: e.target.checked }); setFieldErrors(prev => { const n = new Set(prev); n.delete('addonFor'); return n; }); }} />
                    <span>
                      <span className="text-sm font-medium text-ink">{t('services.isAddon')}</span>
                      <span className="block text-xs text-ink-muted">{t('services.addonHint')}</span>
                    </span>
                  </label>
                  {formData.isAddon && (() => {
                    const mains = services.filter(s => !s.isAddon && s._id !== editingService?._id);
                    return (
                      <div>
                        <p className="text-xs font-medium text-ink-secondary mb-1">{t('services.addonFor')}</p>
                        {mains.length === 0 ? (
                          <p className="text-xs text-ink-muted">{t('services.addonNoMains')}</p>
                        ) : (
                          <div className={`border rounded-sm p-2 max-h-40 overflow-y-auto space-y-1 ${fieldErrors.has('addonFor') ? 'border-red-500' : 'border-line'}`}>
                            {mains.map(s => (
                              <label key={s._id} className="flex items-center gap-2 text-sm cursor-pointer hover:bg-canvas-soft p-1 rounded-xs">
                                <input type="checkbox" className="rounded border-line text-brand focus:ring-brand"
                                  checked={formData.addonFor.includes(s._id)}
                                  onChange={(e) => {
                                    const next = e.target.checked ? [...formData.addonFor, s._id] : formData.addonFor.filter(id => id !== s._id);
                                    setFormData({ ...formData, addonFor: next });
                                    setFieldErrors(prev => { const n = new Set(prev); n.delete('addonFor'); return n; });
                                  }} />
                                <span className="flex-1 min-w-0 truncate">{s.name}</span>
                                <span className="text-xs text-ink-muted">{categoryLabel(s.category)}</span>
                              </label>
                            ))}
                          </div>
                        )}
                        {fieldErrors.has('addonFor') && <p className="text-xs text-red-500 mt-1">{t('services.addonNeedsParent')}</p>}
                      </div>
                    );
                  })()}
                </div>
                  </div>
                )}
              </section>
            );
          })()}
        </div>
      </Modal>

      <Modal isOpen={isCategoryModalOpen} onClose={() => setIsCategoryModalOpen(false)} title={t('services.manageCategoriesTitle')} size="lg">
        <div className="space-y-4">
          <div className="border border-line rounded-sm p-3 space-y-2">
            <input
              type="text"
              className="field-input"
              placeholder={t('services.categoryNamePlaceholder')}
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') handleAddCategory(); }}
            />
            {renderCategoryTranslationInputs(newCategoryTranslations, setNewCategoryTranslations)}
            <IconPicker value={newCategoryIcon} onChange={setNewCategoryIcon} />
            <div className="flex justify-end">
              <button onClick={handleAddCategory} disabled={savingCategory || !newCategoryName.trim()} className="btn btn-primary">
                <Plus size={16} /> {t('services.addCategory')}
              </button>
            </div>
          </div>

          {categories.length > 1 && <p className="text-xs text-ink-muted">{t('services.categoryOrderHint')}</p>}
          <div className="space-y-1 max-h-[45vh] overflow-y-auto">
            {categories.length === 0 ? (
              <p className="text-sm text-ink-muted py-2">{t('services.noCategoriesYet')}</p>
            ) : categories.map((c, idx) => {
              const Icon = ICON_OPTIONS[c.icon] || Sparkles;
              return editingCategoryId === c._id ? (
                <div key={c._id} className="border border-brand/30 bg-brand-extra-soft rounded-sm p-3 space-y-2">
                  <input
                    type="text"
                    className="field-input"
                    value={editCategoryName}
                    onChange={(e) => setEditCategoryName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter') saveEditCategory(); }}
                    autoFocus
                  />
                  {renderCategoryTranslationInputs(editCategoryTranslations, setEditCategoryTranslations)}
                  <IconPicker value={editCategoryIcon} onChange={setEditCategoryIcon} />
                  <div className="flex justify-end gap-2">
                    <button onClick={cancelEditCategory} className="btn btn-secondary">{t('common.cancel')}</button>
                    <button onClick={saveEditCategory} disabled={!editCategoryName.trim()} className="btn btn-primary">
                      <Check size={16} /> {t('common.save')}
                    </button>
                  </div>
                </div>
              ) : (
                <div key={c._id} className="flex items-center justify-between py-1.5 px-2 rounded-xs hover:bg-canvas-soft">
                  <span className="flex items-center gap-2 text-sm text-ink">
                    <Icon size={16} className="text-brand flex-shrink-0" /> {categoryLabel(c.name)}
                  </span>
                  <div className="flex items-center gap-3">
                    {categories.length > 1 && (
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => moveCategory(c._id, -1)}
                          disabled={idx === 0}
                          aria-label={t('employees.moveUp')}
                          title={t('employees.moveUp')}
                          className="p-0.5 text-ink-secondary hover:text-brand disabled:opacity-30 disabled:hover:text-ink-secondary"
                        >
                          <ChevronUp size={16} />
                        </button>
                        <button
                          onClick={() => moveCategory(c._id, 1)}
                          disabled={idx === categories.length - 1}
                          aria-label={t('employees.moveDown')}
                          title={t('employees.moveDown')}
                          className="p-0.5 text-ink-secondary hover:text-brand disabled:opacity-30 disabled:hover:text-ink-secondary"
                        >
                          <ChevronDown size={16} />
                        </button>
                      </div>
                    )}
                    <button onClick={() => startEditCategory(c)} className="text-ink-secondary hover:text-brand">
                      <Pencil size={14} />
                    </button>
                    <button onClick={() => handleDeleteCategory(c)} className="text-red-400 hover:text-red-600">
                      <X size={16} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
          <div className="flex justify-end pt-2">
            <button onClick={() => setIsCategoryModalOpen(false)} className="btn btn-secondary">{t('common.close')}</button>
          </div>
        </div>
      </Modal>

      <ProposeChangesModal
        service={proposeFor}
        request={proposeFor ? requestFor(proposeFor._id) : undefined}
        onClose={() => setProposeFor(null)}
        onSaved={() => { setProposeFor(null); fetchRequests(); }}
      />
      <ReviewRequestsModal
        isOpen={reviewOpen}
        requests={requests}
        onClose={() => setReviewOpen(false)}
        onChanged={() => { fetchRequests(); fetchServices(); }}
      />
    </div>
  );
};

export default Services;