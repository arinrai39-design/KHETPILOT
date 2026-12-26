import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CloudRain, ShieldAlert, ArrowUpCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import CallButton from '../../components/common/CallButton';
import Modal from '../../components/common/Modal';

export default function QueuePage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user } = useAuth();
  const { queue, simulateRainfallSurge, overrideQueuePosition } = useData();
  const { showToast } = useToast();

  const [overrideTarget, setOverrideTarget] = useState(null);
  const [reason, setReason] = useState('');

  const handleOverride = (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      showToast(t('errors.overrideReasonRequired'), 'error');
      return;
    }
    overrideQueuePosition(overrideTarget.booking_id, reason);
    showToast(isHi ? 'कतार बदली गई और ऑडिट रिकॉर्ड सहेजा गया।' : 'Queue overridden with audit record.');
    setOverrideTarget(null);
    setReason('');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-kp-text">{t('nav.queue')}</h1>
          <p className="text-xs text-kp-muted mt-0.5">{t('admin.fairQueueNote')}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            simulateRainfallSurge();
            showToast(isHi ? '100 मिमी बारिश उछाल: 5 सीड ड्रिल अनुरोध कतार में जोड़े गए!' : 'Simulated 100 mm rain surge: 5 seed-drill requests ranked!');
          }}
          className="kp-btn-primary"
        >
          <CloudRain className="w-4 h-4" />
          <span>{t('admin.rainSurgeBtn')}</span>
        </button>
      </div>

      <div className="kp-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-kp-elevated text-kp-muted text-xs">
              <tr>
                <th className="px-4 py-3">{isHi ? 'क्रम' : 'Rank'}</th>
                <th className="px-4 py-3">{t('nav.farmers')}</th>
                <th className="px-4 py-3">{isHi ? 'मशीन / गाँव' : 'Machine / Village'}</th>
                <th className="px-4 py-3">{isHi ? 'स्कोर और कारण' : 'Priority Score & Explainability'}</th>
                <th className="px-4 py-3">{isHi ? 'अनुमानित विंडो' : 'Est. Window'}</th>
                <th className="px-4 py-3">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kp-border">
              {queue.map((item) => (
                <tr key={item.booking_id} className="hover:bg-kp-elevated/40">
                  <td className="px-4 py-3">
                    <span className={`inline-flex items-center justify-center w-9 h-9 rounded-xl font-extrabold text-sm ${
                      item.is_admin_override ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'bg-kp-soft text-kp-brand'
                    }`}>
                      #{item.queue_position}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-bold text-kp-text">{item.farmer_name}</p>
                    <p className="text-[11px] text-kp-muted">{item.booking_code} • <StatusBadge status={item.status} /></p>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <p className="font-semibold text-kp-text">{isHi ? item.machine_type_name_hi : item.machine_type_name}</p>
                    <p className="text-kp-muted">{isHi ? item.village_name_hi : item.village_name} • {item.preferred_date}</p>
                  </td>
                  <td className="px-4 py-3 max-w-sm">
                    <p className="font-bold text-xs text-kp-brand">{isHi ? 'स्कोर' : 'Score'}: {item.priority_score}</p>
                    <p className="text-[11px] text-kp-muted mt-0.5 leading-snug">
                      {isHi ? item.reason_hi : item.reason_en}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-xs text-kp-muted whitespace-nowrap">
                    {item.estimated_window.start} → {item.estimated_window.end}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5">
                      <CallButton phone={item.farmer_phone} label="" size="sm" variant="secondary" />
                      {user?.role === 'admin' && (
                        <button
                          type="button"
                          onClick={() => setOverrideTarget(item)}
                          className="kp-btn-secondary px-2.5 py-1.5 text-xs"
                          title={t('admin.overrideQueue')}
                        >
                          <ArrowUpCircle className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={Boolean(overrideTarget)} onClose={() => setOverrideTarget(null)} title={t('admin.overrideQueue')}>
        {overrideTarget && (
          <form onSubmit={handleOverride} className="space-y-4">
            <div className="flex items-start gap-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 p-3 text-xs text-amber-800 dark:text-amber-200">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{t('errors.overrideReasonRequired')}</span>
            </div>
            <p className="text-sm font-semibold">{overrideTarget.booking_code} — {overrideTarget.farmer_name}</p>
            <textarea
              required
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="kp-input"
              placeholder={isHi ? 'जैसे: फसल खराब होने का खतरा / समूह समझौता...' : 'e.g., Urgent rain forecast / agreed village group priority...'}
            />
            <button type="submit" className="kp-btn-primary w-full py-3">{t('common.confirm')}</button>
          </form>
        )}
      </Modal>
    </div>
  );
}
