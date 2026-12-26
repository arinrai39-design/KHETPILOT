import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CheckCircle2, Navigation } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import StatusBadge from '../../components/common/StatusBadge';
import CallButton from '../../components/common/CallButton';
import { BRAND } from '../../lib/brand';
import { formatDate, formatINR } from '../../utils/format';

export default function FarmerBookings() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user, isSupabaseConfigured } = useAuth();
  const { data, queue, confirmJobByFarmer } = useData();
  const { showToast } = useToast();

  const farmerId = isSupabaseConfigured ? (user?.farmer_id || null) : (user?.farmer_id || data.farmers[0]?.id);
  const myBookings = farmerId ? data.bookings.filter((b) => b.farmer_id === farmerId) : [];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-xl font-extrabold text-kp-text">{t('nav.myBookings')}</h1>
        <Link to="/farmer/book" className="kp-btn-primary text-xs py-2 px-3">{t('nav.bookMachine')}</Link>
      </div>

      {myBookings.length === 0 ? (
        <div className="kp-card p-8 text-center space-y-4">
          <p className="text-sm text-kp-muted">{t('farmer.noBookings')}</p>
          <Link to="/farmer/book" className="kp-btn-primary">{t('nav.bookMachine')}</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {myBookings.map((b) => {
            const mt = data.machine_types.find((m) => m.id === b.machine_type_id);
            const qItem = queue.find((q) => q.booking_id === b.id);
            const job = data.jobs.find((j) => j.booking_id === b.id);
            return (
              <div key={b.id} className="kp-card p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-kp-muted">{b.booking_code}</p>
                    <h2 className="font-display font-bold text-base text-kp-text">
                      {isHi ? mt?.name_hi : mt?.name_en}
                    </h2>
                  </div>
                  <StatusBadge status={b.status} />
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs text-kp-muted">
                  <div>{t('common.date')}: <strong className="text-kp-text">{formatDate(b.preferred_date, i18n.language)}</strong></div>
                  <div>{t('common.amount')}: <strong className="text-kp-text">{formatINR(b.estimated_amount)}</strong></div>
                  {qItem && (
                    <div className="col-span-2 text-amber-700 dark:text-amber-300 font-semibold">
                      {t('farmer.queuePos')}: #{qItem.queue_position}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 pt-2 border-t border-kp-border">
                  <Link
                    to={`/farmer/track/${b.id}`}
                    className="kp-btn-primary text-xs py-2 px-3.5"
                  >
                    <Navigation className="w-4 h-4" />
                    <span>{t('khettrack.trackMyMachine')}</span>
                  </Link>
                  {job && !job.farmer_confirmed && (
                    <button
                      type="button"
                      onClick={() => {
                        confirmJobByFarmer(job.id);
                        showToast(t('farmer.jobConfirmedMsg'));
                      }}
                      className="kp-btn-secondary text-xs py-2"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t('farmer.confirmJobBtn')}</span>
                    </button>
                  )}
                  <CallButton phone={BRAND.officePhone} label={t('common.callOffice')} variant="secondary" size="sm" />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
