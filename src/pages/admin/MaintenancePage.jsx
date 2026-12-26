import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Wrench, AlertTriangle, PackageCheck } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import CallButton from '../../components/common/CallButton';
import Modal from '../../components/common/Modal';
import { formatINR } from '../../utils/format';

export default function MaintenancePage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user } = useAuth();
  const { data, clearBreakdown, useSparePart } = useData();
  const { showToast } = useToast();

  const [clearTarget, setClearTarget] = useState(null);
  const [clearForm, setClearForm] = useState({ repair_cost: '0', resolution_notes: '' });

  const handleClear = (e) => {
    e.preventDefault();
    clearBreakdown(clearTarget.id, clearForm.repair_cost, clearForm.resolution_notes);
    showToast(isHi ? 'मशीन ठीक होकर फिर से उपलब्ध कर दी गई!' : 'Machine cleared and returned to available fleet!');
    setClearTarget(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-kp-text">{t('nav.maintenance')}</h1>
        <p className="text-xs text-kp-muted mt-0.5">{isHi ? 'इंजन-घंटे आधारित सर्विसिंग, ब्रेकडाउन और स्पेयर पार्ट्स स्टॉक' : 'Engine-hour servicing, fleet rescue breakdowns & spare-part low stock alerts'}</p>
      </div>

      {/* Breakdowns */}
      <div className="space-y-3">
        <h2 className="font-display font-bold text-base text-kp-text flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-red-500" />
          {isHi ? 'ब्रेकडाउन रिपोर्ट' : 'Breakdown Reports'}
        </h2>
        <div className="grid md:grid-cols-2 gap-4">
          {data.breakdown_reports.map((br) => {
            const machine = data.machines.find((m) => m.id === br.machine_id);
            return (
              <div key={br.id} className="kp-card p-5 space-y-3 border-l-4 border-l-red-500">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-red-600 dark:text-red-400">{machine?.asset_code} — {machine?.name}</p>
                    <p className="text-sm font-semibold text-kp-text mt-1">{br.symptom}</p>
                    <p className="text-xs text-kp-muted mt-1">{br.location_note} • {br.mechanic_name}</p>
                  </div>
                  <StatusBadge status={br.status} />
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-kp-border">
                  <CallButton phone={br.mechanic_phone} label={t('common.callMechanic')} variant="secondary" size="sm" />
                  {br.status !== 'cleared' && user?.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setClearTarget(br);
                        setClearForm({ repair_cost: '2500', resolution_notes: '' });
                      }}
                      className="kp-btn-primary text-xs py-1.5"
                    >
                      {isHi ? 'ठीक करके चालू करें' : 'Clear & Restore'}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Spare Parts Stock */}
      <div className="kp-card overflow-hidden">
        <div className="px-5 py-4 border-b border-kp-border flex items-center gap-2">
          <PackageCheck className="w-4 h-4 text-kp-brand" />
          <h2 className="font-display font-bold text-base text-kp-text">{isHi ? 'स्पेयर पार्ट्स स्टॉक' : 'Spare Parts Inventory'}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-kp-elevated text-kp-muted text-xs">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">{isHi ? 'पार्ट नाम' : 'Part Name'}</th>
                <th className="px-4 py-3">{isHi ? 'स्टॉक' : 'Stock'}</th>
                <th className="px-4 py-3">{isHi ? 'दर' : 'Unit Cost'}</th>
                <th className="px-4 py-3">{isHi ? 'सप्लायर' : 'Supplier'}</th>
                <th className="px-4 py-3">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kp-border">
              {data.spare_parts.map((p) => {
                const low = p.stock_qty <= p.min_stock_qty;
                return (
                  <tr key={p.id} className="hover:bg-kp-elevated/40">
                    <td className="px-4 py-3 font-bold text-xs text-kp-brand">{p.part_code}</td>
                    <td className="px-4 py-3 font-semibold text-kp-text">{p.name}</td>
                    <td className="px-4 py-3">
                      <span className={`text-xs font-bold ${low ? 'text-red-600 dark:text-red-400' : 'text-kp-text'}`}>
                        {p.stock_qty} {p.unit} {low ? (isHi ? '(कम स्टॉक!)' : '(LOW)') : ''}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-xs">{formatINR(p.unit_cost)}</td>
                    <td className="px-4 py-3 text-xs">
                      <CallButton phone={p.supplier_phone} label={p.supplier_name} variant="ghost" size="sm" />
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        disabled={p.stock_qty <= 0}
                        onClick={() => {
                          useSparePart(p.id, 1);
                          showToast(`${p.name}: -1 ${p.unit}`);
                        }}
                        className="kp-btn-secondary text-xs py-1 px-2.5"
                      >
                        {isHi ? 'उपयोग (-1)' : 'Use (-1)'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Maintenance History */}
      <div className="kp-card p-5 space-y-3">
        <h2 className="font-display font-bold text-base text-kp-text flex items-center gap-2">
          <Wrench className="w-4 h-4 text-kp-brand" />
          {isHi ? 'सर्विस रिकॉर्ड' : 'Service History'}
        </h2>
        <div className="space-y-2">
          {data.maintenance_records.map((r) => {
            const m = data.machines.find((x) => x.id === r.machine_id);
            return (
              <div key={r.id} className="rounded-xl bg-kp-elevated p-3.5 flex flex-wrap justify-between items-center gap-2 text-xs">
                <div>
                  <strong className="text-kp-text">{m?.asset_code} — {r.service_type}</strong>
                  <p className="text-kp-muted mt-0.5">{r.service_date} • Meter: {r.hour_meter_at_service}h → Next: {r.next_service_due_hours}h</p>
                </div>
                <strong className="text-sm text-kp-brand">{formatINR(r.total_cost)}</strong>
              </div>
            );
          })}
        </div>
      </div>

      <Modal open={Boolean(clearTarget)} onClose={() => setClearTarget(null)} title={isHi ? 'मशीन ठीक होकर चालू करें' : 'Clear Breakdown & Restore Machine'}>
        <form onSubmit={handleClear} className="space-y-3.5">
          <div>
            <label className="kp-label">{isHi ? 'मरम्मत खर्च (₹)' : 'Repair Cost (₹)'}</label>
            <input type="number" min="0" required className="kp-input" value={clearForm.repair_cost} onChange={(e) => setClearForm({ ...clearForm, repair_cost: e.target.value })} />
          </div>
          <div>
            <label className="kp-label">{isHi ? 'मरम्मत विवरण' : 'Resolution Notes'}</label>
            <textarea rows={3} required className="kp-input" value={clearForm.resolution_notes} onChange={(e) => setClearForm({ ...clearForm, resolution_notes: e.target.value })} />
          </div>
          <button type="submit" className="kp-btn-primary w-full py-3">{t('common.confirm')}</button>
        </form>
      </Modal>
    </div>
  );
}
