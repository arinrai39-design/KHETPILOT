import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarDays, Tractor, Users } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import StatusBadge from '../../components/common/StatusBadge';
import CallButton from '../../components/common/CallButton';

export default function SchedulePage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { data } = useData();
  const [view, setView] = useState('machines');

  const assigned = data.bookings.filter((b) => b.assigned_machine_id);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-kp-text">{t('nav.schedule')}</h1>
          <p className="text-xs text-kp-muted mt-0.5">
            {isHi ? 'मशीन और ऑपरेटर डबल-बुकिंग सुरक्षा (PostgreSQL + UI जाँच)' : 'Conflict-free machine & operator schedule with breakdown/maintenance lockouts'}
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-kp-border bg-kp-elevated p-0.5 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setView('machines')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 ${view === 'machines' ? 'bg-kp-brand text-white dark:text-[#0E1B13]' : 'text-kp-muted'}`}
          >
            <Tractor className="w-3.5 h-3.5" /> {isHi ? 'मशीन कैलेंडर' : 'Machines'}
          </button>
          <button
            type="button"
            onClick={() => setView('operators')}
            className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 ${view === 'operators' ? 'bg-kp-brand text-white dark:text-[#0E1B13]' : 'text-kp-muted'}`}
          >
            <Users className="w-3.5 h-3.5" /> {isHi ? 'ऑपरेटर कैलेंडर' : 'Operators'}
          </button>
        </div>
      </div>

      {view === 'machines' ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.machines.map((m) => {
            const slots = assigned.filter((b) => b.assigned_machine_id === m.id);
            return (
              <div key={m.id} className="kp-card p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-kp-brand">{m.asset_code}</p>
                    <h2 className="font-bold text-sm text-kp-text">{m.name}</h2>
                  </div>
                  <StatusBadge status={m.status} />
                </div>
                {slots.length === 0 ? (
                  <p className="text-xs text-kp-muted py-2">
                    {['breakdown', 'maintenance'].includes(m.status)
                      ? (isHi ? 'लॉक: बुकिंग के लिए अनुपलब्ध' : 'Locked unavailable for scheduling')
                      : (isHi ? 'कोई तय स्लॉट नहीं — खाली' : 'Open — no overlapping bookings')}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {slots.map((b) => {
                      const village = data.villages.find((v) => v.id === b.village_id);
                      return (
                        <div key={b.id} className="rounded-xl bg-kp-soft p-3 text-xs border border-kp-brand/20">
                          <div className="flex justify-between font-bold text-kp-text">
                            <span>{b.booking_code} • {b.farmer_name}</span>
                            <CalendarDays className="w-3.5 h-3.5 text-kp-brand" />
                          </div>
                          <p className="text-kp-muted mt-1">{isHi ? village?.name_hi : village?.name} • {b.scheduled_start?.replace('T', ' ')}</p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {data.operators.map((op) => {
            const slots = assigned.filter((b) => b.assigned_operator_id === op.id);
            return (
              <div key={op.id} className="kp-card p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-kp-brand">{op.operator_code}</p>
                    <h2 className="font-bold text-sm text-kp-text">{op.full_name}</h2>
                    <p className="text-[11px] text-kp-muted">{op.hours_this_month} hrs / month</p>
                  </div>
                  <CallButton phone={op.phone} label="" size="sm" variant="secondary" />
                </div>
                {slots.length === 0 ? (
                  <p className="text-xs text-kp-muted">{op.is_available ? (isHi ? 'ड्यूटी के लिए उपलब्ध' : 'Available for assignment') : (isHi ? 'छुट्टी पर' : 'On Leave')}</p>
                ) : (
                  slots.map((b) => (
                    <div key={b.id} className="rounded-xl bg-kp-elevated p-2.5 text-xs">
                      <strong>{b.booking_code}</strong> — {b.farmer_name} ({b.preferred_date})
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
