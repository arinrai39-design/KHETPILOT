import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard, Users, MapPin, Tractor, ClipboardList, ListOrdered,
  CalendarDays, Fuel, Wrench, Hammer, BookOpen, Landmark, BarChart3,
  Bell, Settings, LogOut, Menu, X, RefreshCw, Database, FlaskConical, Radio
} from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import LanguageSwitcher from '../common/LanguageSwitcher';
import ThemeToggle from '../common/ThemeToggle';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';

const ADMIN_ITEMS = [
  { to: '/admin', icon: LayoutDashboard, labelKey: 'nav.dashboard', end: true },
  { to: '/admin/live', icon: Radio, labelKey: 'khettrack.liveOps' },
  { to: '/admin/bookings', icon: ClipboardList, labelKey: 'nav.bookings' },
  { to: '/admin/queue', icon: ListOrdered, labelKey: 'nav.queue' },
  { to: '/admin/schedule', icon: CalendarDays, labelKey: 'nav.schedule' },
  { to: '/admin/farmers', icon: Users, labelKey: 'nav.farmers' },
  { to: '/admin/villages', icon: MapPin, labelKey: 'nav.villages' },
  { to: '/admin/fleet', icon: Tractor, labelKey: 'nav.fleet' },
  { to: '/admin/fuel', icon: Fuel, labelKey: 'nav.fuel' },
  { to: '/admin/tools', icon: Hammer, labelKey: 'nav.tools' },
  { to: '/admin/maintenance', icon: Wrench, labelKey: 'nav.maintenance' },
  { to: '/admin/khata', icon: BookOpen, labelKey: 'nav.khata' },
  { to: '/admin/finance', icon: Landmark, labelKey: 'nav.finance', adminOnly: true },
  { to: '/admin/analytics', icon: BarChart3, labelKey: 'nav.analytics' },
  { to: '/admin/notifications', icon: Bell, labelKey: 'nav.notifications' },
  { to: '/admin/settings', icon: Settings, labelKey: 'nav.settings', adminOnly: true }
];

export default function DashboardShell() {
  const { t } = useTranslation();
  const { user, signOut, isSupabaseConfigured } = useAuth();
  const { data, resetAllDemo } = useData();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const unread = (data.notifications || []).filter((n) => !n.is_read).length;
  const items = ADMIN_ITEMS.filter((item) => !item.adminOnly || user?.role === 'admin');

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const handleReset = () => {
    resetAllDemo();
    showToast('Demo data reset to initial Dharti Agri Rentals state.', 'info');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-kp-surface border-r border-kp-border">
      <div className="px-4 py-4 border-b border-kp-border flex items-center justify-between">
        <BrandLogo size="sm" showTagline />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg text-kp-muted hover:bg-kp-elevated"
          aria-label="Close sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-3 space-y-1">
        {items.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition ${
                  isActive
                    ? 'bg-kp-soft text-kp-primary dark:text-kp-brand font-semibold'
                    : 'text-kp-muted hover:bg-kp-elevated hover:text-kp-text'
                }`
              }
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{t(item.labelKey)}</span>
              {item.to === '/admin/notifications' && unread > 0 && (
                <span className="ml-auto px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-red-500 text-white">
                  {unread}
                </span>
              )}
            </NavLink>
          );
        })}
      </nav>

      <div className="p-3 border-t border-kp-border space-y-2">
        <div className="px-3 py-2 rounded-xl bg-kp-elevated">
          <p className="text-xs font-bold text-kp-text truncate">{user?.full_name || 'User'}</p>
          <p className="text-[11px] text-kp-muted">{t(`roles.${user?.role || 'staff'}`)}</p>
        </div>
        {!isSupabaseConfigured && (
          <button
            type="button"
            onClick={handleReset}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-kp-muted hover:bg-kp-elevated border border-kp-border transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{t('common.resetDemo')}</span>
          </button>
        )}
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 transition"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{t('common.logout')}</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-kp-bg">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="absolute inset-0 bg-black/45" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-card">
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        {!isSupabaseConfigured && (
          <div className="bg-amber-500/12 border-b border-amber-500/30 px-4 py-1.5 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-center gap-2 text-center">
            <FlaskConical className="w-3.5 h-3.5 shrink-0" />
            <span>{t('common.demoBanner')}</span>
          </div>
        )}
        {isSupabaseConfigured && (
          <div className="bg-emerald-500/10 border-b border-emerald-500/25 px-4 py-1 text-[11px] text-emerald-800 dark:text-emerald-200 flex items-center justify-center gap-1.5">
            <Database className="w-3 h-3" />
            <span>{t('common.liveSupabase')}</span>
          </div>
        )}

        <header className="sticky top-0 z-30 h-16 bg-kp-surface/90 backdrop-blur border-b border-kp-border px-4 lg:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-kp-border text-kp-text hover:bg-kp-elevated"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="lg:hidden">
              <BrandLogo size="sm" />
            </div>
            <p className="hidden lg:block text-xs font-medium text-kp-muted truncate">
              {t('common.businessName')} • {t('common.location')}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitcher compact />
            <ThemeToggle />
            <button
              type="button"
              onClick={() => navigate('/admin/notifications')}
              className="relative w-9 h-9 rounded-xl border border-kp-border bg-kp-surface flex items-center justify-center text-kp-muted hover:text-kp-text hover:bg-kp-elevated transition"
              aria-label={t('nav.notifications')}
            >
              <Bell className="w-4 h-4" />
              {unread > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unread}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 lg:p-6 max-w-[1440px] w-full mx-auto animate-fadeIn">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
