import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Tractor, CalendarCheck, MapPin, Wallet, UserRound, PhoneCall } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { BRAND } from '../../lib/brand';
import { formatINR } from '../../utils/format';
import { getTelHref } from '../../utils/phone';

export default function FarmerHome() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user } = useAuth();
  const { data, getFarmerBalance } = useData();

  const farmerId = user?.farmer_id || data.farmers[0]?.id;
  const balance = getFarmerBalance(farmerId);
  const myBookingsCount = data.bookings.filter((b) => b.farmer_id === farmerId && !['completed', 'cancelled'].includes(b.status)).length;

  const cards = [
    { to: '/farmer/book', icon: Tractor, title: t('nav.bookMachine'), sub: isHi ? 'ट्रैक्टर, सीड ड्रिल, हार्वेस्टर' : 'Tractor, seed drill, harvester', color: 'bg-kp-brand text-white dark:text-[#0E1B13]' },
    { to: '/farmer/bookings', icon: CalendarCheck, title: t('nav.myBookings'), sub: `${myBookingsCount} ${isHi ? 'सक्रिय' : 'active'}`, color: 'bg-kp-surface text-kp-text border border-kp-border' },
    { to: '/farmer/fields', icon: MapPin, title: t('nav.myFields'), sub: isHi ? 'बीघा व एकड़ विवरण' : 'Bigha & acre plots', color: 'bg-kp-surface text-kp-text border border-kp-border' },
    { to: '/farmer/payments', icon: Wallet, title: t('nav.payments'), sub: `${t('farmer.outstandingBalance')}: ${formatINR(balance)}`, color: 'bg-kp-surface text-kp-text border border-kp-border' },
    { to: '/farmer/account', icon: UserRound, title: t('nav.myAccount'), sub: user?.full_name || '', color: 'bg-kp-surface text-kp-text border border-kp-border' }
  ];

  return (
    <div className="space-y-5">
      <div className="kp-card p-5 bg-gradient-to-br from-[#173F2A] to-[#24834A] text-white border-0">
        <p className="text-xs text-[#A3D977] font-semibold">{t('common.businessName')}</p>
        <h1 className="font-display text-2xl font-extrabold mt-1">
          {t('farmer.welcome')}, {user?.full_name?.split(' ')[0] || ''}
        </h1>
        <p className="text-sm text-white/85 mt-1">{t('farmer.subtitle')}</p>
        <div className="mt-4 rounded-xl bg-white/12 px-4 py-2.5 flex items-center justify-between">
          <span className="text-xs text-white/90">{t('farmer.outstandingBalance')}</span>
          <span className="font-display text-lg font-extrabold text-[#A3D977]">{formatINR(balance)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <Link
              key={c.to}
              to={c.to}
              className={`rounded-2xl p-5 flex items-center gap-4 shadow-soft active:scale-[0.99] transition min-h-[78px] ${c.color}`}
            >
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${c.to === '/farmer/book' ? 'bg-white/20' : 'bg-kp-soft text-kp-brand'}`}>
                <Icon className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-lg font-extrabold leading-tight">{c.title}</p>
                <p className={`text-xs mt-0.5 truncate ${c.to === '/farmer/book' ? 'opacity-90' : 'text-kp-muted'}`}>{c.sub}</p>
              </div>
            </Link>
          );
        })}

        {/* Card 6: Direct One-Tap Help Call */}
        <a
          href={getTelHref(BRAND.officePhone)}
          className="rounded-2xl p-5 flex items-center gap-4 bg-amber-500/12 border-2 border-amber-500/40 text-kp-text shadow-soft active:scale-[0.99] transition min-h-[78px]"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
            <PhoneCall className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-lg font-extrabold leading-tight">{t('farmer.helpCardTitle')}</p>
            <p className="text-xs text-kp-muted mt-0.5">{t('farmer.helpCardSub')} • {BRAND.officePhone}</p>
          </div>
        </a>
      </div>
    </div>
  );
}
