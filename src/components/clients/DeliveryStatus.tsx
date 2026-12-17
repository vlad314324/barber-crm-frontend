import { Mail, Send, MessageSquare } from 'lucide-react';
import type { Appointment, AppointmentDelivery, DeliveryChannel, DeliveryKind, DeliveryStatus as Status } from '../../api/types';
import { useLocale } from '../../i18n/LocaleContext';

// Що надіслано клієнту по запису: вид (підтвердження, нагадування…) →
// чипи каналів з кольором результату. Наведення показує причину й час.

const KIND_ORDER: DeliveryKind[] = ['confirmation', 'rescheduled', 'reminder24', 'reminder2h', 'cancelled'];
const CHANNEL_ORDER: DeliveryChannel[] = ['email', 'telegram', 'sms'];

const CHANNEL_ICON = { email: Mail, telegram: Send, sms: MessageSquare } as const;

const tone = (status: Status) => {
  if (status === 'delivered' || status === 'opened') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'sent' || status === 'deferred' || status === 'skipped') return 'bg-canvas-soft text-ink-muted border-line';
  return 'bg-red-50 text-red-700 border-red-200';
};

const isUpcomingScheduled = (a: Appointment) => {
  if (a.status !== 'Scheduled') return false;
  const day = String(a.date).slice(0, 10);
  // Приблизно (без поясу салону) — лише щоб показати «ще не час».
  return new Date(`${day}T${a.startTime || '00:00'}:00`).getTime() > Date.now();
};

export default function DeliveryStatus({ appointment }: { appointment: Appointment }) {
  const { t, lang } = useLocale();
  const list = appointment.deliveries || [];
  const upcoming = isUpcomingScheduled(appointment);
  const byKind = new Map<DeliveryKind, AppointmentDelivery[]>();
  for (const d of list) byKind.set(d.kind, [...(byKind.get(d.kind) || []), d]);

  const rows = KIND_ORDER.filter((k) => byKind.has(k) || (k === 'reminder24' && upcoming));
  if (!rows.length) return null;

  const reasonText = (reason: string) => {
    if (!reason) return '';
    const key = `deliveries.reason_${reason}`;
    const label = t(key);
    return ` — ${label === key ? reason : label}`;
  };
  const when = (at: string) => new Date(at).toLocaleString(lang === 'uk' ? 'uk-UA' : 'en-GB', {
    day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit',
  });

  return (
    <div className="mt-1.5 space-y-1" onClick={(e) => e.stopPropagation()}>
      {rows.map((kind) => {
        const items = (byKind.get(kind) || [])
          .slice()
          .sort((a, b) => CHANNEL_ORDER.indexOf(a.channel) - CHANNEL_ORDER.indexOf(b.channel));
        return (
          <div key={kind} className="flex items-center gap-1.5 flex-wrap text-xs">
            <span className="text-ink-muted min-w-[5.5rem]">{t(`deliveries.kind_${kind}`)}</span>
            {items.length === 0 && (
              <span className="px-1.5 py-0.5 rounded border border-dashed border-line text-ink-muted">{t('deliveries.pending')}</span>
            )}
            {items.map((d) => {
              const Icon = CHANNEL_ICON[d.channel] || MessageSquare;
              const channel = t(`deliveries.channel_${d.channel}`);
              const status = t(`deliveries.status_${d.status}`);
              return (
                <span
                  key={d.channel}
                  title={t('deliveries.hint', { channel, status, reason: reasonText(d.reason), when: when(d.at) })}
                  className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border ${tone(d.status)}`}
                >
                  <Icon size={12} aria-label={channel} />
                  {status}
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
