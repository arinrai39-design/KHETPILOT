import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Fuel, Plus } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import KpiCard from '../../components/common/KpiCard';
import Modal from '../../components/common/Modal';
import { formatDate, formatINR, todayISO } from '../../utils/format';

export default function FuelPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { data, addFuelLog } = useData();
  const { showToast } = useToast();

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    machine_id: data.machines[0]?.id || '',
    operator_id: data.operators[0]?.id || '',
    filling_date: todayISO(),
    liters: '',
    rate_per_liter: '93.5',
    hour_meter_reading: '',
    vendor_name: 'HP Pump Sanwer'
  });

  const totalLiters = data.fuel_logs.reduce((s, f) => s + Number(f.liters || 0), 0);
  const totalCost = data.fuel_logs.reduce((s, f) => s + Number(f.total_cost || 0), 0);
  const avgRate = totalLiters > 0 ? totalCost / totalLiters : 0;

  const submit = (e) => {
    e.preventDefault();
    if (Number(form.liters) <= 0) return;
    addFuelLog(form);
    showToast(isHi ? 'डीज़ल एंट्री दर्ज हो गई!' : 'Diesel log recorded!');
    setOpen(false);
    setForm({ ...form, liters: '', hour_meter_reading: '' });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-kp-text">{t('nav.fuel')}</h1>
          <p className="text-xs text-kp-muted mt-0.5">{isHi ? 'मशीन, काम और घंटे के हिसाब से डीज़ल ट्रैकिंग' : 'Diesel consumption per machine, job, and hour meter'}</p>
        </div>
        <button type="button" onClick={() => setOpen(true)} className="kp-btn-primary">
          <Plus className="w-4 h-4" />
          <span>{t('common.add')}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiCard title={isHi ? 'कुल डीज़ल (लीटर)' : 'Total Diesel'} value={`${totalLiters.toFixed(1)} L`} icon={Fuel} accent="sky" />
        <KpiCard title={t('admin.dieselCost')} value={formatINR(totalCost)} icon={Fuel} />
        <KpiCard title={isHi ? 'औसत दर / लीटर' : 'Avg Rate / Liter'} value={formatINR(avgRate, true)} icon={Fuel} accent="warn" />
      </div>

      <div className="kp-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-kp-elevated text-kp-muted text-xs">
              <tr>
                <th className="px-4 py-3">{t('common.date')}</th>
                <th className="px-4 py-3">{isHi ? 'मशीन' : 'Machine'}</th>
                <th className="px-4 py-3">{isHi ? 'ऑपरेटर' : 'Operator'}</th>
                <th className="px-4 py-3">{isHi ? 'मात्रा' : 'Liters'}</th>
                <th className="px-4 py-3">{isHi ? 'दर' : 'Rate'}</th>
                <th className="px-4 py-3">{isHi ? 'कुल खर्च' : 'Total Cost'}</th>
                <th className="px-4 py-3">{isHi ? 'पंप / विक्रेता' : 'Vendor'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kp-border">
              {data.fuel_logs.map((fl) => {
                const m = data.machines.find((x) => x.id === fl.machine_id);
                const op = data.operators.find((x) => x.id === fl.operator_id);
                return (
                  <tr key={fl.id} className="hover:bg-kp-elevated/40">
                    <td className="px-4 py-3 text-xs text-kp-muted">{formatDate(fl.filling_date, i18n.language)}</td>
                    <td className="px-4 py-3 font-semibold text-kp-text">{m?.asset_code || '—'}</td>
                    <td className="px-4 py-3 text-xs text-kp-muted">{op?.full_name || '—'}</td>
                    <td className="px-4 py-3 font-bold">{fl.liters} L</td>
                    <td className="px-4 py-3 text-xs">{formatINR(fl.rate_per_liter, true)}</td>
                    <td className="px-4 py-3 font-bold text-kp-brand">{formatINR(fl.total_cost)}</td>
                    <td className="px-4 py-3 text-xs text-kp-muted">{fl.vendor_name}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title={isHi ? 'डीज़ल एंट्री जोड़ें' : 'Add Fuel Log'}>
        <form onSubmit={submit} className="space-y-3.5">
          <div>
            <label className="kp-label">{isHi ? 'मशीन' : 'Machine'}</label>
            <select className="kp-input" value={form.machine_id} onChange={(e) => setForm({ ...form, machine_id: e.target.value })}>
              {data.machines.map((m) => <option key={m.id} value={m.id}>{m.asset_code} — {m.name}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="kp-label">{isHi ? 'लीटर' : 'Liters'}</label>
              <input type="number" step="0.1" min="0.5" required className="kp-input" value={form.liters} onChange={(e) => setForm({ ...form, liters: e.target.value })} />
            </div>
            <div>
              <label className="kp-label">{isHi ? 'दर (₹/L)' : 'Rate (₹/L)'}</label>
              <input type="number" step="0.1" min="1" required className="kp-input" value={form.rate_per_liter} onChange={(e) => setForm({ ...form, rate_per_liter: e.target.value })} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="kp-label">{t('common.date')}</label>
              <input type="date" required className="kp-input" value={form.filling_date} onChange={(e) => setForm({ ...form, filling_date: e.target.value })} />
            </div>
            <div>
              <label className="kp-label">{isHi ? 'पंप नाम' : 'Vendor'}</label>
              <input className="kp-input" value={form.vendor_name} onChange={(e) => setForm({ ...form, vendor_name: e.target.value })} />
            </div>
          </div>
          <button type="submit" className="kp-btn-primary w-full py-3">{t('common.save')}</button>
        </form>
      </Modal>
    </div>
  );
}
