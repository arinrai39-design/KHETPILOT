import React from 'react';
import { useTranslation } from 'react-i18next';
import { MapPin, Clock, Mail } from 'lucide-react';
import { BRAND } from '../../lib/brand';
import CallButton from '../../components/common/CallButton';
import WhatsAppButton from '../../components/common/WhatsAppButton';

export default function ContactPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 space-y-6">
      <div className="kp-card p-6 sm:p-8 shadow-card space-y-5">
        <h1 className="font-display text-3xl font-extrabold text-kp-text">{t('landing.contactTitle')}</h1>
        <p className="text-sm text-kp-muted">{t('landing.contactSub')}</p>

        <div className="grid sm:grid-cols-2 gap-4 pt-2">
          <div className="rounded-2xl bg-kp-soft p-5 space-y-3 border border-kp-brand/20">
            <p className="text-xs font-bold text-kp-primary dark:text-kp-brand">{t('common.callOffice')}</p>
            <p className="font-display text-xl font-extrabold text-kp-text">{BRAND.officePhone}</p>
            <CallButton phone={BRAND.officePhone} label={t('common.callNow')} size="lg" className="w-full" />
            <p className="text-[11px] text-kp-muted">{t('common.dialerHint')}</p>
          </div>
          <div className="rounded-2xl bg-kp-elevated p-5 space-y-3 border border-kp-border">
            <p className="text-xs font-bold text-kp-text">{t('common.whatsapp')}</p>
            <p className="text-xs text-kp-muted leading-relaxed">
              {isHi
                ? 'सीधे हिंदी में मशीन बुकिंग का संदेश भेजें या अपनी आवाज़ में वॉइस नोट साझा करें।'
                : 'Send a pre-filled Hindi booking enquiry directly on WhatsApp.'}
            </p>
            <WhatsAppButton
              phone={BRAND.whatsappNumber}
              message="नमस्ते, मुझे Dharti Agri Rentals से ट्रैक्टर/मशीन किराए के बारे में जानकारी चाहिए।"
              label={t('common.whatsapp')}
              size="lg"
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 pt-4 border-t border-kp-border text-xs text-kp-muted">
          <div className="flex items-start gap-2">
            <MapPin className="w-4 h-4 text-kp-brand shrink-0 mt-0.5" />
            <span>{isHi ? BRAND.locationHi : BRAND.location}</span>
          </div>
          <div className="flex items-start gap-2">
            <Clock className="w-4 h-4 text-kp-brand shrink-0 mt-0.5" />
            <span>{isHi ? BRAND.officeHoursHi : BRAND.officeHours}</span>
          </div>
          <div className="flex items-start gap-2">
            <Mail className="w-4 h-4 text-kp-brand shrink-0 mt-0.5" />
            <span>{BRAND.supportEmail}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
