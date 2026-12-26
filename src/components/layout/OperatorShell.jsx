import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ClipboardList, AlertTriangle, LogOut, FlaskConical } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import LanguageSwitcher from '../common/LanguageSwitcher';
import ThemeToggle from '../common/ThemeToggle';
import { useAuth } from '../../contexts/AuthContext';

export default function OperatorShell() {
  const { t } = useTranslation();
  const { user, signOut, isSupabaseConfigured } = useAuth();
  const navigate = useNavigate();

  return (
    <div className="min-h-screen flex flex-col bg-kp-bg pb-20">
      {!isSupabaseConfigured && (
        <div className="bg-amber-500/12 border-b border-amber-500/30 px-3 py-1 text-[11px] text-amber-800 dark:text-amber-200 flex items-center justify-center gap-1.5">
          <FlaskConical className="w-3.5 h-3.5" />
          <span>{t('common.demoMode')} — {t('operator.title')}</span>
        </div>
      )}

      <header className="sticky top-0 z-30 bg-kp-surface/95 backdrop-blur border-b border-kp-border px-4 py-3 flex items-center justify-between gap-2">
        <div>
          <BrandLogo size="sm" />
          <p className="text-[11px] text-kp-muted mt-0.5">{user?.full_name}</p>
        </div>
        <div className="flex items-center gap-1.5">
          <LanguageSwitcher compact />
          <ThemeToggle />
          <button
            type="button"
            onClick={async () => { await signOut(); navigate('/login'); }}
            className="w-9 h-9 rounded-xl border border-kp-border flex items-center justify-center text-kp-muted hover:text-red-600"
            aria-label={t('common.logout')}
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-xl mx-auto px-4 py-5 animate-fadeIn">
        <Outlet />
      </main>

      <nav className="fixed bottom-0 inset-x-0 z-40 bg-kp-surface/95 backdrop-blur border-t border-kp-border">
        <div className="max-w-xl mx-auto grid grid-cols-2 px-3 py-2 gap-2">
          <NavLink
            to="/operator"
            end
            className={({ isActive }) =>
              `flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold min-h-[48px] transition ${
                isActive ? 'bg-kp-brand text-white dark:text-[#0E1B13]' : 'bg-kp-elevated text-kp-text'
              }`
            }
          >
            <ClipboardList className="w-5 h-5" />
            <span>{t('nav.operatorJobs')}</span>
          </NavLink>
          <NavLink
            to="/operator/breakdown"
            className={({ isActive }) =>
              `flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold min-h-[48px] transition ${
                isActive ? 'bg-red-600 text-white' : 'bg-red-500/10 text-red-600 dark:text-red-400'
              }`
            }
          >
            <AlertTriangle className="w-5 h-5" />
            <span>{t('nav.reportBreakdown')}</span>
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
