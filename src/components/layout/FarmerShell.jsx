import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Home, Tractor, CalendarCheck, MapPin, Wallet, LogOut, FlaskConical } from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import LanguageSwitcher from '../common/LanguageSwitcher';
import ThemeToggle from '../common/ThemeToggle';
import { useAuth } from '../../contexts/AuthContext';

export default function FarmerShell() {
  const { t } = useTranslation();
  const { signOut, isSupabaseConfigured } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const navItems = [
    { to: '/farmer', icon: Home, label: t('nav.home'), end: true },
    { to: '/farmer/book', icon: Tractor, label: t('nav.bookMachine') },
    { to: '/farmer/bookings', icon: CalendarCheck, label: t('nav.myBookings') },
    { to: '/farmer/fields', icon: MapPin, label: t('nav.myFields') },
    { to: '/farmer/payments', icon: Wallet, label: t('nav.payments') }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-kp-bg pb-24">
      {!isSupabaseConfigured && (
        <div className="bg-amber-500/12 border-b border-amber-500/30 px-3 py-1 text-[11px] text-amber-800 dark:text-amber-200 flex items-center justify-center gap-1.5 text-center">
          <FlaskConical className="w-3.5 h-3.5 shrink-0" />
          <span>{t('common.demoMode')}</span>
        </div>
      )}

      <header className="sticky top-0 z-30 bg-kp-surface/95 backdrop-blur border-b border-kp-border px-4 py-3 flex items-center justify-between gap-2">
        <BrandLogo size="sm" />
        <div className="flex items-center gap-1.5">
          <LanguageSwitcher compact />
          <ThemeToggle />
          <button
            type="button"
            onClick={handleLogout}
            aria-label={t('common.logout')}
            className="w-9 h-9 rounded-xl border border-kp-border flex items-center justify-center text-kp-muted hover:text-red-600"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="flex-1 w-full max-w-xl mx-auto px-4 py-5 animate-fadeIn">
        <Outlet />
      </main>

      {/* Large touch-friendly Android bottom navigation */}
      <nav className="fixed bottom-0 inset-x-0 z-40 bg-kp-surface/95 backdrop-blur border-t border-kp-border">
        <div className="max-w-xl mx-auto grid grid-cols-5 px-1 py-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold min-h-[54px] transition ${
                    isActive
                      ? 'text-kp-brand bg-kp-soft'
                      : 'text-kp-muted hover:text-kp-text'
                  }`
                }
              >
                <Icon className="w-5 h-5 mb-0.5" />
                <span className="truncate max-w-[68px]">{item.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
