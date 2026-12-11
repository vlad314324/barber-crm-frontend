import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import api from '../../api';
import Modal from '../Modal';
import { useLocale } from '../../i18n/LocaleContext';
import { formatPrice } from '../../utils/money';

export type AppointmentStatus = 'Scheduled' | 'Completed' | 'Cancelled' | 'No-show' | 'Rescheduled';

interface StatusRow {
  _id: string;
  date: string;
  startTime: string;
  totalPrice: number;
  client: { _id: string; name: string } | null;
  employee: { _id: string; name: string } | null;
  services: string[];
}
interface StatusData {
  status: AppointmentStatus;
  total: number;
  appointments: StatusRow[];
  topClients: { clientId: string; name: string; count: number }[];
}

interface Props {
  status: AppointmentStatus | null;
  isAdmin: boolean;
  currency: string;
  onClose: () => void;
}

// Записи одного статусу (клік на «Статуси записів» у Reports): хто з
// клієнтів скасовує/не приходить найчастіше і самі записи з переходом
// у запис, профіль клієнта та (адміну) сторінку майстра.
const StatusAppointments = ({ status, isAdmin, currency, onClose }: Props) => {
  const { t, lang } = useLocale();
  const locale = lang === 'en' ? 'en-US' : 'uk-UA';
  const [data, setData] = useState<StatusData | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!status) return;
    let cancelled = false;
    setData(null);
    setError(false);
    api.get<StatusData>('/analytics/status', { params: { status } })
      .then(r => { if (!cancelled) setData(r.data); })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [status]);

  const dateLabel = (iso: string) =>
    new Date(iso).toLocaleDateString(locale, { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'UTC' });

  return (
    <Modal isOpen={!!status} onClose={onClose} size="lg"
      title={status ? t('reports.statusListTitle', { status: t(`statuses.${status}`) }) : ''}
      subtitle={data ? t('reports.statusListSub', { total: data.total, shown: data.appointments.length }) : undefined}>
      {error ? (
        <p className="py-8 text-sm text-center text-ink-muted">{t('reports.statusListError')}</p>
      ) : !data ? (
        <p className="py-8 text-sm text-center text-ink-muted">{t('common.loading')}</p>
      ) : data.total === 0 ? (
        <p className="py-8 text-sm text-center text-ink-muted">{t('common.noData')}</p>
      ) : (
        <div className="space-y-5">
          {data.topClients.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-ink-muted uppercase tracking-wide mb-2">{t('reports.statusTopClients')}</p>
              <div className="flex flex-wrap gap-2">
                {data.topClients.map(c => (
                  <Link key={c.clientId} to={`/clients/${c.clientId}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-sm text-ink hover:border-brand hover:text-brand">
                    {c.name} <span className="text-ink-muted tabular-nums">×{c.count}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="table-head">
                <tr>
                  <th className="pl-0 pr-3 py-2 text-left font-medium">{t('reports.statusColDate')}</th>
                  <th className="px-3 py-2 text-left font-medium">{t('reports.tableClient')}</th>
                  <th className="px-3 py-2 text-left font-medium">{t('reports.tableMaster')}</th>
                  <th className="pl-3 pr-0 py-2 text-right font-medium">{t('reports.statusColPrice')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.appointments.map(a => (
                  <tr key={a._id} className="hover:bg-canvas-soft transition-colors">
                    <td className="pl-0 pr-3 py-2.5 text-sm whitespace-nowrap">
                      <Link to={`/appointments?appointmentId=${a._id}`} className="text-ink hover:text-brand">
                        {dateLabel(a.date)} <span className="text-ink-muted">{a.startTime}</span>
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 text-sm">
                      {a.client
                        ? <Link to={`/clients/${a.client._id}`} className="text-ink hover:text-brand">{a.client.name}</Link>
                        : <span className="text-ink-muted">—</span>}
                      {a.services.length > 0 && <p className="text-xs text-ink-muted truncate max-w-[16rem]">{a.services.join(', ')}</p>}
                    </td>
                    <td className="px-3 py-2.5 text-sm text-ink-secondary">
                      {a.employee && isAdmin
                        ? <Link to={`/employees/${a.employee._id}`} className="hover:text-brand">{a.employee.name}</Link>
                        : a.employee?.name || '—'}
                    </td>
                    <td className="pl-3 pr-0 py-2.5 text-sm text-right whitespace-nowrap text-ink-secondary">{formatPrice(a.totalPrice, currency)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  );
};

export default StatusAppointments;
