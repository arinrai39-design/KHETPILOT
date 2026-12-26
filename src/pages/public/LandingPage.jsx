import React from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Tractor, PhoneCall, MessageCircle, Languages, BookOpen, BarChart3,
  ShieldCheck, Wrench, Clock, CheckCircle2, ArrowRight, ChevronDown
} from 'lucide-react';
import { BRAND } from '../../lib/brand';
import CallButton from '../../components/common/CallButton';
import WhatsAppButton from '../../components/common/WhatsAppButton';
import { useData } from '../../contexts/DataContext';
import { formatINR } from '../../utils/format';

export default function LandingPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { data } = useData();

  const stats = [
    { label: t('landing.statFarmers'), value: '1,200+' },
    { label: t('landing.statVillages'), value: '40' },
    { label: t('landing.statMachines'), value: '17' },
    { label: t('landing.statOperators'), value: '10' }
  ];

  const features = [
    { icon: PhoneCall, title: isHi ? 'एक-टैप कॉल और मिस्ड कॉल' : 'One-Tap Call & Missed-Call Desk', desc: isHi ? 'किसान बिना नंबर कॉपी किए सीधे कॉल या व्हाट्सएप वॉइस नोट भेज सकते हैं।' : 'Direct tel: dialer links and click-to-WhatsApp with Hindi messages and voice note logs.' },
    { icon: Clock, title: isHi ? 'पारदर्शी उचित कतार' : 'Fair Transparent Booking Queue', desc: isHi ? '100 मिमी बारिश जैसी भीड़ में भी बिना पक्षपात, कारण सहित कतार क्रम।' : 'Explainable priority scoring handles monsoon rain spikes without unauthorized queue jumping.' },
    { icon: Tractor, title: isHi ? 'ऑपरेटर फील्ड मोड' : 'Operator Mobile Field Mode', desc: isHi ? 'शुरुआती/अंतिम ऑवर मीटर, डीज़ल, खाली समय अलग, फोटो और किसान पुष्टि।' : 'Record start/end meters, separate idle time, diesel usage, field photos, and farmer confirmations.' },
    { icon: Wrench, title: isHi ? 'ब्रेकडाउन व छोटे औज़ार' : 'Fleet Rescue & ₹1,000 Tool Deposits', desc: isHi ? 'मशीन खराब होते ही तुरंत लॉक, मैकेनिक कॉल और औज़ार जमा-कटौती हिसाब।' : 'Instant breakdown lock, mechanic alerts, spare parts stock, and transparent tool deposit refunds.' },
    { icon: BookOpen, title: isHi ? 'डिजिटल किसान खाता' : 'Immutable Digital Khata', desc: isHi ? 'नकद, UPI और फसल-आधारित उधार का सुरक्षित और स्थायी लेजर।' : 'Append-only ledger tracking job charges, partial UPI/cash payments, and village-wise dues.' },
    { icon: BarChart3, title: isHi ? 'कमांड सेंटर व सब्सिडी' : 'Owner Analytics, EMI & Subsidy', desc: isHi ? 'मशीन-वार आय, डीज़ल खर्च, ट्रैक्टर EMI और 40% हार्वेस्टर सब्सिडी ट्रैकर।' : 'Track income vs running costs, tractor loan EMIs, and 40% combine harvester subsidy claims.' }
  ];

  const faqs = isHi
    ? [
        { q: 'क्या किसान को ऐप चलाने के लिए अंग्रेजी आनी जरूरी है?', a: 'बिल्कुल नहीं। किसान पोर्टल पूरी तरह आसान हिंदी में है और बड़े बटन दिए गए हैं।' },
        { q: 'बीघा को एकड़ में कैसे गिना जाता है?', a: 'हर गाँव का अपना बीघा-से-एकड़ गुणांक सेट होता है। डेटाबेस में एकड़ सुरक्षित रहता है।' },
        { q: 'अगर फोन से बुकिंग करना हो तो क्या करें?', a: 'हर स्क्रीन पर "अभी कॉल करें" बटन है। ऑफिस स्टाफ आपकी कॉल या व्हाट्सएप वॉइस नोट को सीधे कतार में जोड़ देते हैं।' },
        { q: 'छोटे औज़ारों की ₹1,000 जमा राशि का हिसाब कैसे होता है?', a: 'वापसी पर देरी शुल्क या किसी क्षति की कटौती काटकर बाकी राशि साफ-साफ वापस दिखाई जाती है।' }
      ]
    : [
        { q: 'Do farmers need to know English to use KHETPILOT?', a: 'No. The farmer portal defaults to plain Hindi with large touch-friendly cards and one-tap Call buttons.' },
        { q: 'How is bigha-to-acre conversion handled?', a: 'Each village configures its own local bigha-to-acre factor. Canonical acres are stored consistently in PostgreSQL.' },
        { q: 'Can bookings still be taken by phone or WhatsApp?', a: 'Yes. Office staff can log phone calls, missed calls, and WhatsApp voice notes directly into the Fair Queue.' },
        { q: 'How does the ₹1,000 small tool deposit work?', a: 'Upon return, late days and verified damage deductions are transparently calculated against the ₹1,000 deposit to show exact refund balance.' }
      ];

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-kp-border bg-gradient-to-br from-[#EDF5EE] via-kp-bg to-[#E2F0E4] dark:from-[#13241B] dark:via-kp-bg dark:to-[#101E17]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-16 lg:py-24 grid lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-6">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-kp-soft border border-kp-brand/25 text-kp-primary dark:text-kp-brand text-xs font-bold">
              <Languages className="w-3.5 h-3.5" />
              {t('landing.eyebrow')}
            </span>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[54px] font-extrabold tracking-tight text-kp-primary dark:text-kp-text leading-[1.12]">
              {t('landing.heroTitle')}
            </h1>
            <p className="text-base sm:text-lg text-kp-muted max-w-2xl leading-relaxed">
              {t('landing.heroSubtitle')}
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <Link to="/login" className="kp-btn-primary px-6 py-3.5 text-base min-h-[50px]">
                <span>{t('landing.ctaExplore')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/register" className="kp-btn-secondary px-6 py-3.5 text-base min-h-[50px]">
                {t('landing.ctaFarmerLogin')}
              </Link>
              <CallButton phone={BRAND.officePhone} label={t('landing.ctaContact')} variant="secondary" size="md" />
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6">
              {stats.map((s) => (
                <div key={s.label} className="kp-card p-3.5">
                  <p className="font-display text-2xl font-extrabold text-kp-primary dark:text-kp-brand">{s.value}</p>
                  <p className="text-[11px] font-medium text-kp-muted mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right visual showcase card */}
          <div className="lg:col-span-5">
            <div className="kp-card p-6 shadow-card space-y-5 relative overflow-hidden">
              <div className="absolute -right-12 -top-12 w-40 h-40 rounded-full bg-kp-accent/25 blur-2xl pointer-events-none" />
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-kp-brand uppercase tracking-wider">{BRAND.productName}</p>
                  <h2 className="font-display text-lg font-extrabold text-kp-text mt-0.5">
                    {isHi ? 'किसान के लिए आसान स्क्रीन' : 'Simple Farmer-First Flow'}
                  </h2>
                </div>
                <ShieldCheck className="w-7 h-7 text-kp-brand" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  isHi ? 'मशीन बुक करें' : 'Book Machine',
                  isHi ? 'मेरी बुकिंग' : 'My Bookings',
                  isHi ? 'मेरे खेत' : 'My Fields',
                  isHi ? 'मेरा खाता' : 'Digital Khata'
                ].map((label) => (
                  <div key={label} className="rounded-xl bg-kp-soft border border-kp-brand/20 p-3.5 text-center">
                    <CheckCircle2 className="w-5 h-5 text-kp-brand mx-auto mb-1.5" />
                    <p className="text-sm font-bold text-kp-primary dark:text-kp-text">{label}</p>
                  </div>
                ))}
              </div>

              <div className="rounded-xl bg-[#173F2A] text-white p-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-[11px] text-[#A3D977] font-semibold">{isHi ? 'सीधी सहायता' : 'Direct Helpline'}</p>
                  <p className="text-sm font-bold mt-0.5">{BRAND.officePhone}</p>
                </div>
                <CallButton phone={BRAND.officePhone} label={t('common.callNow')} size="sm" />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Equipment Showcase */}
      <section id="equipment" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-extrabold text-kp-text">{t('landing.equipmentTitle')}</h2>
          <p className="text-kp-muted mt-2">{t('landing.equipmentSub')}</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-8">
          {data.machine_types.map((mt) => (
            <div key={mt.id} className="kp-card p-5 flex flex-col justify-between hover:border-kp-brand/50">
              <div>
                <div className="w-11 h-11 rounded-xl bg-kp-soft text-kp-brand flex items-center justify-center mb-4">
                  <Tractor className="w-6 h-6" />
                </div>
                <h3 className="font-display font-bold text-base text-kp-text">{isHi ? mt.name_hi : mt.name_en}</h3>
                <p className="text-xs text-kp-muted mt-1.5">{isHi ? mt.inclusions_hi : mt.inclusions_en}</p>
              </div>
              <div className="mt-5 pt-4 border-t border-kp-border flex items-baseline justify-between">
                <span className="font-display text-2xl font-extrabold text-kp-brand">{formatINR(mt.rate_amount)}</span>
                <span className="text-xs font-semibold text-kp-muted">
                  / {mt.billing_unit === 'hour' ? t('common.hour') : t('common.acre')}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-5 kp-card p-4 flex flex-wrap items-center justify-between gap-3 bg-kp-soft/60">
          <div className="flex items-center gap-3">
            <Wrench className="w-5 h-5 text-kp-brand" />
            <p className="text-sm font-semibold text-kp-text">
              {isHi
                ? 'छोटे औज़ार (बैटरी स्प्रेयर, वॉटर पंप): ₹300 प्रति दिन • ₹1,000 वापसी योग्य जमा राशि'
                : 'Small Tools (Battery Sprayers & Water Pumps): ₹300/day • ₹1,000 refundable deposit'}
            </p>
          </div>
          <Link to="/login" className="text-xs font-bold text-kp-brand hover:underline">{t('landing.ctaExplore')} →</Link>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="max-w-2xl">
          <h2 className="font-display text-3xl font-extrabold text-kp-text">{t('landing.featuresTitle')}</h2>
          <p className="text-kp-muted mt-2">{t('landing.farmerFirstSub')}</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5 mt-8">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="kp-card p-6 hover:border-kp-brand/40">
                <div className="w-10 h-10 rounded-xl bg-kp-soft text-kp-brand flex items-center justify-center mb-4">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="font-display font-bold text-base text-kp-text">{f.title}</h3>
                <p className="text-sm text-kp-muted mt-2 leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Workflow */}
      <section id="workflow" className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="font-display text-3xl font-extrabold text-kp-text text-center">{t('landing.workflowTitle')}</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
          {[t('landing.step1'), t('landing.step2'), t('landing.step3'), t('landing.step4')].map((step, idx) => (
            <div key={step} className="kp-card p-5 relative">
              <span className="inline-flex w-8 h-8 rounded-full bg-kp-brand text-white dark:text-[#0E1B13] font-bold text-sm items-center justify-center mb-3">
                {idx + 1}
              </span>
              <p className="font-semibold text-sm text-kp-text leading-snug">{step}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 py-12">
        <h2 className="font-display text-3xl font-extrabold text-kp-text text-center mb-8">{t('landing.faqTitle')}</h2>
        <div className="space-y-3">
          {faqs.map((item) => (
            <details key={item.q} className="kp-card p-5 group">
              <summary className="font-semibold text-sm sm:text-base text-kp-text cursor-pointer flex items-center justify-between gap-2 list-none">
                <span>{item.q}</span>
                <ChevronDown className="w-4 h-4 text-kp-muted group-open:rotate-180 transition shrink-0" />
              </summary>
              <p className="mt-3 text-sm text-kp-muted leading-relaxed">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      {/* Contact CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="rounded-3xl bg-[#173F2A] text-white p-8 sm:p-12 flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="max-w-xl text-center lg:text-left">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold">{t('landing.contactTitle')}</h2>
            <p className="text-[#D4E7D8] mt-2 text-sm sm:text-base">{t('landing.contactSub')}</p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <CallButton phone={BRAND.officePhone} label={t('common.callOffice')} showNumber size="lg" />
            <WhatsAppButton
              phone={BRAND.whatsappNumber}
              message="नमस्ते, मुझे Dharti Agri Rentals (KHETPILOT) से कृषि मशीन किराए पर बुक करनी है।"
              label={t('common.whatsapp')}
              size="lg"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
