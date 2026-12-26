import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Mic, UserCheck } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import CallButton from '../../components/common/CallButton';
import WhatsAppButton from '../../components/common/WhatsAppButton';
import Modal from '../../components/common/Modal';
import { buildBookingWhatsAppMessage, isValidIndianPhone, normalizeIndianPhone } from '../../utils/phone';
import { formatDate, formatINR, todayISO } from '../../utils/format';

export default function BookingsPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { data, createBooking, assignBooking } = useData();
  const { showToast } = useToast();

  const [statusFilter, setStatusFilter] = useState('all');
  const [intakeOpen, setIntakeOpen] = useState(false);
  const [assignModal, setAssignModal] = useState(null);

  const [form, setForm] = useState({
    farmer_name: '',
    farmer_phone: '',
    village_id: data.villages[0]?.id || '',
    machine_type_id: data.machine_types[0]?.id || '',
    crop: 'Soybean',
    estimated_units: '3',
    preferred_date: todayISO(),
    source: 'missed_call',
    voice_note_name: '',
    voice_note_summary: '',
    notes: ''
  });

  const [assignForm, setAssignForm] = useState({
    machine_id: '',
    operator_id: '',
    scheduled_start: `${todayISO()}T08:00`,
    scheduled_end: `${todayISO()}T12:00`
  });

  const filtered = data.bookings.filter((b) => statusFilter === 'all' || b.status === statusFilter);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!isValidIndianPhone(form.farmer_phone)) {
      showToast(t('errors.invalidPhone'), 'error');
      return;
    }
    try {
      await createBooking({
        ...form,
        farmer_phone: normalizeIndianPhone(form.farmer_phone),
        estimated_units: Number(form.estimated_units || 1),
        status: form.source === 'missed_call' ? 'new' : 'queued'
      });
      showToast(isHi ? 'बुकिंग अनुरोध दर्ज हो गया!' : 'Booking request logged into queue!');
      setIntakeOpen(false);
      setForm({ ...form, farmer_name: '', farmer_phone: '', voice_note_name: '', voice_note_summary: '', notes: '' });
    } catch (err) {
      showToast(err.message || t('errors.requiredField'), 'error');
    }
  };

  const openAssign = (booking) => {
    const compatMachine = data.machines.find(
      (m) => m.machine_type_id === booking.machine_type_id && m.status === 'available'
    ) || data.machines[0];
    setAssignForm({
      machine_id: compatMachine?.id || '',
      operator_id: data.operators[0]?.id || '',
      scheduled_start: `${booking.preferred_date}T08:00`,
      scheduled_end: `${booking.preferred_date}T12:00`
    });
    setAssignModal(booking);
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    const res = await assignBooking(
      assignModal.id,
      assignForm.machine_id,
      assignForm.operator_id,
      assignForm.scheduled_start,
      assignForm.scheduled_end
    );
    if (!res.ok) {
      showToast(
        res.error === 'MACHINE_UNAVAILABLE'
          ? t('errors.machineUnavailable')
          : res.error === 'CONFLICT_DETECTED'
            ? t('errors.conflictDetected')
            : (res.error || t('errors.conflictDetected')),
        'error'
      );
      return;
    }
    showToast(isHi ? 'मशीन व ऑपरेटर तय हो गए!' : 'Machine & operator assigned!');
    setAssignModal(null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-kp-text">{t('nav.bookings')}</h1>
          <p className="text-xs text-kp-muted mt-0.5">
            {isHi ? 'फोन कॉल, मिस्ड कॉल, व्हाट्सएप वॉइस नोट और समूह बुकिंग' : 'Phone calls, missed calls, WhatsApp voice notes & group bookings'}
          </p>
        </div>
        <button type="button" onClick={() => setIntakeOpen(true)} className="kp-btn-primary">
          <Plus className="w-4 h-4" />
          <span>{t('admin.logMissedCall')}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {['all', 'new', 'queued', 'confirmed', 'assigned', 'in_progress', 'completed'].map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
              statusFilter === st
                ? 'bg-kp-brand text-white dark:text-[#0E1B13] border-kp-brand'
                : 'bg-kp-surface text-kp-muted border-kp-border hover:text-kp-text'
            }`}
          >
            {st === 'all' ? t('common.all') : t(`status.${st}`)}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="kp-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-kp-elevated text-kp-muted text-xs">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">{t('nav.farmers')}</th>
                <th className="px-4 py-3">{isHi ? 'मशीन / दर' : 'Machine & Rate'}</th>
                <th className="px-4 py-3">{t('common.date')}</th>
                <th className="px-4 py-3">{isHi ? 'स्रोत' : 'Source'}</th>
                <th className="px-4 py-3">{t('common.status')}</th>
                <th className="px-4 py-3">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kp-border">
              {filtered.map((b) => {
                const mt = data.machine_types.find((m) => m.id === b.machine_type_id);
                const village = data.villages.find((v) => v.id === b.village_id);
                const waMsg = buildBookingWhatsAppMessage({
                  farmerName: b.farmer_name,
                  machineName: mt?.name_hi,
                  bookingCode: b.booking_code,
                  date: b.preferred_date,
                  village: village?.name_hi,
                  amount: b.estimated_amount
                });
                return (
                  <tr key={b.id} className="hover:bg-kp-elevated/40">
                    <td className="px-4 py-3 font-bold text-kp-brand whitespace-nowrap">{b.booking_code}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-kp-text">{b.farmer_name}</p>
                      <p className="text-[11px] text-kp-muted">{isHi ? village?.name_hi : village?.name} • {b.crop}</p>
                      {b.voice_note_summary && (
                        <p className="text-[11px] text-sky-600 dark:text-sky-400 mt-1 flex items-center gap-1">
                          <Mic className="w-3 h-3 shrink-0" /> {b.voice_note_summary}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-kp-text">{isHi ? mt?.name_hi : mt?.name_en}</p>
                      <p className="text-[11px] text-kp-muted">
                        {formatINR(b.agreed_rate)}/{b.billing_unit} × {b.estimated_units} = {formatINR(b.estimated_amount)}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs text-kp-muted">{formatDate(b.preferred_date, i18n.language)}</td>
                    <td className="px-4 py-3 text-xs capitalize text-kp-muted">{b.source?.replace('_', ' ')}</td>
                    <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <CallButton phone={b.farmer_phone} label="" size="sm" variant="secondary" />
                        <WhatsAppButton phone={b.farmer_phone} message={waMsg} label="" size="sm" />
                        {['new', 'queued', 'confirmed', 'under_review'].includes(b.status) && (
                          <button type="button" onClick={() => openAssign(b)} className="kp-btn-primary px-2.5 py-1.5 text-xs">
                            <UserCheck className="w-3.5 h-3.5" />
                            <span>{isHi ? 'तय करें' : 'Assign'}</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Intake Modal */}
      <Modal open={intakeOpen} onClose={() => setIntakeOpen(false)} title={t('admin.logMissedCall')} maxWidth="max-w-xl">
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="kp-label">{isHi ? 'किसान का नाम' : 'Farmer Name'}</label>
              <input required className="kp-input" value={form.farmer_name} onChange={(e) => setForm({ ...form, farmer_name: e.target.value })} />
            </div>
            <div>
              <label className="kp-label">{isHi ? 'मोबाइल नंबर (+91)' : 'Mobile (+91)'}</label>
              <input required type="tel" className="kp-input" value={form.farmer_phone} onChange={(e) => setForm({ ...form, farmer_phone: e.target.value })} placeholder="9826012345" />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="kp-label">{t('common.village')}</label>
              <select className="kp-input" value={form.village_id} onChange={(e) => setForm({ ...form, village_id: e.target.value })}>
                {data.villages.map((v) => <option key={v.id} value={v.id}>{isHi ? v.name_hi : v.name}</option>)}
              </select>
            </div>
            <div>
              <label className="kp-label">{isHi ? 'मशीन प्रकार' : 'Machine Type'}</label>
              <select className="kp-input" value={form.machine_type_id} onChange={(e) => setForm({ ...form, machine_type_id: e.target.value })}>
                {data.machine_types.map((m) => <option key={m.id} value={m.id}>{isHi ? m.name_hi : m.name_en} ({formatINR(m.rate_amount)}/{m.billing_unit})</option>)}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="kp-label">{isHi ? 'स्रोत' : 'Source'}</label>
              <select className="kp-input" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })}>
                <option value="missed_call">Missed Call</option>
                <option value="phone_call">Phone Call</option>
                <option value="whatsapp">WhatsApp Voice Note</option>
                <option value="walk_in">Walk-In</option>
                <option value="farmer_group">Farmer Group</option>
              </select>
            </div>
            <div>
              <label className="kp-label">{isHi ? 'अनुमानित एकड़/घंटे' : 'Est. Units'}</label>
              <input type="number" step="0.5" min="0.5" className="kp-input" value={form.estimated_units} onChange={(e) => setForm({ ...form, estimated_units: e.target.value })} />
            </div>
            <div>
              <label className="kp-label">{t('farmer.preferredDate')}</label>
              <input type="date" className="kp-input" value={form.preferred_date} onChange={(e) => setForm({ ...form, preferred_date: e.target.value })} />
            </div>
          </div>

          <div className="rounded-xl bg-kp-elevated p-3.5 space-y-2 border border-kp-border">
            <label className="kp-label flex items-center gap-1.5 mb-0">
              <Mic className="w-3.5 h-3.5 text-kp-brand" /> {t('admin.voiceNoteLabel')}
            </label>
            <input type="file" accept="audio/*" className="text-xs text-kp-muted" onChange={(e) => setForm({ ...form, voice_note_name: e.target.files?.[0]?.name || '' })} />
            <input
              type="text"
              className="kp-input text-xs"
              placeholder={t('admin.voiceNoteSummary')}
              value={form.voice_note_summary}
              onChange={(e) => setForm({ ...form, voice_note_summary: e.target.value })}
            />
            <p className="text-[11px] text-kp-muted">{t('admin.voiceNoteDisclaimer')}</p>
          </div>

          <button type="submit" className="kp-btn-primary w-full py-3">{t('common.save')}</button>
        </form>
      </Modal>

      {/* Assign Machine & Operator Modal */}
      <Modal open={Boolean(assignModal)} onClose={() => setAssignModal(null)} title={isHi ? 'मशीन और ऑपरेटर तय करें' : 'Assign Machine & Operator'}>
        {assignModal && (
          <form onSubmit={handleAssign} className="space-y-4">
            <div className="text-xs text-kp-muted bg-kp-soft p-3 rounded-xl">
              <strong>{assignModal.booking_code}</strong> • {assignModal.farmer_name} • {assignModal.preferred_date}
            </div>
            <div>
              <label className="kp-label">{isHi ? 'मशीन चुनें' : 'Select Machine'}</label>
              <select required className="kp-input" value={assignForm.machine_id} onChange={(e) => setAssignForm({ ...assignForm, machine_id: e.target.value })}>
                {data.machines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.asset_code} — {m.name} [{t(`status.${m.status}`)}]
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="kp-label">{isHi ? 'ऑपरेटर चुनें' : 'Select Operator'}</label>
              <select required className="kp-input" value={assignForm.operator_id} onChange={(e) => setAssignForm({ ...assignForm, operator_id: e.target.value })}>
                {data.operators.map((op) => (
                  <option key={op.id} value={op.id}>{op.operator_code} — {op.full_name}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="kp-label">{isHi ? 'शुरुआती समय' : 'Start'}</label>
                <input type="datetime-local" required className="kp-input text-xs" value={assignForm.scheduled_start} onChange={(e) => setAssignForm({ ...assignForm, scheduled_start: e.target.value })} />
              </div>
              <div>
                <label className="kp-label">{isHi ? 'समाप्ति समय' : 'End'}</label>
                <input type="datetime-local" required className="kp-input text-xs" value={assignForm.scheduled_end} onChange={(e) => setAssignForm({ ...assignForm, scheduled_end: e.target.value })} />
              </div>
            </div>
            <button type="submit" className="kp-btn-primary w-full py-3">{t('common.confirm')}</button>
          </form>
        )}
      </Modal>
    </div>
  );
}
