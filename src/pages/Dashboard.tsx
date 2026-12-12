import { useState, useEffect } from 'react';
import { Calendar, Users, Clock, Banknote, TrendingUp, Scissors, Cake } from 'lucide-react';
import { Link } from 'react-router';
import MetricCard from '../components/dashboard/MetricCard';
import UpcomingBirthdays from '../components/clients/UpcomingBirthdays';
import { appointmentApi, clientApi } from '../api';
import { Appointment, Client } from '../api/types';
import { useLocale } from '../i18n/LocaleContext';
import { useShopCurrency } from '../context/SettingsContext';
import { formatPrice } from '../utils/money';

const localYmd = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const ROW_LINK = 'transition-colors hover:bg-canvas-soft focus-visible:outline-none focus-visible:bg-canvas-soft focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand';

const Dashboard = () => {
  const { t } = useLocale();
  const currency = useShopCurrency();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [birthdayCount, setBirthdayCount] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAll = async () => {
      try {
        const [appts, cls] = await Promise.all([
          appointmentApi.getAll(),
          clientApi.getAll(),
        ]);
        setAppointments(appts);
        setClients(cls);
      } catch (err) {
        console.error('Dashboard fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  // Дата запису — UTC-північ календарного дня салону, тож її YYYY-MM-DD
  // беремо з toISOString(), а «сьогодні» — з локального часу браузера
  // (toISOString() тут давав би вчорашній день з 00:00 до 01:00 у Празі).
  const today = localYmd(new Date());

  const todayAppointments = appointments.filter(a =>
    new Date(a.date).toISOString().split('T')[0] === today
  );

  const todayRevenue = todayAppointments
    .filter(a => a.status === 'Completed')
    .reduce((sum, a) => sum + a.totalPrice, 0);

  const avgDuration = appointments.length > 0
    ? Math.round(appointments.reduce((sum, a) => sum + a.totalDuration, 0) / appointments.length)
    : 0;

  // Рахуємо за id послуги (щоб рядок вів на саму послугу і дві однакові
  // назви не зливались); старі записи з послугою-рядком — за назвою, без посилання.
  const serviceCount = new Map<string, { id?: string; name: string; count: number }>();
  appointments.forEach(a => {
    a.services.forEach(s => {
      const id = typeof s === 'object' && s ? s._id : undefined;
      const name = typeof s === 'object' && s ? s.name : String(s);
      const key = id || `name:${name}`;
      const row = serviceCount.get(key) || { id, name, count: 0 };
      row.count += 1;
      serviceCount.set(key, row);
    });
  });
  const topServices = [...serviceCount.values()].sort((a, b) => b.count - a.count).slice(0, 5);
  const maxCount = topServices[0]?.count || 1;

  const recentClients = [...clients].slice(0, 5);

  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return localYmd(d);
  });

  const revenueByDay = last7Days.map(day => ({
    ymd: day,
    day: new Date(`${day}T12:00:00`).toLocaleDateString('uk-UA', { weekday: 'short' }),
    revenue: appointments
      .filter(a => new Date(a.date).toISOString().split('T')[0] === day && a.status === 'Completed')
      .reduce((sum, a) => sum + a.totalPrice, 0),
  }));

  const maxRev = Math.max(...revenueByDay.map(x => x.revenue), 1);

  const metrics = [
    { title: t('dashboard.metricTodayAppointments'), value: loading ? '...' : String(todayAppointments.length), icon: <Calendar size={22} /> },
    { title: t('dashboard.metricTotalClients'), value: loading ? '...' : String(clients.length), icon: <Users size={22} /> },
    { title: t('dashboard.metricAvgServiceTime'), value: loading ? '...' : `${avgDuration}m`, icon: <Clock size={22} /> },
    { title: t('dashboard.metricTodayRevenue'), value: loading ? '...' : formatPrice(todayRevenue, currency), icon: <Banknote size={22} /> },
  ];

  const statusLabel = (status: string) => t(`statuses.${status}`);
  const statusBadgeClass = (status: string) =>
    status === 'Completed' ? 'badge-success' :
    status === 'Cancelled' ? 'badge-warning' :
    status === 'No-show' ? 'badge-danger' :
    status === 'Rescheduled' ? 'badge-info' :
    'badge-neutral';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-ink tracking-tight">{t('dashboard.title')}</h1>
        <p className="text-ink-secondary">{t('dashboard.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {metrics.map((m, i) => (
          <MetricCard key={i} title={m.title} value={m.value} icon={m.icon} />
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 ds-card overflow-hidden">
          <div className="ds-card-header">
            <div className="flex items-center">
              <Calendar size={18} className="mr-2 text-brand" />
              <h3 className="text-base font-semibold text-ink">{t('dashboard.todayAppointments')}</h3>
            </div>
            <Link to="/appointments" className="text-sm text-brand hover:text-brand-dark font-medium flex-shrink-0">
              {t('dashboard.viewAllAppointments')}
            </Link>
          </div>
          <div className="divide-y divide-line">
            {loading ? (
              <p className="px-5 py-6 text-sm text-center text-ink-muted">{t('common.loading')}</p>
            ) : todayAppointments.length === 0 ? (
              <p className="px-5 py-6 text-sm text-center text-ink-muted">{t('dashboard.noAppointmentsToday')}</p>
            ) : todayAppointments.slice(0, 6).map(a => (
              <Link key={a._id} to={`/appointments?appointmentId=${a._id}`}
                className={`group px-5 py-3 flex items-center justify-between ${ROW_LINK}`}>
                <div className="flex items-center gap-3">
                  <div className="text-sm font-medium text-ink-muted w-12">{a.startTime}</div>
                  <div>
                    <p className="text-sm font-medium text-ink group-hover:text-brand">{a.client?.name || t('dashboard.client')}</p>
                    <p className="text-xs text-ink-muted">{a.employee?.name || t('dashboard.barber')}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-ink-secondary">{formatPrice(a.totalPrice, currency)}</span>
                  <span className={`badge ${statusBadgeClass(a.status)}`}>{statusLabel(a.status)}</span>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="ds-card overflow-hidden">
          <div className="ds-card-header">
            <div className="flex items-center">
              <Users size={18} className="mr-2 text-brand" />
              <h3 className="text-base font-semibold text-ink">{t('dashboard.recentClients')}</h3>
            </div>
            <Link to="/clients" className="text-sm text-brand hover:text-brand-dark font-medium flex-shrink-0">
              {t('dashboard.viewAllClients')}
            </Link>
          </div>
          <div className="divide-y divide-line">
            {loading ? (
              <p className="px-5 py-6 text-sm text-center text-ink-muted">{t('common.loading')}</p>
            ) : recentClients.length === 0 ? (
              <p className="px-5 py-6 text-sm text-center text-ink-muted">{t('dashboard.noClients')}</p>
            ) : recentClients.map(c => (
              <Link key={c._id} to={`/clients/${c._id}`} className={`group px-5 py-3 flex items-center gap-3 ${ROW_LINK}`}>
                <img
                  className="h-8 w-8 rounded-full ring-1 ring-line"
                  src={`https://ui-avatars.com/api/?name=${encodeURIComponent(c.name)}&background=random&size=64`}
                  alt={c.name}
                />
                <div>
                  <p className="text-sm font-medium text-ink group-hover:text-brand">{c.name}</p>
                  <p className="text-xs text-ink-muted">{c.visits || 0} {t('dashboard.visits')}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* Блок ховається, коли в найближчі 90 днів немає жодного дня
          народження, і з'являється знову, щойно такий з'явиться. */}
      <div className={`ds-card overflow-hidden ${birthdayCount === 0 ? 'hidden' : ''}`}>
        <div className="ds-card-header">
          <div className="flex items-center">
            <Cake size={18} className="mr-2 text-brand" />
            <h3 className="text-base font-semibold text-ink">{t('birthdays.title')}</h3>
          </div>
          <Link to="/clients?birthdays=1" className="text-sm font-medium text-brand hover:text-brand-dark">{t('birthdays.showAll')}</Link>
        </div>
        <div className="px-5 py-1">
          <UpcomingBirthdays initialDays={90} limit={5} onLoaded={setBirthdayCount} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="ds-card overflow-hidden flex flex-col">
          <div className="ds-card-header">
            <div className="flex items-center">
              <TrendingUp size={18} className="mr-2 text-brand" />
              <h3 className="text-base font-semibold text-ink">{t('dashboard.revenue7Days')}</h3>
            </div>
          </div>
          {/* Графік заповнює картку (вона тягнеться до висоти сусідньої) і
              стоїть на її низу; стовпчик і сума над ним позиціонуються
              абсолютно в межах своєї колонки, тож нічого не вилазить угору. */}
          <div className="p-5 flex-1 flex flex-col">
            {loading ? (
              <p className="text-sm text-center text-ink-muted py-4">{t('common.loading')}</p>
            ) : (
              <div className="flex-1 min-h-[180px] flex gap-2">
                {revenueByDay.map(d => {
                  const pct = d.revenue > 0 ? Math.max((d.revenue / maxRev) * 80, 3) : 0;
                  return (
                    <Link key={d.ymd} to={`/appointments?date=${d.ymd}`}
                      className="group flex-1 flex flex-col items-center gap-1.5 rounded-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                      <div className="relative flex-1 w-full">
                        <span className="absolute inset-x-0 text-center text-xs text-ink-muted whitespace-nowrap"
                          style={{ bottom: `calc(${pct}% + 4px)` }}>
                          {formatPrice(d.revenue, currency)}
                        </span>
                        <div
                          className="absolute inset-x-0 bottom-0 bg-brand rounded-t transition-all group-hover:bg-brand-dark"
                          style={{ height: d.revenue > 0 ? `${pct}%` : '3px' }}
                        />
                      </div>
                      <span className="text-xs text-ink-muted group-hover:text-brand">{d.day}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="ds-card overflow-hidden">
          <div className="ds-card-header">
            <div className="flex items-center">
              <Scissors size={18} className="mr-2 text-brand" />
              <h3 className="text-base font-semibold text-ink">{t('dashboard.popularServices')}</h3>
            </div>
          </div>
          <div className="p-5 space-y-1">
            {loading ? (
              <p className="text-sm text-center text-ink-muted py-4">{t('common.loading')}</p>
            ) : topServices.length === 0 ? (
              <p className="text-sm text-center text-ink-muted py-4">{t('common.noData')}</p>
            ) : topServices.map(s => {
              const body = (
                <>
                  <div className="flex justify-between mb-1">
                    <span className="text-sm font-medium text-ink-secondary group-hover:text-brand">{s.name}</span>
                    <span className="text-sm text-ink-muted">{s.count}</span>
                  </div>
                  <div className="w-full bg-canvas-soft rounded-full h-2">
                    <div
                      className="bg-brand h-2 rounded-full"
                      style={{ width: `${(s.count / maxCount) * 100}%` }}
                    />
                  </div>
                </>
              );
              return s.id ? (
                <Link key={s.id} to={`/services?serviceId=${s.id}`}
                  className="group block -mx-2 px-2 py-1 rounded-xs hover:bg-canvas-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand">
                  {body}
                </Link>
              ) : (
                <div key={`name:${s.name}`} className="py-1">{body}</div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;