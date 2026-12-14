import axios from 'axios';
import type {
  Client, Employee, Service, Category, Appointment, Review, Notification,
  CreateClientDto, CreateEmployeeDto, CreateServiceDto,
  CreateAppointmentDto, CreateReviewDto,
  RegisterSalonDto, RegisterSalonResponse,
  CreateStaffLoginDto, CreateStaffLoginResponse,
  UpdateStaffLoginDto, UpdateStaffLoginResponse,
  ImportResult, ClientPageParams, ClientPageResult, EmployeeStats,
  TelegramLinkCodeResponse, TelegramStatusResponse, ShopSettings,
  EmployeeBreak, BreakInterval, ClientNote, UpcomingBirthday, BirthdayGreetingInput, DiscountOffer, DiscountOffersInfo, DiscountOfferInput,
  BillingInfo, BillingPlan, BillingInterval, SmsCreditsInfo, SmsKind
} from './types';
import { getSalonSlug, clearSalonSlug } from '../utils/tenant';

export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

// Endpoints that live outside the salon-slug namespace.
const TENANT_LESS_PREFIXES = ['/salons/register', '/salons/invitations', '/salons/partners'];

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;

  const isTenantLess = TENANT_LESS_PREFIXES.some(p => config.url?.startsWith(p));
  if (!isTenantLess) {
    const slug = getSalonSlug();
    if (slug && config.url) config.url = `/${slug}${config.url}`;
  }

  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (axios.isAxiosError(error) && error.response && !TENANT_LESS_PREFIXES.some(p => error.config?.url?.includes(p))) {
      const code = (error.response.data as { code?: string } | undefined)?.code;
      const isLoginRequest = error.config?.url?.includes('/auth/login');

      if (code === 'TENANT_MISMATCH' && !isLoginRequest) {
        localStorage.removeItem('token');
        clearSalonSlug();
        if (!window.location.pathname.startsWith('/login')) {
          window.location.href = '/login?reason=tenant_mismatch';
        }
      } else if (code === 'SUBSCRIPTION_READ_ONLY') {
        // Підписка не оплачена — банер у Layout оновить стан (BillingBanner).
        window.dispatchEvent(new Event('billing:changed'));
      } else if (error.response.status === 401 && !isLoginRequest) {
        localStorage.removeItem('token');
        if (!window.location.pathname.startsWith('/login')) {
          window.location.href = '/login?reason=session_expired';
        }
      }
    }
    return Promise.reject(error);
  }
);

