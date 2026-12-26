import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Hammer, ArrowUpRight, RotateCcw } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import CallButton from '../../components/common/CallButton';
import Modal from '../../components/common/Modal';
import { calculateToolSettlement } from '../../services/billingEngine';
import { formatDate, formatINR, todayISO } from '../../utils/format';

export default function ToolsPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { data, checkoutTool, returnTool } = useData();
  const { showToast } = useToast();

  const [checkoutTarget, setCheckoutTarget] = useState(null);
  const [returnTarget, setReturnTarget] = useState(null);
  const [coForm, setCoForm] = useState({ farmer_id: data.farmers[0]?.id || '', checkout_date: todayISO(), expected_return_date: todayISO(), notes: '' });
  const [retForm, setRetForm] = useState({ actual_return_date: todayISO(), condition_in: 'good', damage_charge: '0', notes: '' });

  const settlementPreview = returnTarget
    ? calculateToolSettlement({
        checkoutDate: returnTarget.co.checkout_date,
        expectedReturnDate: returnTarget.co.expected_return_date,
        actualReturnDate: retForm.actual_return_date,
        dailyRate: returnTarget.co.daily_rate_snapshot,
        depositAmount: returnTarget.co.deposit_amount,
        lateFeePerDay: returnTarget.tool?.late_fee_per_day || 150,
        damageCharge: retForm.damage_charge
      })
    : null;

  const submitCheckout = (e) => {
    e.preventDefault();
    checkoutTool({ tool_id: checkoutTarget.id, ...coForm });
    showToast(isHi ? 'औज़ार जारी हुआ — ₹1,000 जमा राशि दर्ज!' : 'Tool checked out with ₹1,000 refundable deposit!');
    setCheckoutTarget(null);
  };

  const submitReturn = (e) => {
    e.preventDefault();
    returnTool(returnTarget.co.id, {
      ...retForm,
      damage_charge: Number(retForm.damage_charge || 0)
    });
    showToast(isHi ? 'औज़ार वापस दर्ज व जमा राशि हिसाब पूरा!' : 'Tool returned & deposit settlement recorded!');
    setReturnTarget(null);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-kp-text">{t('nav.tools')}</h1>
        <p className="text-xs text-kp-muted mt-0.5">
          {isHi ? 'बैटरी स्प्रेयर व वॉटर पंप — ₹300/दिन किराया, ₹1,000 वापसी योग्य जमा राशि' : 'Battery sprayers & water pumps — ₹300/day rental with ₹1,000 refundable deposit'}
        </p>
      </div>

      {/* Tool Inventory */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {data.tools.map((tool) => {
          const activeCo = data.tool_checkouts.find((c) => c.tool_id === tool.id && c.status !== 'returned');
          const farmer = activeCo ? data.farmers.find((f) => f.id === activeCo.farmer_id) : null;
          return (
            <div key={tool.id} className="kp-card p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-10 h-10 rounded-xl bg-kp-soft text-kp-brand flex items-center justify-center">
                    <Hammer className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold text-kp-brand">{tool.tool_code}</p>
                    <h2 className="font-bold text-sm text-kp-text">{isHi ? tool.name_hi : tool.name_en}</h2>
                  </div>
                </div>
                <StatusBadge status={activeCo?.status === 'overdue' ? 'overdue' : tool.status} />
              </div>

              <div className="text-xs text-kp-muted flex justify-between">
                <span>{formatINR(tool.daily_rate)} / {t('common.day')}</span>
                <span>{isHi ? 'जमा:' : 'Deposit:'} {formatINR(tool.deposit_required)}</span>
              </div>

              {activeCo && farmer && (
                <div className="rounded-xl bg-amber-500/10 border border-amber-500/25 p-3 text-xs space-y-1">
                  <p className="font-bold text-kp-text">{farmer.full_name}</p>
                  <p className="text-kp-muted">{isHi ? 'वापसी तिथि:' : 'Due:'} {formatDate(activeCo.expected_return_date, i18n.language)}</p>
                  <div className="flex gap-2 pt-1.5">
                    <CallButton phone={farmer.phone} label="" size="sm" variant="secondary" />
                    <button
                      type="button"
                      onClick={() => {
                        setReturnTarget({ co: activeCo, tool });
                        setRetForm({ actual_return_date: todayISO(), condition_in: 'good', damage_charge: '0', notes: '' });
                      }}
                      className="kp-btn-primary text-xs py-1.5 px-3"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{isHi ? 'वापस लें' : 'Return'}</span>
                    </button>
                  </div>
                </div>
              )}

              {tool.status === 'available' && (
                <button
                  type="button"
                  onClick={() => setCheckoutTarget(tool)}
                  className="kp-btn-secondary w-full py-2 text-xs"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>{isHi ? 'किसान को जारी करें' : 'Checkout to Farmer'}</span>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Checkout Modal */}
      <Modal open={Boolean(checkoutTarget)} onClose={() => setCheckoutTarget(null)} title={isHi ? 'औज़ार जारी करें (₹1,000 जमा)' : 'Checkout Tool (₹1,000 Deposit)'}>
        {checkoutTarget && (
          <form onSubmit={submitCheckout} className="space-y-3.5">
            <p className="text-sm font-bold">{isHi ? checkoutTarget.name_hi : checkoutTarget.name_en}</p>
            <div>
              <label className="kp-label">{t('nav.farmers')}</label>
              <select className="kp-input" value={coForm.farmer_id} onChange={(e) => setCoForm({ ...coForm, farmer_id: e.target.value })}>
                {data.farmers.map((f) => <option key={f.id} value={f.id}>{f.full_name}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="kp-label">{isHi ? 'देने की तिथि' : 'Checkout Date'}</label>
                <input type="date" required className="kp-input" value={coForm.checkout_date} onChange={(e) => setCoForm({ ...coForm, checkout_date: e.target.value })} />
              </div>
              <div>
                <label className="kp-label">{isHi ? 'वापसी तिथि' : 'Expected Return'}</label>
                <input type="date" required className="kp-input" value={coForm.expected_return_date} onChange={(e) => setCoForm({ ...coForm, expected_return_date: e.target.value })} />
              </div>
            </div>
            <button type="submit" className="kp-btn-primary w-full py-3">{t('common.confirm')}</button>
          </form>
        )}
      </Modal>

      {/* Return & Deposit Breakdown Modal */}
      <Modal open={Boolean(returnTarget)} onClose={() => setReturnTarget(null)} title={t('admin.depositBreakdown')}>
        {returnTarget && settlementPreview && (
          <form onSubmit={submitReturn} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="kp-label">{isHi ? 'वास्तविक वापसी तिथि' : 'Actual Return Date'}</label>
                <input type="date" required className="kp-input" value={retForm.actual_return_date} onChange={(e) => setRetForm({ ...retForm, actual_return_date: e.target.value })} />
              </div>
              <div>
                <label className="kp-label">{isHi ? 'क्षति कटौती (₹)' : 'Damage Cost (₹)'}</label>
                <input type="number" min="0" step="50" className="kp-input" value={retForm.damage_charge} onChange={(e) => setRetForm({ ...retForm, damage_charge: e.target.value })} />
              </div>
            </div>
            <div>
              <label className="kp-label">{isHi ? 'वापसी स्थिति' : 'Condition on Return'}</label>
              <select className="kp-input" value={retForm.condition_in} onChange={(e) => setRetForm({ ...retForm, condition_in: e.target.value })}>
                <option value="good">Good</option>
                <option value="fair">Fair</option>
                <option value="needs_repair">Needs Repair</option>
              </select>
            </div>
            <div className="rounded-xl bg-kp-soft p-4 space-y-1.5 text-xs">
              <div className="flex justify-between"><span>{isHi ? 'किराया' : 'Rental'} ({settlementPreview.rentalDays}d)</span><strong>{formatINR(settlementPreview.rentalCharge)}</strong></div>
              <div className="flex justify-between"><span>{isHi ? 'देरी शुल्क' : 'Late Fee'} ({settlementPreview.lateDays}d)</span><strong className="text-amber-600">{formatINR(settlementPreview.lateCharge)}</strong></div>
              <div className="flex justify-between"><span>{isHi ? 'क्षति कटौती' : 'Damage Deduction'}</span><strong className="text-red-600">{formatINR(settlementPreview.damageCharge)}</strong></div>
              <div className="flex justify-between pt-2 border-t border-kp-border text-sm font-extrabold">
                <span>{isHi ? 'वापस की जाने वाली जमा राशि' : 'Net Deposit Refund'}</span>
                <span className="text-kp-brand">{formatINR(settlementPreview.refundBalance)}</span>
              </div>
            </div>
            <button type="submit" className="kp-btn-primary w-full py-3">{t('common.confirm')}</button>
          </form>
        )}
      </Modal>
    </div>
  );
}
