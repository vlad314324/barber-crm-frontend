import { useState } from 'react';
import { Bell, Mail, Send, MessageSquare, Clock } from 'lucide-react';
import type { Appointment, AppointmentDelivery, DeliveryChannel, DeliveryKind, DeliveryStatus as Status } from '../../api/types';
import { useLocale } from '../../i18n/LocaleContext';
import Modal from '../Modal';

// Що надіслано клієнту по запису: іконка в таблиці «Історія записів»
// (крапка — загальний стан) і вікно з деталями за видами й каналами.

const KIND_ORDER: DeliveryKind[] = ['confirmation', 'rescheduled', 'reminder24', 'reminder2h', 'cancelled'];
const CHANNEL_ORDER: DeliveryChannel[] = ['email', 'telegram', 'sms'];
const CHANNEL_ICON = { email: Mail, telegram: Send, sms: MessageSquare } as const;

type Tone = 'good' | 'neutral' | 'bad';
const toneOf = (status: Status): Tone => {
  if (status === 'delivered' || status === 'opened') return 'good';
  if (status === 'sent' || status === 'deferred' || status === 'skipped') return 'neutral';
  return 'bad';
};
const BADGE: Record<Tone, string> = { good: 'badge-success', neutral: 'badge-muted', bad: 'badge-danger' };
const DOT: Record<Tone, string> = { good: 'bg-brand', neutral: 'bg-ink-muted', bad: 'bg-red-500' };

// Чи чекати ще нагадування за 24 год: запис «Заплановано» в майбутньому,
// зроблений щонайменше за 30 год до візиту (те саме правило, що на сервері,
// config/reminderJob.js). Час приблизний, без поясу салону.
const REMINDER24_MIN_LEAD_MS = 30 * 60 * 60 * 1000;
const expectsReminder24 = (a: Appointment) => {
  if (a.status !== 'Scheduled') return false;
  const day = String(a.date).slice(0, 10);
  const start = new Date(`${day}T${a.startTime || '00:00'}:00`).getTime();
  if (start <= Date.now()) return false;
  return !a.createdAt || start - new Date(a.createdAt).getTime() >= REMINDER24_MIN_LEAD_MS;
};

const groupByKind = (list: AppointmentDelivery[]) => {
  const byKind = new Map<DeliveryKind, AppointmentDelivery[]>();
  for (const d of list) byKind.set(d.kind, [...(byKind.get(d.kind) || []), d]);
  for (const items of byKind.values()) items.sort((a, b) => CHANNEL_ORDER.indexOf(a.channel) - CHANNEL_ORDER.indexOf(b.channel));
  return byKind;
};

// Загальний стан для крапки: є помилка → червона; усе дійшло → зелена; інакше
// сіра. «Не надсилалось» (наприклад, SMS без балансу) на крапку не впливає.
const overallTone = (list: AppointmentDelivery[]): Tone => {
  const tones = list.filter((d) => d.status !== 'skipped').map((d) => toneOf(d.status));
  if (tones.includes('bad')) return 'bad';
  if (tones.length && tones.every((x) => x === 'good')) return 'good';
  return 'neutral';
};

export default function DeliveryStatus({ appointment }: { appointment: Appointment }) {
  const { t, lang } = useLocale();
  const [open, setOpen] = useState(false);
  const list = appointment.deliveries || [];
  const upcoming = expectsReminder24(appointment);

  if (!list.length && !upcoming) return <span className="text-sm text-ink-muted">—</span>;

  const byKind = groupByKind(list);
  const kinds = KIND_ORDER.filter((k) => byKind.has(k) || (k === 'reminder24' && upcoming));
  const tone = overallTone(list);

  const reasonText = (reason: string) => {
    if (!reason) return '';
    const key = `deliveries.reason_${reason}`;
    const label = t(key);
    return label === key ? reason : label;
  };
  const locale = lang === 'uk' ? 'uk-UA' : 'en-GB';
  const when = (at: string) => new Date(at).toLocaleString(locale, { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  const services = (appointment.services || []).map((s) => (typeof s === 'object' ? s.name : s)).join(', ');
  const subtitle = `${new Date(appointment.date).toLocaleDateString(locale)} · ${appointment.startTime}${services ? ` · ${services}` : ''}`;

  return (
    <>
      <button
        type="button"
        onClick={(e) => { e.stopPropagation(); setOpen(true); }}
        title={t('deliveries.title')}
        aria-label={t('deliveries.title')}
        className="relative inline-flex items-center justify-center w-9 h-9 rounded-lg border border-line text-ink-muted hover:text-brand hover:border-brand transition-colors"
      >
        <Bell size={16} />
        {list.length > 0 && (
          <span className={`absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full ring-2 ring-surface ${DOT[tone]}`} />
        )}
      </button>

      {/* Клік усередині вікна не повинен відкривати запис (рядок таблиці клікабельний). */}
      <div onClick={(e) => e.stopPropagation()} className="contents">
        <Modal isOpen={open} onClose={() => setOpen(false)} title={t('deliveries.title')} subtitle={subtitle}>
          <div className="space-y-3">
            {kinds.map((kind) => {
              const items = byKind.get(kind) || [];
              return (
                <div key={kind} className={`rounded-xl border p-4 ${items.length ? 'border-line' : 'border-dashed border-line'}`}>
                  <div className="text-sm font-semibold text-ink mb-2">{t(`deliveries.kind_${kind}`)}</div>
                  {items.length === 0 ? (
                    <div className="flex items-center gap-2 text-sm text-ink-muted">
                      <Clock size={15} className="flex-shrink-0" />
                      {t('deliveries.pendingHint')}
                    </div>
                  ) : (
                    <ul className="space-y-2.5">
                      {items.map((d) => {
                        const Icon = CHANNEL_ICON[d.channel] || MessageSquare;
                        const reason = reasonText(d.reason);
                        return (
                          <li key={d.channel} className="flex items-start gap-3">
                            <span className="mt-0.5 inline-flex items-center justify-center w-8 h-8 rounded-lg bg-canvas-soft text-ink-muted flex-shrink-0">
                              <Icon size={15} />
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm text-ink">{t(`deliveries.channel_${d.channel}`)}</span>
                                <span className={`badge ${BADGE[toneOf(d.status)]}`}>{t(`deliveries.status_${d.status}`)}</span>
                              </div>
                              <div className="text-xs text-ink-muted mt-0.5">
                                {when(d.at)}{reason && <> · {reason}</>}
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              );
            })}
            <div className="text-xs text-ink-muted space-y-1 pt-1">
              <div><span className="font-medium text-ink">{t('deliveries.status_sent')}</span> — {t('deliveries.legendSent')}</div>
              <div><span className="font-medium text-ink">{t('deliveries.status_delivered')}</span> — {t('deliveries.legendDelivered')}</div>
              <div><span className="font-medium text-ink">{t('deliveries.status_opened')}</span> — {t('deliveries.legendOpened')}</div>
            </div>
          </div>
        </Modal>
      </div>
    </>
  );
}
