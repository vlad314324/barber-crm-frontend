import axios from 'axios';
import { API_BASE_URL } from './index';

// Повністю окремий axios-інстанс від tenant `api` (src/api/index.ts) —
// той має tenant-інтерцептори (slug-префіксація, редірект на /login при 401),
// які тут не мають спрацьовувати. Платформна сесія живе в іншому ключі
// localStorage (`platformToken`, не `token`), щоб ніколи не перетинатися
// зі звичайним salon-логіном у тій самій вкладці.
const platformApi = axios.create({
  baseURL: `${API_BASE_URL}/platform`,
  headers: { 'Content-Type': 'application/json' },
});

platformApi.interceptors.request.use((config) => {
  const token = localStorage.getItem('platformToken');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Протермінований чи невалідний платформний токен (напр. 7-денний JWT
// вигас) інакше тихо провалював би кожен запит — вкладки показували б
// порожні списки, а адмін і далі виглядав би "залогіненим" (це поле
// читається з localStorage при завантаженні й не звіряється з бекендом).
platformApi.interceptors.response.use(
  (res) => res,
  (error) => {
    if (axios.isAxiosError(error) && error.response?.status === 401) {
      const isLoginRequest = error.config?.url?.includes('/auth/login');
      if (!isLoginRequest) {
        localStorage.removeItem('platformToken');
        localStorage.removeItem('platformAdmin');
        window.location.reload();
      }
    }
    return Promise.reject(error);
  }
);

export interface PlatformAdminAccount {
  id: string;
  name: string;
  email: string;
}

export interface PlatformAuthResponse {
  token: string;
  admin: PlatformAdminAccount;
}

export interface PlatformSalonComment {
  text: string;
  authorName: string;
  createdAt: string;
}

export type MessagingCountry = 'UA' | 'CZ' | 'PL' | 'DE' | 'OTHER';
export type MessagingKind = 'confirmation' | 'rescheduled' | 'cancelled' | 'reminder24' | 'reminder2h';

export interface PlatformSalonMessaging {
  enabled: boolean;
  country: MessagingCountry | null;
  credits: number; // баланс повідомлень (лише читання; змінюється через grantCredits)
  kinds: Record<MessagingKind, boolean>;
}

export interface PlatformCreditTx {
  id: string;
  type: 'purchase' | 'manual';
  credits: number;
  amount: number | null;
  currency: string | null;
  note: string | null;
  createdAt: string;
}

export interface PlatformSalonMessagingUsage {
  period: string;
  used: number;
  credits: number;
  history: { period: string; used: number }[];
  creditHistory: PlatformCreditTx[];
  viber: number;
  sms: number;
  failed: number;
  pending: number;
  // TurboSMS рахує в гривнях, BulkGate — в EUR.
  cost: { UAH: number; EUR: number };
  suggestedCountry: MessagingCountry;
}

export interface PlatformSalonReferral {
  partnerId: string;
  partnerName: string | null;
  code: string | null;
  percent: number;
  months: number | null;
  firstOnly: boolean;
  attributedAt: string | null;
  firstPaidAt: string | null;
}

// Збої надсилання клієнтам з нашого боку (GET /platform/message-health).
export type PartnerLinkEvent = 'tab_view' | 'register_click' | 'login_click' | 'app_click' | 'eet_test_click';
export interface PartnerLinkStats {
  partner: string;
  days: number;
  events: Record<PartnerLinkEvent, { total: number; salons: number }>;
}

export interface PlatformMessageHealth {
  hours: number;
  count: number;
  salons: number;
  last: { channel: 'email' | 'telegram'; detail: string; at: string } | null;
}

export interface PlatformSalon {
  id: string;
  name: string;
  slug: string;
  ownerEmail: string;
  ownerPhone?: string | null;
  referral?: PlatformSalonReferral | null;
  isActive: boolean;
  provisionedAt?: string;
  createdAt: string;
  subscriptionPaidAt?: string;
  subscriptionPeriodDays?: number;
  subscriptionExpiresAt?: string;
  // Тариф і стан підписки (Stripe або ручна оплата)
  plan?: 'solo' | 'studio' | null;
  billingInterval?: 'month' | 'half_year' | 'year' | null;
  trialEndsAt?: string | null;
  stripeStatus?: string | null;
  billingStatus?: 'trialing' | 'active' | 'past_due' | 'grace' | 'read_only';
  access?: 'full' | 'grace' | 'read_only';
  messaging: PlatformSalonMessaging;
  comments: PlatformSalonComment[];
  deactivatedAt?: string;
  deactivationReason?: string;
}

export interface PlatformSalonDailyTrend {
  date: string;
  visits: number;
  bookings: number;
}

export type BookingFunnelStep =
  | 'page_view'
  | 'master_selected'
  | 'service_selected'
  | 'slot_selected'
  | 'contacts_entered'
  | 'submit_success';

export interface PlatformFunnelStepStat {
  event: BookingFunnelStep;
  count: number;
  uniqueSessions: number;
}

export interface PlatformSourceStat {
  source: string;
  count: number;
}

export interface PlatformSalonFunnelAnalytics {
  days: number;
  totalVisits: number;
  uniqueVisitors: number;
  totalBookings: number;
  conversionRate: number;
  funnel: PlatformFunnelStepStat[];
  submitFailedCount: number;
  sourceBreakdown: PlatformSourceStat[];
  dailyTrend: PlatformSalonDailyTrend[];
}

export interface PlatformSalonUsageAnalytics {
  days: number;
  loginCount: number;
  activeDaysCount: number;
  totalActiveMinutes: number;
  avgSessionMinutes: number;
  hourHistogram: number[];
  totalBookings: number;
  bookingsBySource: { public: number; admin: number };
  bookingsByStatus: { Scheduled: number; Completed: number; Cancelled: number; 'No-show': number; Rescheduled?: number };
}

export interface PlatformSalonHealthSummary {
  id: string;
  name: string;
  slug: string;
  totalVisits: number;
  totalBookings: number;
  crmLogins: number;
  cancellationRate: number;
  healthScore: number | null;
  churnRisk: boolean;
}

export interface PlatformAnalyticsOverview {
  days: number;
  platformTotals: { totalVisits: number; totalBookings: number; crmLogins: number };
  salons: PlatformSalonHealthSummary[];
}

export type RetentionWeekOffset = '1' | '4' | '12';

export interface PlatformCohortRow {
  cohortWeekStart: string;
  salonCount: number;
  retention: Record<RetentionWeekOffset, number | null>;
}

export interface PlatformStartupMetrics {
  northStar: { weekStart: string; bookings: number }[];
  activation: { activatedCount: number; eligibleCount: number; rate: number | null };
  timeToFirstBooking: { medianDays: number | null; sampleSize: number };
  retention: Record<RetentionWeekOffset, number | null>;
  cohortTable: PlatformCohortRow[];
  churn: { churnedCount: number; everActiveCount: number; rate: number | null };
}

export interface PlatformAdminListItem {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  createdAt: string;
}

export interface PlatformInvitation {
  id: string;
  email: string;
  used: boolean;
  usedAt?: string;
  expiresAt: string;
  createdAt: string;
}

export interface CreatedInvitation {
  token: string;
  email: string;
  expiresAt: string;
  registrationUrl: string;
}

// ---------- Партнерська програма ----------
// Суми — у мінорних одиницях валюти (центи, гелери).
export interface PartnerTotal {
  currency: string;
  accrued: number;
  paid: number;
  owed: number;
}

export interface Partner {
  id: string;
  name: string;
  contact: string;
  code: string;
  commissionPercent: number;
  commissionMonths: number | null;
  commissionFirstOnly: boolean;
  isActive: boolean;
  createdAt: string;
  salonCount: number;
  totals: PartnerTotal[];
}

export interface PartnerInput {
  name?: string;
  contact?: string;
  code?: string;
  commissionPercent?: number;
  commissionMonths?: number | null;
  commissionFirstOnly?: boolean;
  isActive?: boolean;
}

export interface PartnerSalon {
  id: string;
  name: string;
  slug: string;
  ownerEmail: string;
  ownerPhone: string | null;
  createdAt: string;
  billingStatus?: PlatformSalon['billingStatus'];
  plan: 'solo' | 'studio' | null;
  percent: number;
  months: number | null;
  firstOnly: boolean;
  firstPaidAt: string | null;
}

export interface PartnerCommission {
  id: string;
  salonId: string;
  salonName: string;
  source: 'stripe' | 'manual';
  paidAt: string;
  baseAmount: number;
  currency: string;
  percent: number;
  amount: number;
  status: 'pending' | 'paid' | 'void';
}

export interface PartnerPayout {
  id: string;
  currency: string;
  amount: number;
  count: number;
  paidAt: string;
  note: string;
}

export interface PartnerComment {
  id: string;
  text: string;
  authorName: string;
  createdAt: string;
}

export interface PartnerDetail {
  partner: Partner;
  salons: PartnerSalon[];
  commissions: PartnerCommission[];
  payouts: PartnerPayout[];
  comments: PartnerComment[];
}

export const PAYMENT_CURRENCIES = ['CZK', 'PLN', 'EUR', 'UAH', 'USD', 'GBP'] as const;

export const platformAuthApi = {
  login: async (email: string, password: string): Promise<PlatformAuthResponse> =>
    (await platformApi.post('/auth/login', { email, password })).data,

  // secret — лише для bootstrap першого акаунту (коли акаунтів ще 0).
  // Коли вже є хоч один акаунт, бекенд вимагає авторизований запит замість
  // секрету — інтерцептор сам додасть Authorization, якщо він є в сховищі.
  createAdmin: async (data: { name: string; email: string; password: string }, secret?: string): Promise<PlatformAuthResponse> =>
    (await platformApi.post('/admins', data, secret ? { headers: { 'x-platform-secret': secret } } : undefined)).data,

  getPartnerLinkStats: async (days: number, partner = 'invoicek'): Promise<PartnerLinkStats> =>
    (await platformApi.get('/partner-links', { params: { partner, days } })).data,

  getMessageHealth: async (): Promise<PlatformMessageHealth> =>
    (await platformApi.get('/message-health')).data,

  getSalons: async (): Promise<PlatformSalon[]> =>
    (await platformApi.get('/salons')).data,

  getInvitations: async (): Promise<PlatformInvitation[]> =>
    (await platformApi.get('/invitations')).data,

  createInvitation: async (email: string): Promise<CreatedInvitation> =>
    (await platformApi.post('/invitations', { email })).data,

  updateSubscription: async (id: string, data: { paidAt: string; periodDays: number; plan?: 'solo' | 'studio'; amount?: number; currency?: string }): Promise<PlatformSalon> =>
    (await platformApi.put(`/salons/${id}/subscription`, data)).data,

  updateMessaging: async (id: string, data: Omit<PlatformSalonMessaging, 'credits'>): Promise<PlatformSalon> =>
    (await platformApi.put(`/salons/${id}/messaging`, data)).data,

  // Нарахувати (+) або списати (−) повідомлення вручну.
  grantCredits: async (id: string, credits: number, note?: string): Promise<PlatformSalon> =>
    (await platformApi.post(`/salons/${id}/messaging/credits`, { credits, note })).data,

  getSalonMessagingUsage: async (id: string): Promise<PlatformSalonMessagingUsage> =>
    (await platformApi.get(`/salons/${id}/messaging/usage`)).data,

  addComment: async (id: string, text: string): Promise<PlatformSalon> =>
    (await platformApi.post(`/salons/${id}/comments`, { text })).data,

  deactivateSalon: async (id: string, reason?: string): Promise<PlatformSalon> =>
    (await platformApi.post(`/salons/${id}/deactivate`, { reason })).data,

  reactivateSalon: async (id: string): Promise<PlatformSalon> =>
    (await platformApi.post(`/salons/${id}/reactivate`)).data,

  getAdmins: async (): Promise<PlatformAdminListItem[]> =>
    (await platformApi.get('/admins')).data,

  getSalonFunnelAnalytics: async (id: string, days = 30): Promise<PlatformSalonFunnelAnalytics> =>
    (await platformApi.get(`/salons/${id}/analytics/funnel`, { params: { days } })).data,

  getSalonUsageAnalytics: async (id: string, days = 30): Promise<PlatformSalonUsageAnalytics> =>
    (await platformApi.get(`/salons/${id}/analytics/usage`, { params: { days } })).data,

  getAnalyticsOverview: async (days = 30): Promise<PlatformAnalyticsOverview> =>
    (await platformApi.get('/analytics/overview', { params: { days } })).data,

  getStartupMetrics: async (weeks = 12): Promise<PlatformStartupMetrics> =>
    (await platformApi.get('/analytics/startup-metrics', { params: { weeks } })).data,

  getPartners: async (): Promise<Partner[]> =>
    (await platformApi.get('/partners')).data,
  createPartner: async (data: PartnerInput): Promise<Partner> =>
    (await platformApi.post('/partners', data)).data,
  updatePartner: async (id: string, data: PartnerInput): Promise<Partner> =>
    (await platformApi.put(`/partners/${id}`, data)).data,
  getPartner: async (id: string): Promise<PartnerDetail> =>
    (await platformApi.get(`/partners/${id}`)).data,
  markPartnerPaid: async (id: string, currency: string, note?: string): Promise<PartnerPayout> =>
    (await platformApi.post(`/partners/${id}/payouts`, { currency, note })).data,
  // Лише без нарахувань і виплат (інакше 409 PARTNER_HAS_HISTORY).
  deletePartner: async (id: string): Promise<{ deleted: boolean; detachedSalons: number }> =>
    (await platformApi.delete(`/partners/${id}`)).data,
  // Нотатки партнера; обидва повертають оновлений список (новіші зверху).
  addPartnerComment: async (id: string, text: string): Promise<PartnerComment[]> =>
    (await platformApi.post(`/partners/${id}/comments`, { text })).data,
  deletePartnerComment: async (id: string, commentId: string): Promise<PartnerComment[]> =>
    (await platformApi.delete(`/partners/${id}/comments/${commentId}`)).data,
  voidPartnerCommission: async (commissionId: string): Promise<void> => {
    await platformApi.post(`/partners/commissions/${commissionId}/void`);
  },
  // partnerId null — прибрати партнера в салону.
  setSalonReferral: async (salonId: string, data: { partnerId: string | null; percent?: number; months?: number | null; firstOnly?: boolean }): Promise<PlatformSalon> =>
    (await platformApi.put(`/salons/${salonId}/referral`, data)).data,
};

export default platformApi;
