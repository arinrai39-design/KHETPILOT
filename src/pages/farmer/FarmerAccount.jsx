import React from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { BRAND } from '../../lib/brand';
import CallButton from '../../components/common/CallButton';
import LanguageSwitcher from '../../components/common/LanguageSwitcher';
import { formatPhoneDisplay } from '../../utils/phone';

export default function FarmerAccount() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user, isSupabaseConfigured } = useAuth();
  const { data } = useData();

  const farmerId = isSupabaseConfigured ? (user?.farmer_id || null) : (user?.farmer_id || data.farmers[0]?.id);
  const farmer = farmerId ? data.farmers.find((f) => f.id === farmerId) : null;
  const village = data.villages.find((v) => v.id === farmer?.village_id);

  return (
    <div className="space-y-4">
      <h1 className="font-display text-xl font-extrabold text-kp-text">{t('nav.myAccount')}</h1>

      <div className="kp-card p-5 space-y-3 text-sm">
        <div className="flex justify-between"><span className="text-kp-muted">{isHi ? 'नाम' : 'Name'}</span><strong>{farmer?.full_name || user?.full_name}</strong></div>
        <div className="flex justify-between"><span className="text-kp-muted">{isHi ? 'किसान कोड' : 'Farmer Code'}</span><strong>{farmer?.farmer_code || '—'}</strong></div>
        <div className="flex justify-between"><span className="text-kp-muted">{isHi ? 'मोबाइल' : 'Phone'}</span><strong>{formatPhoneDisplay(farmer?.phone || user?.phone)}</strong></div>
        <div className="flex justify-between"><span className="text-kp-muted">{t('common.village')}</span><strong>{isHi ? village?.name_hi : village?.name}</strong></div>
        <div className="flex justify-between items-center pt-2 border-t border-kp-border">
          <span className="text-kp-muted">{isHi ? 'भाषा' : 'Language'}</span>
          <LanguageSwitcher compact />
        </div>
      </div>

      <div className="kp-card p-5 space-y-3">
        <p className="font-bold text-sm text-kp-text">{t('farmer.helpCardTitle')}</p>
        <p className="text-xs text-kp-muted">{t('farmer.officeTiming')}: {isHi ? BRAND.officeHoursHi : BRAND.officeHours}</p>
        <CallButton phone={BRAND.officePhone} label={t('common.callOffice')} showNumber size="lg" className="w-full" />
      </div>
    </div>
  );
}
