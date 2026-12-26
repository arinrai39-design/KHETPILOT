import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Plus, Download, Printer } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import CallButton from '../../components/common/CallButton';
import WhatsAppButton from '../../components/common/WhatsAppButton';
import Modal from '../../components/common/Modal';
import { buildPaymentReminderMessage } from '../../utils/phone';
import { formatDate, formatINR, safeCsvExport } from '../../utils/format';

export default function KhataPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { data, getFarmerBalance, recordPayment } = useData();
  const { showToast } = useToast();

  const [selectedFarmerId, setSelectedFarmerId] = useState(data.farmers[0]?.id || '');
  const [payOpen, setPayOpen] = useState(false);
  const [payForm, setPayForm] = useState({ amount: '', method: 'upi', reference_no: '', notes: '' });

  const farmer = data.farmers.find((f) => f.id === selectedFarmerId);
  const village = data.villages.find((v) => v.id === farmer?.village_id);
  const ledgerRows = data.farmer_ledger.filter((l) => l.farmer_id === selectedFarmerId);
  const balance = getFarmerBalance(selectedFarmerId);

  const totalDueAll = data.farmers.reduce((s, f) => s + Math.max(0, getFarmerBalance(f.id)), 0);

  const submitPayment = (e) => {
    e.preventDefault();
    const val = Number(payForm.amount);
    if (!val || val <= 0) return;
    recordPayment({ farmer_id: selectedFarmerId, ...payForm, amount: val });
    showToast(isHi ? `₹${val} भुगतान डिजिटल खाते में जुड़ गया!` : `Payment of ₹${val} appended to immutable khata!`);
    setPayOpen(false);
    setPayForm({ amount: '', method: 'upi', reference_no: '', notes: '' });
  };

  const handleExport = () => {
    safeCsvExport(
      `khetpilot-khata-${farmer?.farmer_code || 'all'}.csv`,
      ledgerRows.map((l) => ({
        Date: l.entry_date,
        Type: l.entry_type,
        Description: l.description_en,
        Debit: l.debit,
        Credit: l.credit
      }))
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-kp-text">{t('nav.khata')}</h1>
          <p className="text-xs text-kp-muted mt-0.5">
            {isHi
              ? `कुल बकाया: ${formatINR(totalDueAll)} • पुरानी प्रविष्टियाँ कभी बदली नहीं जातीं (Append-only)`
              : `Total receivables: ${formatINR(totalDueAll)} • Immutable append-only farmer ledger`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExport} className="kp-btn-secondary text-xs">
            <Download className="w-4 h-4" />
            <span>{t('common.exportCsv')}</span>
          </button>
          <button type="button" onClick={() => window.print()} className="kp-btn-secondary text-xs">
            <Printer className="w-4 h-4" />
            <span>{t('common.printBill')}</span>
          </button>
          <button type="button" onClick={() => setPayOpen(true)} className="kp-btn-primary text-xs">
            <Plus className="w-4 h-4" />
            <span>{t('admin.recordPayment')}</span>
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        {/* Farmer list */}
        <div className="lg:col-span-4 kp-card divide-y divide-kp-border overflow-hidden max-h-[540px] overflow-y-auto">
          {data.farmers.map((f) => {
            const bal = getFarmerBalance(f.id);
            const v = data.villages.find((x) => x.id === f.village_id);
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => setSelectedFarmerId(f.id)}
                className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-2 transition ${
                  f.id === selectedFarmerId ? 'bg-kp-soft border-l-4 border-l-kp-brand' : 'hover:bg-kp-elevated/50'
                }`}
              >
                <div className="min-w-0">
                  <p className="font-bold text-sm text-kp-text truncate">{f.full_name}</p>
                  <p className="text-[11px] text-kp-muted">{isHi ? v?.name_hi : v?.name}</p>
                </div>
                <span className={`font-display font-extrabold text-sm shrink-0 ${bal > 0 ? 'text-red-600 dark:text-red-400' : 'text-kp-brand'}`}>
                  {formatINR(bal)}
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected Farmer Ledger */}
        <div className="lg:col-span-8 kp-card p-5 space-y-4">
          {farmer && (
            <>
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-kp-border">
                <div>
                  <p className="text-xs font-bold text-kp-brand">{farmer.farmer_code}</p>
                  <h2 className="font-display text-xl font-extrabold text-kp-text">{farmer.full_name}</h2>
                  <p className="text-xs text-kp-muted">{isHi ? village?.name_hi : village?.name} • {t('farmer.outstandingBalance')}: <strong className="text-red-600 dark:text-red-400">{formatINR(balance)}</strong></p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <CallButton phone={farmer.phone} label={t('common.callFarmer')} size="sm" variant="secondary" />
                  <WhatsAppButton
                    phone={farmer.phone}
                    message={buildPaymentReminderMessage({
                      farmerName: farmer.full_name,
                      balance,
                      village: village?.name_hi
                    })}
                    label={isHi ? 'हिंदी स्मरण' : 'Hindi Reminder'}
                    size="sm"
                  />
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="bg-kp-elevated text-kp-muted text-xs">
                    <tr>
                      <th className="px-3 py-2.5">{t('common.date')}</th>
                      <th className="px-3 py-2.5">{isHi ? 'विवरण' : 'Description'}</th>
                      <th className="px-3 py-2.5 text-right">{isHi ? 'चार्ज (+)' : 'Debit (+)'}</th>
                      <th className="px-3 py-2.5 text-right">{isHi ? 'जमा (−)' : 'Credit (−)'}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-kp-border">
                    {ledgerRows.map((row) => (
                      <tr key={row.id}>
                        <td className="px-3 py-2.5 text-xs text-kp-muted whitespace-nowrap">{formatDate(row.entry_date, i18n.language)}</td>
                        <td className="px-3 py-2.5 text-xs font-medium text-kp-text">
                          {isHi ? row.description_hi || row.description_en : row.description_en}
                        </td>
                        <td className="px-3 py-2.5 text-right text-xs font-bold text-red-600 dark:text-red-400">
                          {row.debit > 0 ? formatINR(row.debit) : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right text-xs font-bold text-emerald-600 dark:text-emerald-400">
                          {row.credit > 0 ? formatINR(row.credit) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>

      <Modal open={payOpen} onClose={() => setPayOpen(false)} title={t('admin.recordPayment')}>
        <form onSubmit={submitPayment} className="space-y-3.5">
          <p className="text-sm font-bold text-kp-text">{farmer?.full_name} ({t('farmer.outstandingBalance')}: {formatINR(balance)})</p>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="kp-label">{t('common.amount')} (₹)</label>
              <input type="number" min="1" required className="kp-input" value={payForm.amount} onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })} />
            </div>
            <div>
              <label className="kp-label">{isHi ? 'माध्यम' : 'Method'}</label>
              <select className="kp-input" value={payForm.method} onChange={(e) => setPayForm({ ...payForm, method: e.target.value })}>
                <option value="upi">UPI</option>
                <option value="cash">Cash</option>
                <option value="bank_transfer">Bank Transfer</option>
                <option value="crop_credit">Crop-Sale Credit</option>
              </select>
            </div>
          </div>
          <div>
            <label className="kp-label">{isHi ? 'संदर्भ / UTR नंबर' : 'Reference / UTR'}</label>
            <input className="kp-input" value={payForm.reference_no} onChange={(e) => setPayForm({ ...payForm, reference_no: e.target.value })} />
          </div>
          <div>
            <label className="kp-label">{t('common.notes')}</label>
            <input className="kp-input" value={payForm.notes} onChange={(e) => setPayForm({ ...payForm, notes: e.target.value })} />
          </div>
          <button type="submit" className="kp-btn-primary w-full py-3">{t('common.confirm')}</button>
        </form>
      </Modal>
    </div>
  );
}
