import React from 'react';
import { Link, Outlet } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import BrandLogo from '../common/BrandLogo';
import LanguageSwitcher from '../common/LanguageSwitcher';
import ThemeToggle from '../common/ThemeToggle';
import CallButton from '../common/CallButton';
import { BRAND } from '../../lib/brand';

export default function PublicLayout() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  return (
    <div className="min-h-screen flex flex-col bg-kp-bg text-kp-text">
      <header className="sticky top-0 z-40 bg-kp-surface/90 backdrop-blur border-b border-kp-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <Link to="/" className="shrink-0">
            <BrandLogo size="sm" showBusiness />
          </Link>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-kp-muted">
            <a href="/#equipment" className="hover:text-kp-text transition">{t('landing.equipmentTitle')}</a>
            <a href="/#workflow" className="hover:text-kp-text transition">{t('landing.workflowTitle')}</a>
            <a href="/#faq" className="hover:text-kp-text transition">{t('landing.faqTitle')}</a>
            <Link to="/contact" className="hover:text-kp-text transition">{t('nav.contact')}</Link>
          </nav>
          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <ThemeToggle />
            <Link to="/login" className="kp-btn-primary px-3.5 py-2 text-xs sm:text-sm">
              {t('common.login')}
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-kp-border bg-kp-surface mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid md:grid-cols-3 gap-8">
          <div>
            <BrandLogo size="md" showTagline />
            <p className="mt-3 text-xs text-kp-muted leading-relaxed">
              {isHi ? BRAND.businessNameHi : BRAND.businessName} • {isHi ? BRAND.locationHi : BRAND.location}
            </p>
            <p className="mt-1 text-xs text-kp-muted">{isHi ? BRAND.officeHoursHi : BRAND.officeHours}</p>
          </div>
          <div className="text-sm space-y-2">
            <p className="font-bold text-kp-text">{t('nav.home')}</p>
            <div className="flex flex-col gap-1.5 text-kp-muted text-xs">
              <Link to="/login" className="hover:text-kp-brand">{t('landing.ctaFarmerLogin')}</Link>
              <Link to="/register" className="hover:text-kp-brand">{t('common.register')}</Link>
              <Link to="/contact" className="hover:text-kp-brand">{t('nav.contact')}</Link>
            </div>
          </div>
          <div className="space-y-3">
            <p className="font-bold text-sm text-kp-text">{t('common.callOffice')}</p>
            <CallButton phone={BRAND.officePhone} label={t('common.callOffice')} showNumber size="md" />
            <p className="text-[11px] text-kp-muted">{t('common.dialerHint')}</p>
          </div>
        </div>
        <div className="border-t border-kp-border py-4 text-center text-[11px] text-kp-muted">
          © {new Date().getFullYear()} {BRAND.productName} • {BRAND.businessName}. {BRAND.tagline}
        </div>
      </footer>
    </div>
  );
}
