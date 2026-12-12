import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { CalendarDays, X } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import api from '../../api';
import { axisTick, tooltipProps, BRAND, GRID_STROKE, OTHER_COLOR, compactNumber } from '../charts/chartTheme';
import { useLocale } from '../../i18n/LocaleContext';
import { formatPrice } from '../../utils/money';

// cost/profit/empPerformance — лише в адмінській відповіді.
interface MonthDay { date: string; appointments: number; amount: number; cost?: number; profit?: number; }
interface MonthService { name: string; serviceId?: string | null; count: number; revenue: number; }
interface MonthMaster { employeeId: string; name: string; appointments: number; revenue: number; profit?: number; }
interface MonthData {
  month: string;
  totals: { revenue: number; appointments: number; avgCheck: number; cost?: number; profit?: number };
  days: MonthDay[];
  servicePerformance: MonthService[];
  empPerformance?: MonthMaster[];
}

interface Props {
  ym: string;            // YYYY-MM
  isAdmin: boolean;
  currency: string;
  onClose: () => void;
  employeeId?: string;   // лише цей майстер (сторінка майстра)
}

// Розбивка місяця по днях — відкривається кліком на стовпчик «Виручка за
// 12 місяців». Клік на день веде в календар записів цього дня.
const MonthBreakdown = ({ ym, isAdmin, currency, onClose, employeeId }: Props) => {
  const { t, lang } = useLocale();
  const navigate = useNavigate();
  const locale = lang === 'en' ? 'en-US' : 'uk-UA';
  const [data, setData] = useState<MonthData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setError(false);
    api.get<MonthData>('/analytics/month', { params: { month: ym, ...(employeeId ? { employeeId } : {}) } })
      .then(r => { if (!cancelled) setData(r.data); })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [ym, employeeId]);

  const [y, m] = ym.split('-').map(Number);
  const rawTitle = new Date(Date.UTC(y, m - 1, 1))
    .toLocaleDateString(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const title = rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1);
  const hasProfit = isAdmin && typeof data?.totals.profit === 'number';

  const dayLabel = (iso: string) =>
    new Date(`${iso}T00:00:00Z`).toLocaleDateString(locale, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  const openDay = (index: unknown) => {
    const day = data?.days[Number(index)];
    if (day) navigate(`/appointments?date=${day.date}`);
  };

  return (
    <div className="ds-card p-6">
      <div className="flex items-start justify-between gap-3 mb-4">
        <div>
          <h3 className="text-base font-semibold text-ink flex items-center gap-2">
            <CalendarDays size={18} className="text-brand" /> {t('reports.monthTitle', { month: title })}
          </h3>
          <p className="text-xs text-ink-muted mt-0.5">{t('reports.monthSub')}</p>
        </div>
        <button type="button" onClick={onClose} aria-label={t('common.close')}
          className="p-1.5 rounded-xs text-ink-muted hover:text-ink hover:bg-canvas-soft">
          <X size={18} />
        </button>
      </div>

      {error ? (
        <p className="py-8 text-sm text-center text-ink-muted">{t('reports.monthError')}</p>
      ) : !data ? (
        <p className="py-8 text-sm text-center text-ink-muted">{t('common.loading')}</p>
      ) : (
        <div className="space-y-6">
          <div className={`grid grid-cols-2 gap-3 ${hasProfit ? 'lg:grid-cols-4' : 'lg:grid-cols-3'}`}>
            {[
              { label: t('reports.tableRevenue'), value: formatPrice(data.totals.revenue, currency) },
              ...(hasProfit ? [{ label: t('reports.tableProfit'), value: formatPrice(data.totals.profit ?? 0, currency) }] : []),
              { label: t('reports.tableAppointments'), value: String(data.totals.appointments) },
              { label: t('reports.avgCheck'), value: formatPrice(data.totals.avgCheck, currency) },
            ].map(c => (
              <div key={c.label} className="rounded-sm bg-canvas-soft px-4 py-3">
                <p className="text-xs text-ink-muted font-semibold uppercase tracking-wide">{c.label}</p>
                <p className="text-xl font-bold text-ink tracking-tight mt-0.5">{c.value}</p>
              </div>
            ))}
          </div>

          {data.totals.appointments === 0 ? (
            <p className="py-6 text-sm text-center text-ink-muted">{t('reports.monthEmpty')}</p>
          ) : (
            <>
              <div style={{ width: '100%', height: 220, cursor: 'pointer' }}>
                <ResponsiveContainer>
                  <BarChart
                    data={data.days.map(d => ({
                      ...d,
                      day: Number(d.date.slice(8, 10)),
                      profitBar: Math.max(0, d.profit ?? 0),
                      costBar: Math.min(d.cost ?? 0, d.amount),
                    }))}
                    margin={{ left: -8, right: 4, top: 8, bottom: 0 }}
                    onClick={(state) => openDay(state?.activeTooltipIndex)}>
                    <CartesianGrid vertical={false} stroke={GRID_STROKE} />
                    <XAxis dataKey="day" tick={axisTick} tickLine={false} axisLine={{ stroke: GRID_STROKE }} interval="preserveStartEnd" />
                    <YAxis tick={axisTick} axisLine={false} tickLine={false} width={56}
                      tickFormatter={(v: number) => compactNumber(v, locale)} />
                    <Tooltip {...tooltipProps} content={({ active, payload }) => {
                      const row = payload?.[0]?.payload as MonthDay | undefined;
                      if (!active || !row) return null;
                      return (
                        <div className="rounded-sm border border-line bg-surface px-3 py-2 text-xs shadow-md">
                          <p className="font-semibold text-ink mb-1">{dayLabel(row.date)}</p>
                          <p className="text-ink-secondary">{t('reports.tableAppointments')}: <span className="font-semibold text-ink">{row.appointments}</span></p>
                          <p className="text-ink-secondary">{t('reports.tableRevenue')}: <span className="font-semibold text-ink">{formatPrice(row.amount, currency)}</span></p>
                          {hasProfit && <>
                            <p className="text-ink-secondary">{t('reports.tableCost')}: <span className="font-semibold text-ink">{formatPrice(row.cost ?? 0, currency)}</span></p>
                            <p className="text-ink-secondary">{t('reports.tableProfit')}: <span className="font-semibold text-brand-dark">{formatPrice(row.profit ?? 0, currency)}</span></p>
                          </>}
                          <p className="text-ink-muted mt-1">{t('reports.monthOpenDay')}</p>
                        </div>
                      );
                    }} />
                    {hasProfit ? (
                      <>
                        <Bar dataKey="costBar" stackId="d" fill={OTHER_COLOR} maxBarSize={28} isAnimationActive={false} />
                        <Bar dataKey="profitBar" stackId="d" fill={BRAND} radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={false} />
                      </>
                    ) : (
                      <Bar dataKey="amount" fill={BRAND} radius={[3, 3, 0, 0]} maxBarSize={28} isAnimationActive={false} />
                    )}
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className={`grid grid-cols-1 gap-6 ${data.empPerformance ? 'lg:grid-cols-2' : ''}`}>
                <div>
                  <p className="text-xs font-semibold text-ink-muted uppercase tracking-wide mb-2">{t('reports.popularServicesTitle')}</p>
                  <ul className="divide-y divide-line">
                    {data.servicePerformance.map(s => (
                      <li key={s.name} className="flex items-center justify-between gap-3 py-2 text-sm">
                        {isAdmin && s.serviceId ? (
                          <Link to={`/services?serviceId=${s.serviceId}`} className="text-ink hover:text-brand truncate">{s.name}</Link>
                        ) : (
                          <span className="text-ink truncate">{s.name}</span>
                        )}
                        <span className="text-ink-muted tabular-nums whitespace-nowrap">
                          {s.count} · <span className="font-medium text-brand-dark">{formatPrice(s.revenue, currency)}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
                {data.empPerformance && (
                  <div>
                    <p className="text-xs font-semibold text-ink-muted uppercase tracking-wide mb-2">{t('reports.employeePerformanceTitle')}</p>
                    <ul className="divide-y divide-line">
                      {data.empPerformance.map(e => (
                        <li key={e.employeeId} className="flex items-center justify-between gap-3 py-2 text-sm">
                          <Link to={`/employees/${e.employeeId}`} className="text-ink hover:text-brand truncate">{e.name}</Link>
                          <span className="text-ink-muted tabular-nums whitespace-nowrap">
                            {e.appointments} · <span className="font-medium text-brand-dark">{formatPrice(e.revenue, currency)}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default MonthBreakdown;
