import React from 'react';
import { useTranslation } from 'react-i18next';
import { Database, ShieldCheck, FlaskConical } from 'lucide-react';
import { BRAND } from '../../lib/brand';
import { isSupabaseConfigured } from '../../lib/supabase';
import LanguageSwitcher from '../../components/common/LanguageSwitcher';
import { useTheme } from '../../contexts/ThemeContext';

export default function SettingsPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { preference, setPreference } = useTheme();

  return (
    <div className="max-w-3xl space-y-6">
      <h1 className="font-display text-2xl font-extrabold text-kp-text">{t('nav.settings')}</h1>

      <div className="kp-card p-5 space-y-4">
        <h2 className="font-display font-bold text-base text-kp-text">{isHi ? 'ब्रांडिंग व भाषा' : 'Branding & Preferences'}</h2>
        <div className="flex flex-wrap justify-between items-center gap-3 text-sm">
          <div>
            <p className="font-semibold text-kp-text">{BRAND.productName} — {BRAND.businessName}</p>
            <p className="text-xs text-kp-muted">{BRAND.location} • {BRAND.officePhone}</p>
          </div>
          <LanguageSwitcher />
        </div>
        <div className="flex flex-wrap justify-between items-center gap-3 pt-3 border-t border-kp-border text-sm">
          <span className="font-medium text-kp-text">{t('common.theme')}</span>
          <div className="inline-flex rounded-xl border border-kp-border bg-kp-elevated p-0.5 text-xs font-semibold">
            {['light', 'dark', 'system'].map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPreference(mode)}
                className={`px-3 py-1.5 rounded-lg ${preference === mode ? 'bg-kp-brand text-white dark:text-[#0E1B13]' : 'text-kp-muted'}`}
              >
                {t(`common.${mode}`)}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="kp-card p-5 space-y-3">
        <div className="flex items-center gap-2">
          {isSupabaseConfigured ? <Database className="w-5 h-5 text-emerald-500" /> : <FlaskConical className="w-5 h-5 text-amber-500" />}
          <h2 className="font-display font-bold text-base text-kp-text">
            {isSupabaseConfigured ? t('common.liveSupabase') : (isHi ? 'Supabase कनेक्शन लंबित (डेमो मोड)' : 'Supabase Connection Status (Demo Mode)')}
          </h2>
        </div>
        <p className="text-xs text-kp-muted leading-relaxed">
          {isSupabaseConfigured
            ? 'Your frontend is connected to hosted Supabase Auth, PostgreSQL RLS, and Storage.'
            : 'Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in .env (and Vercel Project Settings), then run supabase/migrations/20261226000001_initial_schema.sql and 20261226000002_rls_and_security.sql.'}
        </p>
        <div className="flex items-center gap-2 text-xs text-kp-brand font-semibold pt-1">
          <ShieldCheck className="w-4 h-4" />
          <span>Never commit service_role keys to Git or frontend code.</span>
        </div>
      </div>
    </div>
  );
}
