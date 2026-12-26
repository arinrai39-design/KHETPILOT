import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, Camera, Clock } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import CallButton from '../../components/common/CallButton';
import { BRAND } from '../../lib/brand';

export default function OperatorBreakdown() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user } = useAuth();
  const { data, reportBreakdown } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    report_type: 'breakdown',
    machine_id: data.machines[0]?.id || '',
    job_id: data.jobs.find((j) => j.status !== 'completed')?.id || '',
    severity: 'high',
    symptom: '',
    location_note: '',
    photo_path: '',
    mechanic_name: 'Salim Mechanic',
    mechanic_phone: '+919826400111'
  });

  const submit = (e) => {
    e.preventDefault();
    if (!form.symptom.trim()) {
      showToast(t('errors.requiredField'), 'error');
      return;
    }
    if (!user?.operator_id && user?.role === 'operator') {
      showToast(
        isHi
          ? 'आपका खाता किसी ऑपरेटर रिकॉर्ड से लिंक नहीं है। कृपया ऑफिस से संपर्क करें।'
          : 'Your account is not linked to an operator record. Please contact the office.',
        'error'
      );
      return;
    }
    reportBreakdown({
      ...form,
      reported_by_operator_id: user?.operator_id || null
    });
    showToast(
      form.report_type === 'delay'
        ? (isHi ? 'देरी की सूचना दर्ज हुई और किसान को दिखेगी।' : 'Delay reported and shown on farmer timeline.')
        : t('operator.breakdownSuccess')
    );
    navigate('/operator');
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
        <AlertTriangle className="w-6 h-6" />
        <h1 className="font-display text-xl font-extrabold">
          {isHi ? 'ब्रेकडाउन / देरी रिपोर्ट' : 'Report Breakdown / Delay'}
        </h1>
      </div>

      <form onSubmit={submit} className="kp-card p-5 space-y-4">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setForm({ ...form, report_type: 'breakdown' })}
            className={`rounded-xl p-3 border-2 text-xs font-bold flex items-center justify-center gap-1.5 ${
              form.report_type === 'breakdown'
                ? 'border-red-500 bg-red-500/10 text-red-700 dark:text-red-300'
                : 'border-kp-border text-kp-muted'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
            <span>{isHi ? 'ब्रेकडाउन' : 'Breakdown'}</span>
          </button>
          <button
            type="button"
            onClick={() => setForm({ ...form, report_type: 'delay' })}
            className={`rounded-xl p-3 border-2 text-xs font-bold flex items-center justify-center gap-1.5 ${
              form.report_type === 'delay'
                ? 'border-amber-500 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                : 'border-kp-border text-kp-muted'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{isHi ? 'देरी (Delay)' : 'Delay'}</span>
          </button>
        </div>

        <div>
          <label className="kp-label">{isHi ? 'मशीन चुनें' : 'Select Machine'}</label>
          <select value={form.machine_id} onChange={(e) => setForm({ ...form, machine_id: e.target.value })} className="kp-input py-3">
            {data.machines.map((m) => (
              <option key={m.id} value={m.id}>{m.asset_code} — {m.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="kp-label">{isHi ? 'संबद्ध काम (वैकल्पिक)' : 'Linked Active Job (Optional)'}</label>
          <select value={form.job_id} onChange={(e) => setForm({ ...form, job_id: e.target.value })} className="kp-input py-3">
            <option value="">—</option>
            {data.jobs.filter((j) => j.status !== 'completed').map((j) => {
              const b = data.bookings.find((x) => x.id === j.booking_id);
              return <option key={j.id} value={j.id}>{b?.booking_code || j.id} — {b?.farmer_name}</option>;
            })}
          </select>
        </div>

        <div>
          <label className="kp-label">{t('operator.severity')}</label>
          <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })} className="kp-input py-3">
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </select>
        </div>

        <div>
          <label className="kp-label">{isHi ? 'कारण / विवरण' : 'Reason / Details'}</label>
          <textarea
            rows={3}
            required
            value={form.symptom}
            onChange={(e) => setForm({ ...form, symptom: e.target.value })}
            className="kp-input"
            placeholder={
              form.report_type === 'delay'
                ? (isHi ? 'जैसे: सड़क जाम या बारिश से देरी...' : 'e.g., Heavy rain / road block near Kshipra...')
                : (isHi ? 'जैसे: हाइड्रोलिक लीकेज या इंजन बंद...' : 'e.g., Hydraulic lift seal leak, engine overheating...')
            }
          />
        </div>

        <label className="flex items-center gap-3 p-3 rounded-xl border border-dashed border-kp-border bg-kp-elevated cursor-pointer">
          <Camera className="w-5 h-5 text-kp-brand shrink-0" />
          <div className="text-xs">
            <p className="font-semibold text-kp-text">{isHi ? 'फोटो जोड़ें (वैकल्पिक)' : 'Attach Photo (Optional)'}</p>
            <p className="text-kp-muted">{form.photo_path || 'JPG / PNG'}</p>
          </div>
          <input type="file" accept="image/*" className="sr-only" onChange={(e) => setForm({ ...form, photo_path: e.target.files?.[0]?.name || '' })} />
        </label>

        <div>
          <label className="kp-label">{t('operator.locationNote')}</label>
          <input
            type="text"
            value={form.location_note}
            onChange={(e) => setForm({ ...form, location_note: e.target.value })}
            className="kp-input"
            placeholder={isHi ? 'गाँव / सड़क का नाम' : 'Village / Road landmark'}
          />
        </div>

        <button
          type="submit"
          className={`w-full py-3.5 rounded-xl text-white font-bold transition min-h-[52px] ${
            form.report_type === 'delay' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-red-600 hover:bg-red-700'
          }`}
        >
          {form.report_type === 'delay'
            ? (isHi ? 'देरी दर्ज करें' : 'Submit Delay Report')
            : t('operator.reportBreakdownTitle')}
        </button>
      </form>

      <div className="kp-card p-4 flex flex-wrap gap-2 justify-between items-center">
        <span className="text-xs font-semibold text-kp-muted">{isHi ? 'तुरंत बात करें:' : 'Quick Emergency Contacts:'}</span>
        <div className="flex flex-wrap gap-2">
          <CallButton phone={form.mechanic_phone} label={t('common.callMechanic')} variant="secondary" size="sm" />
          <CallButton phone={BRAND.officePhone} label={t('common.callOffice')} variant="secondary" size="sm" />
        </div>
      </div>
    </div>
  );
}
