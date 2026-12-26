import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Tractor, CalendarCheck, MapPin, Wallet, PhoneCall, Search, ArrowUpRight, Plus, Clock, CheckCircle2
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { BRAND } from '../../lib/brand';
import { formatINR } from '../../utils/format';
import { getTelHref } from '../../utils/phone';
import WhatsAppButton from '../../components/common/WhatsAppButton';
import StatusBadge from '../../components/common/StatusBadge';
import KpiCard from '../../components/common/KpiCard';

export default function FarmerHome() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user, isSupabaseConfigured } = useAuth();
  const { data, getFarmerBalance } = useData();
  const [equipQuery, setEquipQuery] = useState('');

  const farmerId = isSupabaseConfigured ? (user?.farmer_id || null) : (user?.farmer_id || data.farmers[0]?.id);
  const balance = farmerId ? getFarmerBalance(farmerId) : 0;
  const myBookings = farmerId ? data.bookings.filter((b) => b.farmer_id === farmerId) : [];
  const activeCount = myBookings.filter((b) => !['completed', 'cancelled'].includes(b.status)).length;
  const completedCount = myBookings.filter((b) => b.status === 'completed').length;
  const myFieldsCount = farmerId ? data.fields.filter((f) => f.farmer_id === farmerId).length : 0;

  const filteredTypes = data.machine_types.filter((mt) => {
    const label = `${mt.name_en} ${mt.name_hi}`.toLowerCase();
    return !equipQuery.trim() || label.includes(equipQuery.toLowerCase());
  });

  return (
    <div className="space-y-6">
      {/* EcoTrack-style Clean Greeting Header + Primary Action Button */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-kp-text">
            {t('farmer.welcome')}, {(user?.full_name || '').split(' ')[0] || (isHi ? 'किसान' : 'Farmer')}
          </h1>
          <p className="text-sm text-kp-muted mt-1">{t('farmer.subtitle')}</p>
        </div>
        <Link to="/farmer/book" className="kp-btn-primary px-5 py-2.5 text-sm shrink-0">
          <Plus className="w-4 h-4" />
          <span>{t('nav.bookMachine')}</span>
        </Link>
      </div>

      {/* 4 Crisp EcoTrack KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title={t('nav.myBookings')}
          value={myBookings.length}
          subtitle={isHi ? 'कुल बुकिंग अनुरोध' : 'Submitted bookings'}
          icon={CalendarCheck}
          accent="sky"
        />
        <KpiCard
          title={isHi ? 'सक्रिय बुकिंग' : 'Active'}
          value={activeCount}
          subtitle={isHi ? 'कतार या खेत में जारी' : 'Queued or in progress'}
          icon={Clock}
          accent="warn"
        />
        <KpiCard
          title={isHi ? 'पूर्ण कार्य' : 'Completed'}
          value={completedCount}
          subtitle={`${myFieldsCount} ${isHi ? 'पंजीकृत खेत' : 'saved fields'}`}
          icon={CheckCircle2}
          accent="brand"
        />
        <KpiCard
          title={t('farmer.outstandingBalance')}
          value={formatINR(balance)}
          subtitle={t('nav.payments')}
          icon={Wallet}
          accent={balance > 0 ? 'danger' : 'brand'}
        />
      </section>

      {/* Main 2-Column Split (Matches EcoTrack Student Dashboard) */}
      <section className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left: My Bookings Feed */}
        <div className="lg:col-span-7 kp-card p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display font-bold text-base text-kp-text">{t('nav.myBookings')}</h2>
            <Link to="/farmer/bookings" className="text-xs font-semibold text-kp-brand hover:underline">
              {t('common.viewAll')} →
            </Link>
          </div>

          {myBookings.length === 0 ? (
            <div className="rounded-xl bg-kp-elevated/60 border border-dashed border-kp-border p-8 text-center space-y-2">
              <Tractor className="w-7 h-7 text-kp-muted mx-auto" />
              <p className="text-sm font-semibold text-kp-text">{isHi ? 'अभी कोई बुकिंग नहीं है' : 'No bookings yet'}</p>
              <Link to="/farmer/book" className="kp-btn-primary text-xs mt-1">{t('nav.bookMachine')}</Link>
            </div>
          ) : (
            <div className="space-y-3">
              {myBookings.slice(0, 4).map((b) => {
                const mt = data.machine_types.find((m) => m.id === b.machine_type_id);
                const fld = data.fields.find((f) => f.id === b.field_id);
                return (
                  <div key={b.id} className="rounded-xl border border-kp-border p-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 hover:border-emerald-400/60 transition">
                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <StatusBadge status={b.status} />
                        {mt && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-kp-elevated text-kp-text">
                            {isHi ? mt.name_hi : mt.name_en}
                          </span>
                        )}
                      </div>
                      <p className="font-display font-bold text-sm text-kp-text truncate">
                        {b.booking_code} • {fld?.field_name || b.crop}
                      </p>
                      <p className="text-xs text-kp-muted">
                        {b.preferred_date} • {formatINR(b.estimated_amount)}
                      </p>
                    </div>
                    <Link
                      to={`/farmer/track/${b.id}`}
                      className="kp-btn-secondary py-1.5 px-3 text-xs shrink-0"
                    >
                      <span>{isHi ? 'ट्रैक करें' : 'Details'}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Available Equipment & Rates + Direct Help Card */}
        <div className="lg:col-span-5 space-y-4">
          <div className="kp-card p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-base text-kp-text">
                {isHi ? 'उपलब्ध मशीनें और दरें' : 'Equipment & Rates'}
              </h2>
              <WhatsAppButton
                phone={BRAND.whatsappNumber}
                message="नमस्ते, मुझे मशीन बुकिंग में मदद चाहिए।"
                label={t('common.whatsapp')}
                size="sm"
              />
            </div>
            <div className="relative">
              <Search className="w-4 h-4 text-kp-muted absolute left-3 top-2.5" />
              <input
                value={equipQuery}
                onChange={(e) => setEquipQuery(e.target.value)}
                placeholder={isHi ? 'मशीन खोजें...' : 'Search machine...'}
                className="kp-input pl-9 py-2 text-xs"
              />
            </div>
            <div className="space-y-2">
              {filteredTypes.map((mt) => {
                const availCount = data.machines.filter((m) => m.machine_type_id === mt.id && m.status === 'available').length;
                return (
                  <Link
                    key={mt.id}
                    to="/farmer/book"
                    className="rounded-xl border border-kp-border px-3.5 py-2.5 flex items-center justify-between hover:border-emerald-400/60 hover:bg-kp-soft transition"
                  >
                    <div>
                      <p className="text-sm font-semibold text-kp-text">{isHi ? mt.name_hi : mt.name_en}</p>
                      <p className="text-[11px] text-kp-muted">{availCount} {isHi ? 'उपलब्ध' : 'available'}</p>
                    </div>
                    <span className="font-display font-extrabold text-sm text-kp-brand tabular-nums">
                      {formatINR(mt.rate_amount)}/{mt.billing_unit === 'hour' ? t('common.hour') : t('common.acre')}
                    </span>
                  </Link>
                );
              })}
            </div>
          </div>

          <a
            href={getTelHref(BRAND.officePhone)}
            className="kp-card p-4 flex items-center gap-3.5 hover:border-amber-400/70 transition bg-amber-50/70 dark:bg-amber-500/10"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <PhoneCall className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="font-display text-sm font-bold text-kp-text">{t('farmer.helpCardTitle')}</p>
              <p className="text-xs text-kp-muted truncate">{t('farmer.helpCardSub')} • {BRAND.officePhone}</p>
            </div>
          </a>
        </div>
      </section>
    </div>
  );
}