async function importFile(url: string, file: File): Promise<ImportResult> {
  const formData = new FormData();
  formData.append('file', file);
  return (await api.post(url, formData, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
}

export const salonApi = {
  register: async (data: RegisterSalonDto): Promise<RegisterSalonResponse> =>
    (await api.post('/salons/register', data)).data,
  validateInvitation: async (token: string): Promise<{ email: string }> =>
    (await api.get(`/salons/invitations/${token}`)).data,
  validatePartner: async (code: string): Promise<{ partnerName: string }> =>
    (await api.get(`/salons/partners/${encodeURIComponent(code)}`)).data,
};

export const authApi = {
  createStaffLogin: async (data: CreateStaffLoginDto): Promise<CreateStaffLoginResponse> =>
    (await api.post('/auth/register', data)).data,
  updateStaffLogin: async (employeeId: string, data: UpdateStaffLoginDto): Promise<UpdateStaffLoginResponse> =>
    (await api.put(`/auth/staff/${employeeId}`, data)).data,
  generateTelegramLinkCode: async (): Promise<TelegramLinkCodeResponse> =>
    (await api.post('/auth/telegram-link-code')).data,
  getTelegramStatus: async (): Promise<TelegramStatusResponse> =>
    (await api.get('/auth/telegram-status')).data,
  unlinkTelegram: async (): Promise<void> => { await api.delete('/auth/telegram-link'); },
};

export const clientApi = {
  getAll: async (): Promise<Client[]> => (await api.get('/clients')).data,
  // Пагінований/сортований/пошуковий шлях — окремий від getAll() (яким і
  // далі користуються дропдауни вибору клієнта, огляди майстра, дашборд,
  // онбординг: їм потрібен повний список, не сторінка).
  getPage: async (params: ClientPageParams): Promise<ClientPageResult> =>
    (await api.get('/clients', { params })).data,
  getById: async (id: string): Promise<Client> => (await api.get(`/clients/${id}`)).data,
  create: async (data: CreateClientDto): Promise<Client> => (await api.post('/clients', data)).data,
  update: async (id: string, data: Partial<CreateClientDto>): Promise<Client> => (await api.put(`/clients/${id}`, data)).data,
  delete: async (id: string): Promise<void> => { await api.delete(`/clients/${id}`); },
  unlinkTelegram: async (id: string): Promise<void> => { await api.delete(`/clients/${id}/telegram`); },
  export: async (): Promise<Blob> => (await api.get('/clients/export', { responseType: 'blob' })).data,
  import: (file: File): Promise<ImportResult> => importFile('/clients/import', file),
  birthdays: async (days: number): Promise<UpcomingBirthday[]> =>
    (await api.get('/clients/birthdays', { params: { days } })).data,
  // Привітання з ДН зі знижкою — надсилається в день народження о sendTime.
  scheduleBirthdayGreeting: async (clientId: string, data: BirthdayGreetingInput) =>
    (await api.post(`/clients/${clientId}/birthday-greeting`, data)).data,
  cancelBirthdayGreeting: async (clientId: string) =>
    (await api.delete(`/clients/${clientId}/birthday-greeting`)).data,
  birthdayGreetingDefaults: async (): Promise<BirthdayGreetingInput> =>
    (await api.get('/clients/birthday-greeting/defaults')).data,
  discountOffers: async (clientId: string): Promise<DiscountOffersInfo> =>
    (await api.get(`/clients/${clientId}/discount-offers`)).data,
  sendDiscountOffer: async (clientId: string, data: DiscountOfferInput): Promise<DiscountOffer> =>
    (await api.post(`/clients/${clientId}/discount-offer`, data)).data,
  sendMessage: async (clientId: string, data: { message: string; channels: ('email' | 'telegram')[] }): Promise<DiscountOffer> =>
    (await api.post(`/clients/${clientId}/message`, data)).data,
  cancelDiscountOffer: async (clientId: string, offerId: string): Promise<DiscountOffer> =>
    (await api.delete(`/clients/${clientId}/discount-offers/${offerId}`)).data,
  addNote: async (id: string, text: string): Promise<ClientNote[]> =>
    (await api.post(`/clients/${id}/notes`, { text })).data,
};

export const employeeApi = {
  getAll: async (): Promise<Employee[]> => (await api.get('/employees')).data,
  getById: async (id: string): Promise<Employee> => (await api.get(`/employees/${id}`)).data,
  create: async (data: CreateEmployeeDto): Promise<Employee> => (await api.post('/employees', data)).data,
  update: async (id: string, data: Partial<CreateEmployeeDto>): Promise<Employee> => (await api.put(`/employees/${id}`, data)).data,
  delete: async (id: string): Promise<void> => { await api.delete(`/employees/${id}`); },
  deactivate: async (id: string): Promise<Employee> => (await api.post(`/employees/${id}/deactivate`)).data,
  reactivate: async (id: string): Promise<Employee> => (await api.post(`/employees/${id}/reactivate`)).data,
  reorder: async (ids: string[]): Promise<Employee[]> => (await api.put('/employees/order', { ids })).data,
  export: async (): Promise<Blob> => (await api.get('/employees/export', { responseType: 'blob' })).data,
  import: (file: File): Promise<ImportResult> => importFile('/employees/import', file),
  getAppointments: async (id: string): Promise<Appointment[]> => (await api.get(`/employees/${id}/appointments`)).data,
  getStats: async (id: string): Promise<EmployeeStats> => (await api.get(`/employees/${id}/stats`)).data,
};

export const appointmentApi = {
  getAll: async (): Promise<Appointment[]> => (await api.get('/appointments')).data,
  getById: async (id: string): Promise<Appointment> => (await api.get(`/appointments/${id}`)).data,
  create: async (data: CreateAppointmentDto): Promise<Appointment> => (await api.post('/appointments', data)).data,
  update: async (id: string, data: Partial<CreateAppointmentDto>): Promise<Appointment> => (await api.put(`/appointments/${id}`, data)).data,
  delete: async (id: string): Promise<void> => { await api.delete(`/appointments/${id}`); },
  export: async (): Promise<Blob> => (await api.get('/appointments/export', { responseType: 'blob' })).data,
  // Вільні віконця майстра для сторіс (Записи → Сторіс).
  freeWindows: async (params: { employeeId: string; from: string; to: string; step: number }): Promise<{ days: { date: string; slots: string[] }[] }> =>
    (await api.get('/appointments/free-windows', { params })).data,
  import: (file: File): Promise<ImportResult> => importFile('/appointments/import', file),
  addNote: async (id: string, text: string): Promise<Appointment> =>
    (await api.post(`/appointments/${id}/notes`, { text })).data,
};

export const breakApi = {
  list: async (from: string, to: string, employeeId?: string): Promise<EmployeeBreak[]> =>
    (await api.get('/breaks', { params: { from, to, employeeId } })).data,
  // Повністю замінює перерви майстра на день (порожній список — прибрати всі).
  saveDay: async (employeeId: string, date: string, intervals: BreakInterval[]): Promise<EmployeeBreak[]> =>
    (await api.put(`/breaks/${employeeId}/${date}`, { intervals })).data,
};

export const serviceApi = {
  getAll: async (): Promise<Service[]> => (await api.get('/services')).data,
  getById: async (id: string): Promise<Service> => (await api.get(`/services/${id}`)).data,
  create: async (data: CreateServiceDto): Promise<Service> => (await api.post('/services', data)).data,
  update: async (id: string, data: Partial<CreateServiceDto>): Promise<Service> => (await api.put(`/services/${id}`, data)).data,
  delete: async (id: string): Promise<void> => { await api.delete(`/services/${id}`); },
  export: async (): Promise<Blob> => (await api.get('/services/export', { responseType: 'blob' })).data,
  import: (file: File): Promise<ImportResult> => importFile('/services/import', file),
  uploadImage: async (id: string, image: Blob): Promise<Service> => {
    const formData = new FormData();
    formData.append('image', image, 'image.jpg');
    return (await api.post(`/services/${id}/image`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  },
  deleteImage: async (id: string): Promise<Service> => (await api.delete(`/services/${id}/image`)).data,
};

// Лого/обкладинка сторінки бронювання (R2). Повертають оновлені налаштування.
export const settingsImageApi = {
  upload: async (kind: 'logo' | 'cover', image: Blob): Promise<ShopSettings> => {
    const formData = new FormData();
    formData.append('image', image, kind === 'logo' ? 'logo.png' : 'cover.jpg');
    return (await api.post(`/settings/images/${kind}`, formData, { headers: { 'Content-Type': 'multipart/form-data' } })).data;
  },
  delete: async (kind: 'logo' | 'cover'): Promise<ShopSettings> => (await api.delete(`/settings/images/${kind}`)).data,
};

export const categoryApi = {
  getAll: async (): Promise<Category[]> => (await api.get('/categories')).data,
  create: async (data: { name: string; icon?: string; translations?: Category['translations'] }): Promise<Category> => (await api.post('/categories', data)).data,
  update: async (id: string, data: { name: string; icon?: string; translations?: Category['translations'] }): Promise<Category> => (await api.put(`/categories/${id}`, data)).data,
  delete: async (id: string): Promise<void> => { await api.delete(`/categories/${id}`); },
  reorder: async (ids: string[]): Promise<Category[]> => (await api.put('/categories/order', { ids })).data,
};

export const notificationApi = {
  getAll: async (): Promise<Notification[]> => (await api.get('/notifications')).data,
  markRead: async (id: string): Promise<Notification> => (await api.patch(`/notifications/${id}/read`)).data,
  resolveClientUpdate: async (id: string, action: 'apply' | 'dismiss'): Promise<Notification> =>
    (await api.post(`/notifications/${id}/client-update`, { action })).data,
};

export const reviewApi = {
  getAll: async (): Promise<Review[]> => (await api.get('/reviews')).data,
  getByEmployee: async (employeeId: string): Promise<Review[]> => (await api.get(`/reviews/employee/${employeeId}`)).data,
  getById: async (id: string): Promise<Review> => (await api.get(`/reviews/${id}`)).data,
  create: async (data: CreateReviewDto): Promise<Review> => (await api.post('/reviews', data)).data,
  update: async (id: string, data: Partial<CreateReviewDto>): Promise<Review> => (await api.put(`/reviews/${id}`, data)).data,
  setHidden: async (id: string, hidden: boolean): Promise<Review> => (await api.patch(`/reviews/${id}`, { hidden })).data,
  delete: async (id: string): Promise<void> => { await api.delete(`/reviews/${id}`); },
};

// Підписка салону: стан, оформлення/зміна тарифу (Stripe Checkout) і кабінет Stripe.
export const billingApi = {
  get: async (): Promise<BillingInfo> => (await api.get('/billing')).data,
  checkout: async (plan: BillingPlan, interval: BillingInterval): Promise<{ url?: string; updated?: boolean; billing?: BillingInfo }> =>
    (await api.post('/billing/checkout', { plan, interval })).data,
  portal: async (): Promise<{ url: string }> => (await api.post('/billing/portal')).data,
};

// Баланс повідомлень (SMS/Viber клієнтам): стан, покупка через Stripe, типи сповіщень.
export const smsCreditsApi = {
  get: async (): Promise<SmsCreditsInfo> => (await api.get('/messaging-credits')).data,
  checkout: async (quantity: number): Promise<{ url: string }> =>
    (await api.post('/messaging-credits/checkout', { quantity })).data,
  setKinds: async (kinds: Record<SmsKind, boolean>): Promise<{ kinds: Record<SmsKind, boolean> }> =>
    (await api.put('/messaging-credits/kinds', { kinds })).data,
};

export default api;