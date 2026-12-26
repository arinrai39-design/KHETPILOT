import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { formatDate, formatINR } from '../../utils/format';
import CallButton from '../../components/common/CallButton';
import WhatsAppButton from '../../components/common/WhatsAppButton';
import { BRAND } from '../../lib/brand';
import { buildPaymentReminderMessage } from '../../utils/phone';

export default function FarmerPayments() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user, isSupabaseConfigured } = useAuth();
  const { data, getFarmerBalance } = useData();

  const farmerId = isSupabaseConfigured ? (user?.farmer_id || null) : (user?.farmer_id || data.farmers[0]?.id);
  const farmer = farmerId ? data.farmers.find((f) => f.id === farmerId) : null;
  const village = data.villages.find((v) => v.id === farmer?.village_id);
  const entries = farmerId ? data.farmer_ledger.filter((l) => l.farmer_id === farmerId) : [];
  const balance = farmerId ? getFarmerBalance(farmerId) : 0;
  const totalPaid = entries.reduce((sum, e) => sum + Number(e.credit || 0), 0);

  return (
    <div className="space-y-4">
      <h1 className="font-display text-xl font-extrabold text-kp-text">{t('nav.payments')}</h1>

      <div className="grid grid-cols-2 gap-3">
        <div className="kp-card p-4">
          <p className="text-xs text-kp-muted">{t('farmer.outstandingBalance')}</p>
          <p className="font-display text-2xl font-extrabold text-red-600 dark:text-red-400 mt-1">{formatINR(balance)}</p>
        </div>
        <div className="kp-card p-4">
          <p className="text-xs text-kp-muted">{t('farmer.totalPaid')}</p>
          <p className="font-display text-2xl font-extrabold text-kp-brand mt-1">{formatINR(totalPaid)}</p>
        </div>
      </div>

      <div className="kp-card p-4 flex flex-wrap gap-2">
        <CallButton phone={BRAND.officePhone} label={t('common.callOffice')} size="md" />
        <WhatsAppButton
          phone={BRAND.whatsappNumber}
          message={buildPaymentReminderMessage({
            farmerName: farmer?.full_name,
            balance,
            village: isHi ? village?.name_hi : village?.name
          })}
          label={isHi ? 'UPI / भुगतान सहायता' : 'Payment Help'}
          size="md"
        />
      </div>

      <div className="kp-card divide-y divide-kp-border overflow-hidden">
        {entries.length === 0 ? (
          <div className="p-6 text-center text-sm text-kp-muted">{t('common.noData')}</div>
        ) : (
          entries.map((entry) => (
            <div key={entry.id} className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-kp-text">
                  {isHi ? entry.description_hi || entry.description_en : entry.description_en}
                </p>
                <p className="text-[11px] text-kp-muted mt-0.5">{formatDate(entry.entry_date, i18n.language)}</p>
              </div>
              <div className="text-right shrink-0">
                {entry.debit > 0 ? (
                  <span className="font-bold text-sm text-red-600 dark:text-red-400">+{formatINR(entry.debit)}</span>
                ) : (
                  <span className="font-bold text-sm text-emerald-600 dark:text-emerald-400">−{formatINR(entry.credit)}</span>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
