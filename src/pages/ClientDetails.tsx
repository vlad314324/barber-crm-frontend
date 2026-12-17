import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router';
import {
  User, Calendar, Phone, Mail, Clock,
  ArrowLeft, Edit, Trash2, MessageSquare, Send, Instagram, Cake } from 'lucide-react';
import { clientApi } from '../api';
import api from '../api';
import { Client, Appointment, ClientNote } from '../api/types';
import { useAuth } from '../context/AuthContext';
import Modal from '../components/Modal';
import { useLocale } from '../i18n/LocaleContext';
import { getErrorMessage } from '../utils/errors';
import { useShopCurrency } from '../context/SettingsContext';
import { formatPrice } from '../utils/money';
import { instagramUrl, formatBirthday } from '../utils/clientProfile';
import BirthdayInput from '../components/BirthdayInput';
import DiscountOffers from '../components/clients/DiscountOffers';
import DeliveryStatus from '../components/clients/DeliveryStatus';
import Pager from '../components/Pager';
import { usePaged } from '../hooks/usePaged';

const ClientDetails = () => {
  const { t, lang } = useLocale();
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';
  const currency = useShopCurrency();
  const [notes, setNotes] = useState<ClientNote[]>([]);
  const [noteText, setNoteText] = useState('');
  const [addingNote, setAddingNote] = useState(false);
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [client, setClient] = useState<Client | null>(null);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  // Історія записів — по 10 на сторінку.
  const apptsPaged = usePaged(appointments);
  const [loading, setLoading] = useState(true);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', phone: '', email: '', instagram: '', birthday: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!id) return;
      try {
        const [clientData, clientAppointments] = await Promise.all([
          clientApi.getById(id),
          api.get(`/clients/${id}/appointments`).then(r => r.data),
        ]);
        setClient(clientData);
        setNotes(clientData.notes || []);
        setFormData({
          name: clientData.name, phone: clientData.phone, email: clientData.email,
          instagram: clientData.instagram || '', birthday: clientData.birthday || '',
        });
        setAppointments(clientAppointments);
      } catch (err) {
        console.error('Error fetching client:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [id]);

  const [unlinking, setUnlinking] = useState(false);
  const handleUnlinkTelegram = async () => {
    if (!client || !window.confirm(t('clientDetails.telegramUnlinkConfirm'))) return;
    setUnlinking(true);
    try {
      await clientApi.unlinkTelegram(client._id);
      setClient(prev => (prev ? { ...prev, telegramLinked: false } : prev));
    } catch (err) {
      alert(getErrorMessage(err) || t('clientDetails.telegramUnlinkError'));
    } finally {
      setUnlinking(false);
    }
  };

  const handleSave = async () => {
    if (!id || !formData.name || !formData.phone || !formData.email) return;
    setSaving(true);
    try {
      const updated = await clientApi.update(id, formData);
      setClient(updated);
      setIsEditOpen(false);
    } catch (err) {
      alert(getErrorMessage(err) || t('clientDetails.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const handleAddNote = async () => {
    const text = noteText.trim();
    if (!id || !text) return;
    setAddingNote(true);
    try {
      setNotes(await clientApi.addNote(id, text));
      setNoteText('');
    } catch (err) {
      alert(getErrorMessage(err) || t('clientDetails.notesError'));
    } finally {
      setAddingNote(false);
    }
  };

  const noteMeta = (n: ClientNote) => [
    n.authorName,
    n.authorRole ? t(`roles.${n.authorRole}`) : null,
    new Date(n.createdAt).toLocaleString(lang === 'uk' ? 'uk-UA' : 'en-US', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
  ].filter(Boolean).join(' · ');

  const handleDelete = async () => {
    if (!id || !confirm(t('clientDetails.deleteConfirm'))) return;
    try {
      await clientApi.delete(id);
      navigate('/clients');
    } catch {
      alert(t('clientDetails.deleteError'));
    }
  };

  const completedVisits = appointments.filter(a => a.status === 'Completed');
  const countOf = (status: string) => appointments.filter(a => a.status === status).length;
  const byId = new Map(appointments.map(a => [a._id, a]));
  const whenOf = (id?: string) => {
    const a = id ? byId.get(id) : undefined;
    return a ? `${new Date(a.date).toLocaleDateString()} ${a.startTime}` : '';
  };
  const lastVisit = completedVisits[0]?.date;

  if (loading) return <div className="text-center py-12 text-ink-muted">{t('common.loading')}</div>;
  if (!client) return <div className="text-center py-12 text-red-500">{t('clientDetails.notFound')}</div>;

  const statusLabel = (status: string) => t(`statuses.${status}`);
  const statusBadgeClass = (status: string) =>
    status === 'Completed' ? 'badge-success' :
    status === 'Cancelled' ? 'badge-warning' :
    status === 'No-show' ? 'badge-danger' :
    status === 'Rescheduled' ? 'badge-info' :
    'badge-neutral';

  return (
    <div className="space-y-6">
      <Link to="/clients" className="inline-flex items-center text-sm font-medium text-brand hover:text-brand-dark">
        <ArrowLeft size={16} className="mr-1" />
        {t('clientDetails.back')}
      </Link>

      {/* Header */}
      <div className="ds-card overflow-hidden">
        <div className="px-6 py-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center">
              <img
                className="h-16 w-16 rounded-full mr-4 ring-1 ring-line"
                src={`https://ui-avatars.com/api/?name=${encodeURIComponent(client.name)}&background=random&size=128`}
                alt={client.name}
              />
              <div>
                <h2 className="text-2xl font-bold text-ink tracking-tight">{client.name}</h2>
                <p className="text-sm text-ink-muted">
                  {client.createdAt
                    ? t('clientDetails.clientSince', { date: new Date(client.createdAt).toLocaleDateString() })
                    : t('clientDetails.clientLabel')}
                </p>
              </div>
            </div>
            {isAdmin && (
            <div className="mt-4 sm:mt-0 flex gap-3">
              <button onClick={() => setIsEditOpen(true)} className="btn btn-secondary">
                <Edit size={16} />
                {t('clientDetails.edit')}
              </button>
            </div>
            )}
          </div>
        </div>

        <div className="border-t border-line px-6 py-5">
          <dl className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div>
              <dt className="text-sm font-medium text-ink-muted flex items-center">
                <Phone size={14} className="mr-1" /> {t('clientDetails.phone')}
              </dt>
              <dd className="mt-1 text-sm text-ink">{client.phone}</dd>
              {client.telegramLinked && (
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#229ED9]/10 px-2 py-0.5 text-xs font-medium text-[#1a7fb0]"
                    title={t('clientDetails.telegramLinkedHint')}>
                    <Send size={11} /> {t('clientDetails.telegramLinked')}
                  </span>
                  {isAdmin && (
                    <button type="button" onClick={handleUnlinkTelegram} disabled={unlinking}
                      className="text-xs text-ink-muted underline hover:text-red-600 disabled:opacity-50">
                      {t('clientDetails.telegramUnlink')}
                    </button>
                  )}
                </div>
              )}
            </div>
            <div>
              <dt className="text-sm font-medium text-ink-muted flex items-center">
                <Mail size={14} className="mr-1" /> {t('clientDetails.email')}
              </dt>
              <dd className="mt-1 text-sm text-ink">{client.email}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-ink-muted flex items-center">
                <Instagram size={14} className="mr-1" /> {t('clientDetails.instagram')}
              </dt>
              <dd className="mt-1 text-sm text-ink">
                {client.instagram ? (
                  <a href={instagramUrl(client.instagram)} target="_blank" rel="noopener noreferrer"
                    className="text-brand hover:text-brand-dark">@{client.instagram}</a>
                ) : t('common.na')}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-ink-muted flex items-center">
                <Cake size={14} className="mr-1" /> {t('clientDetails.birthday')}
              </dt>
              <dd className="mt-1 text-sm text-ink">
                {client.birthday ? formatBirthday(client.birthday) : t('common.na')}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-ink-muted flex items-center">
                <Clock size={14} className="mr-1" /> {t('clientDetails.lastVisit')}
              </dt>
              <dd className="mt-1 text-sm text-ink">
                {lastVisit ? new Date(lastVisit).toLocaleDateString() : t('common.na')}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-ink-muted flex items-center">
                <User size={14} className="mr-1" /> {t('clientDetails.totalVisits')}
              </dt>
              <dd className="mt-1 text-sm text-ink">{completedVisits.length}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-ink-muted">{t('clientDetails.rescheduledCount')}</dt>
              <dd className="mt-1 text-sm text-ink">{countOf('Rescheduled')}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-ink-muted">{t('clientDetails.cancelledCount')}</dt>
              <dd className="mt-1 text-sm text-ink">{countOf('Cancelled')}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-ink-muted">{t('clientDetails.noShowCount')}</dt>
              <dd className="mt-1 text-sm text-ink">{countOf('No-show')}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-ink-muted">{t('clientDetails.totalSpent')}</dt>
              <dd className="mt-1 text-sm font-semibold text-brand-dark">
                {formatPrice(completedVisits.reduce((sum, a) => sum + a.totalPrice, 0), currency)}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      {isAdmin && <DiscountOffers clientId={client._id} clientName={client.name} />}

      {/* Коментарі персоналу — бачать усі, з автором */}
      <div className="ds-card overflow-hidden">
        <div className="ds-card-header">
          <div className="flex items-center">
            <MessageSquare size={18} className="mr-2 text-brand" />
            <h3 className="text-base font-semibold text-ink">{t('clientDetails.notesTitle')}</h3>
          </div>
          <span className="text-sm text-ink-muted">{notes.length}</span>
        </div>
        <div className="px-6 py-4 space-y-4">
          <div className="flex flex-col sm:flex-row gap-2">
            <textarea
              className="field-input flex-1 min-h-[44px]"
              rows={2}
              maxLength={1000}
              value={noteText}
              onChange={e => setNoteText(e.target.value)}
              placeholder={t('clientDetails.notesPlaceholder')}
            />
            <button onClick={handleAddNote} disabled={addingNote || !noteText.trim()} className="btn btn-primary sm:self-start">
              {addingNote ? t('common.saving') : t('clientDetails.notesAdd')}
            </button>
          </div>
          {notes.length === 0 ? (
            <p className="text-sm text-ink-muted">{t('clientDetails.notesEmpty')}</p>
          ) : (
            <ul className="space-y-3">
              {notes.map((n, i) => (
                <li key={n._id || i} className="rounded-sm bg-canvas-soft px-3 py-2">
                  <p className="text-sm text-ink whitespace-pre-line break-words">{n.text}</p>
                  <p className="text-xs text-ink-muted mt-1">{noteMeta(n)}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Appointment History */}
      <div ref={apptsPaged.anchorRef} className="ds-card overflow-hidden scroll-mt-4">
        <div className="ds-card-header">
          <div className="flex items-center">
            <Calendar size={18} className="mr-2 text-brand" />
            <h3 className="text-base font-semibold text-ink">{t('clientDetails.history')}</h3>
          </div>
          <span className="text-sm text-ink-muted">{t('clientDetails.total', { count: appointments.length })}</span>
        </div>

        {appointments.length === 0 ? (
          <p className="px-6 py-8 text-sm text-center text-ink-muted">{t('clientDetails.noAppointments')}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-line">
              <thead className="table-head">
                <tr>
                  <th className="px-6 py-3 text-left">{t('clientDetails.tableDate')}</th>
                  <th className="px-6 py-3 text-left">{t('clientDetails.tableService')}</th>
                  <th className="px-6 py-3 text-left">{t('clientDetails.tableBarber')}</th>
                  <th className="px-6 py-3 text-left">{t('clientDetails.tableStatus')}</th>
                  <th className="px-6 py-3 text-left">{t('deliveries.column')}</th>
                  <th className="px-6 py-3 text-left">{t('clientDetails.tablePrice')}</th>
                </tr>
              </thead>
              <tbody className="bg-surface divide-y divide-line">
                {apptsPaged.pageItems.map((a) => (
                  // Рядок відкриває запис у календарі (день запису + вікно запису).
                  <tr key={a._id} onClick={() => navigate(`/appointments?appointmentId=${a._id}`)}
                    className="hover:bg-canvas-soft transition-colors cursor-pointer">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Link to={`/appointments?appointmentId=${a._id}`} onClick={e => e.stopPropagation()}
                        className="text-sm text-ink hover:text-brand">{new Date(a.date).toLocaleDateString()}</Link>
                      <div className="text-xs text-ink-muted">{a.startTime}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-ink">
                      {a.services?.map(s => typeof s === 'object' ? s.name : s).join(', ')}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-ink">
                      {typeof a.employee === 'object' ? a.employee.name : a.employee}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`badge ${statusBadgeClass(a.status)}`}>{statusLabel(a.status)}</span>
                      {a.rescheduledTo && whenOf(a.rescheduledTo) && (
                        <div className="text-xs text-ink-muted mt-1">{t('clientDetails.rescheduledToLine', { when: whenOf(a.rescheduledTo) })}</div>
                      )}
                      {a.rescheduledFrom && whenOf(a.rescheduledFrom) && (
                        <div className="text-xs text-ink-muted mt-1">{t('clientDetails.rescheduledFromLine', { when: whenOf(a.rescheduledFrom) })}</div>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <DeliveryStatus appointment={a} />
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-ink">
                      {formatPrice(a.totalPrice, currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pager {...apptsPaged} onChange={apptsPaged.setPage} />
      </div>

      {/* Danger Zone */}
      {isAdmin && (
      <div className="ds-card overflow-hidden">
        <div className="px-6 py-4 border-b border-line">
          <h3 className="text-base font-semibold text-red-600">{t('clientDetails.dangerZone')}</h3>
          <p className="text-sm text-ink-muted mt-1">{t('clientDetails.dangerZoneDesc')}</p>
        </div>
        <div className="px-6 py-4">
          <button onClick={handleDelete} className="btn btn-danger-solid">
            <Trash2 size={16} />
            {t('clientDetails.deleteClient')}
          </button>
        </div>
      </div>
      )}

      {/* Edit Modal */}
      <Modal isOpen={isEditOpen} onClose={() => setIsEditOpen(false)} title={t('clientDetails.editTitle')}>
        <div className="space-y-4">
          {[
            { label: t('common.name'), key: 'name' as const, type: 'text' },
            { label: t('common.phone'), key: 'phone' as const, type: 'tel' },
            { label: t('common.email'), key: 'email' as const, type: 'email' },
            { label: t('clients.instagram'), key: 'instagram' as const, type: 'text', optional: true, placeholder: t('clients.instagramPlaceholder') },
            { label: t('clients.birthday'), key: 'birthday' as const, type: 'date', optional: true },
          ].map(({ label, key, type, optional, placeholder }) => (
            <div key={key}>
              <label className="field-label">
                {label}
                {optional && <span className="ml-1 font-normal text-ink-muted">({t('clients.optional')})</span>}
              </label>
              {type === 'date' ? (
                <BirthdayInput value={formData[key]} onChange={(v) => setFormData({ ...formData, [key]: v })} />
              ) : (
                <input
                  type={type}
                  className="field-input"
                  value={formData[key]}
                  placeholder={placeholder}
                  onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
                />
              )}
            </div>
          ))}
          <div className="flex justify-end gap-3 pt-2">
            <button onClick={() => setIsEditOpen(false)} className="btn btn-secondary">
              {t('common.cancel')}
            </button>
            <button onClick={handleSave} disabled={saving} className="btn btn-primary">
              {saving ? t('common.saving') : t('common.save')}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ClientDetails;