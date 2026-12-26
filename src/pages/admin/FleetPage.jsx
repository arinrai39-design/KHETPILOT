import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Tractor, Gauge, Save } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import { formatINR } from '../../utils/format';

export default function FleetPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user } = useAuth();
  const { data, updateMachineRate } = useData();
  const { showToast } = useToast();

  const [rateDrafts, setRateDrafts] = useState({});

  const saveRate = (mt) => {
    const val = Number(rateDrafts[mt.id] ?? mt.rate_amount);
    if (!Number.isFinite(val) || val < 0) return;
    updateMachineRate(mt.id, val);
    showToast(isHi ? 'दर अपडेट हुई (पुरानी बुकिंग की दर सुरक्षित है)।' : 'Rate updated (historical bookings preserve snapshot).');
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-kp-text">{t('nav.fleet')}</h1>
        <p className="text-xs text-kp-muted mt-0.5">
          {isHi
            ? '8 ट्रैक्टर, 5 सीड ड्रिल, 2 कंबाइन हार्वेस्टर, 2 स्ट्रॉ रीपर — दरें बदलने पर पुराने बिल नहीं बदलते।'
            : '8 Tractors, 5 Seed Drills, 2 Combine Harvesters, 2 Straw Reapers — historical booking rates stay immutable.'}
        </p>
      </div>

      {/* Pricing Cards */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {data.machine_types.map((mt) => (
          <div key={mt.id} className="kp-card p-5 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-kp-soft text-kp-brand flex items-center justify-center">
                <Tractor className="w-5 h-5" />
              </div>
              <h2 className="font-display font-bold text-sm text-kp-text">{isHi ? mt.name_hi : mt.name_en}</h2>
            </div>
            <p className="text-xs text-kp-muted">{isHi ? mt.inclusions_hi : mt.inclusions_en}</p>
            {user?.role === 'admin' ? (
              <div className="flex items-center gap-2 pt-2 border-t border-kp-border">
                <input
                  type="number"
                  min="0"
                  step="50"
                  value={rateDrafts[mt.id] ?? mt.rate_amount}
                  onChange={(e) => setRateDrafts({ ...rateDrafts, [mt.id]: e.target.value })}
                  className="kp-input py-1.5 text-sm font-bold"
                />
                <button type="button" onClick={() => saveRate(mt)} className="kp-btn-primary px-3 py-2 text-xs">
                  <Save className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <p className="font-display text-xl font-extrabold text-kp-brand pt-2 border-t border-kp-border">
                {formatINR(mt.rate_amount)} / {mt.billing_unit}
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Machine Assets */}
      <div className="kp-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-kp-elevated text-kp-muted text-xs">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">{isHi ? 'मशीन का नाम' : 'Machine'}</th>
                <th className="px-4 py-3">{isHi ? 'प्रकार' : 'Category'}</th>
                <th className="px-4 py-3">{isHi ? 'ऑवर मीटर' : 'Hour Meter'}</th>
                <th className="px-4 py-3">{isHi ? 'अगली सर्विस' : 'Next Service'}</th>
                <th className="px-4 py-3">{t('common.status')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kp-border">
              {data.machines.map((m) => {
                const mt = data.machine_types.find((x) => x.id === m.machine_type_id);
                const hrsLeft = Math.round(Number(m.next_service_due_hours) - Number(m.current_hour_meter));
                const serviceSoon = hrsLeft <= 50;
                return (
                  <tr key={m.id} className="hover:bg-kp-elevated/40">
                    <td className="px-4 py-3 font-bold text-kp-brand">{m.asset_code}</td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-kp-text">{m.name}</p>
                      <p className="text-[11px] text-kp-muted">{m.registration_number || '—'} • {m.model_year}</p>
                    </td>
                    <td className="px-4 py-3 text-xs text-kp-muted">{isHi ? mt?.name_hi : mt?.name_en}</td>
                    <td className="px-4 py-3 text-xs font-semibold flex items-center gap-1.5">
                      <Gauge className="w-3.5 h-3.5 text-kp-muted" /> {m.current_hour_meter} h
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <span className={serviceSoon ? 'text-amber-600 dark:text-amber-400 font-bold' : 'text-kp-muted'}>
                        {m.next_service_due_hours} h ({hrsLeft} h left)
                      </span>
                    </td>
                    <td className="px-4 py-3"><StatusBadge status={m.status} /></td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
