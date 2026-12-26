import React from 'react';
import { useTranslation } from 'react-i18next';
import { Landmark, ShieldAlert, CheckCircle2, Users } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import CallButton from '../../components/common/CallButton';
import { formatDate, formatINR } from '../../utils/format';

export default function FinancePage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { data, payEmi, updateSubsidy } = useData();
  const { showToast } = useToast();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-kp-text">{t('nav.finance')}</h1>
        <p className="text-xs text-kp-muted mt-0.5">
          {isHi ? 'ट्रैक्टर लोन EMI, 40% हार्वेस्टर सब्सिडी दावा और ऑपरेटर वेतन' : 'Tractor loan EMIs, 40% combine harvester subsidy claims & operator wages'}
        </p>
      </div>

      {/* 40% Harvester Subsidy Tracker */}
      <div className="kp-card p-5 space-y-4">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-base text-kp-text">
              {isHi ? '40% कंबाइन हार्वेस्टर सब्सिडी ट्रैकिंग' : '40% Combine Harvester Subsidy Claim'}
            </h2>
            <p className="text-xs text-amber-700 dark:text-amber-300 mt-1 flex items-center gap-1.5">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              {t('admin.subsidyWarning')}
            </p>
          </div>
        </div>

        {data.subsidy_claims.map((sub) => {
          const machine = data.machines.find((m) => m.id === sub.machine_id);
          return (
            <div key={sub.id} className="rounded-2xl border border-kp-border bg-kp-elevated/60 p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-bold text-kp-brand">{sub.application_ref}</p>
                  <h3 className="font-bold text-sm text-kp-text">{sub.scheme_name}</h3>
                  <p className="text-xs text-kp-muted mt-0.5">{machine?.asset_code} — {machine?.name}</p>
                </div>
                <StatusBadge status={sub.status} />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div><span className="text-kp-muted">{isHi ? 'खरीद मूल्य' : 'Purchase Cost'}</span><p className="font-bold text-sm">{formatINR(sub.purchase_cost)}</p></div>
                <div><span className="text-kp-muted">{isHi ? 'दावा (40%)' : 'Claimed (40%)'}</span><p className="font-bold text-sm text-kp-brand">{formatINR(sub.claimed_amount)}</p></div>
                <div><span className="text-kp-muted">{isHi ? 'प्राप्त राशि' : 'Received'}</span><p className="font-bold text-sm">{formatINR(sub.received_amount)}</p></div>
                <div><span className="text-kp-muted">{isHi ? 'दस्तावेज़' : 'Documents'}</span><p className="font-bold text-sm">{sub.document_count} uploaded</p></div>
              </div>

              <p className="text-xs text-kp-muted">{sub.notes}</p>
              <div className="flex flex-wrap gap-2">
                <select
                  value={sub.status}
                  onChange={(e) => {
                    updateSubsidy(sub.id, { status: e.target.value });
                    showToast(`Subsidy status updated to ${e.target.value}`);
                  }}
                  className="kp-input w-auto py-1.5 text-xs"
                >
                  <option value="draft">Draft</option>
                  <option value="submitted">Submitted</option>
                  <option value="under_verification">Under Verification</option>
                  <option value="approved">Approved (evidence required)</option>
                  <option value="disbursed">Disbursed</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tractor & Harvester Loan EMIs */}
      <div className="kp-card p-5 space-y-4">
        <h2 className="font-display font-bold text-base text-kp-text flex items-center gap-2">
          <Landmark className="w-4 h-4 text-kp-brand" />
          {isHi ? 'ट्रैक्टर व हार्वेस्टर लोन EMI' : 'Active Equipment Loan EMIs'}
        </h2>
        <div className="grid md:grid-cols-2 gap-4">
          {data.loans.map((ln) => {
            const machine = data.machines.find((m) => m.id === ln.machine_id);
            return (
              <div key={ln.id} className="rounded-2xl border border-kp-border p-4 space-y-3">
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="text-xs font-bold text-kp-brand">{machine?.asset_code} • {ln.account_ref}</p>
                    <h3 className="font-bold text-sm text-kp-text">{ln.lender_name}</h3>
                  </div>
                  <span className="font-display text-lg font-extrabold text-kp-text">{formatINR(ln.emi_amount)}</span>
                </div>
                <div className="text-xs text-kp-muted flex justify-between">
                  <span>{isHi ? 'किस्तें चुकाईं:' : 'Paid:'} {ln.paid_count} / {ln.tenure_months}</span>
                  <span>{isHi ? 'अगली देय तिथि:' : 'Next Due:'} <strong>{formatDate(ln.next_due_date, i18n.language)}</strong></span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    payEmi(ln.id);
                    showToast(isHi ? 'EMI भुगतान दर्ज हो गया!' : 'EMI payment marked paid!');
                  }}
                  className="kp-btn-secondary w-full py-2 text-xs"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>{isHi ? 'EMI भुगतान दर्ज करें' : 'Mark EMI Paid'}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Operator Wages */}
      <div className="kp-card overflow-hidden">
        <div className="px-5 py-4 border-b border-kp-border flex items-center gap-2">
          <Users className="w-4 h-4 text-kp-brand" />
          <h2 className="font-display font-bold text-base text-kp-text">{isHi ? 'ऑपरेटर घंटे व वेतन' : 'Operator Wages & Workload'}</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-kp-elevated text-kp-muted text-xs">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">{isHi ? 'ऑपरेटर' : 'Operator'}</th>
                <th className="px-4 py-3">{isHi ? 'दैनिक मजदूरी' : 'Daily Wage'}</th>
                <th className="px-4 py-3">{isHi ? 'मासिक घंटे' : 'Month Hours'}</th>
                <th className="px-4 py-3">{isHi ? 'अनुमानित भुगतान' : 'Est. Payout'}</th>
                <th className="px-4 py-3">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kp-border">
              {data.operators.map((op) => {
                const estPayout = Math.round((op.hours_this_month / 8) * op.daily_wage);
                return (
                  <tr key={op.id} className="hover:bg-kp-elevated/40">
                    <td className="px-4 py-3 text-xs font-bold text-kp-brand">{op.operator_code}</td>
                    <td className="px-4 py-3 font-semibold text-kp-text">{op.full_name}</td>
                    <td className="px-4 py-3 text-xs">{formatINR(op.daily_wage)}/day</td>
                    <td className="px-4 py-3 text-xs font-semibold">{op.hours_this_month} hrs</td>
                    <td className="px-4 py-3 font-bold text-kp-brand">{formatINR(estPayout)}</td>
                    <td className="px-4 py-3">
                      <CallButton phone={op.phone} label="" variant="secondary" size="sm" />
                    </td>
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
