import React, { useState } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  LogOut, Menu, X, Bell, Sparkles, Database, FlaskConical, ShieldCheck, RefreshCw
} from 'lucide-react';
import BrandLogo from '../common/BrandLogo';
import LanguageSwitcher from '../common/LanguageSwitcher';
import ThemeToggle from '../common/ThemeToggle';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';

/**
 * Unified EcoTrack-inspired clean SaaS layout shared by all 4 KHETPILOT dashboards:
 * - Crisp full-width top navbar with logo, quick CTA, user+role pill, language/theme toggles & Sign Out button
 * - Floating rounded white sidebar card with emerald workspace summary card & solid emerald active nav pill
 * - Clean responsive mobile drawer + optional bottom nav (Farmer & Operator Android usability)
 */
export default function WorkspaceShell({
  workspaceLabel,
  workspaceSubtitle,
  workspaceBadge,
  roleBadge,
  homeTo,
  topAction,
  navGroups,
  mobileBottomNav = null,
  notificationsTo = null,
  onResetDemo = null,
  maxWidthClass = 'max-w-[1380px]',
  contentMaxWidthClass = 'max-w-full'
}) {
  const { t } = useTranslation();
  const { user, signOut, isSupabaseConfigured } = useAuth();
  const { data } = useData();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const unread = notificationsTo ? (data.notifications || []).filter((n) => !n.is_read).length : 0;

  const handleLogout = async () => {
    setDrawerOpen(false);
    await signOut();
    navigate('/login');
  };

  const SidebarCard = ({ mobile = false }) => (
    <div className={`flex flex-col gap-3 ${mobile ? 'h-full p-4 bg-kp-surface' : 'kp-card p-3.5'}`}>
      {mobile && (
        <div className="flex items-center justify-between pb-2 border-b border-kp-border">
          <BrandLogo size="sm" showTagline />
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="p-1.5 rounded-lg text-kp-muted hover:text-kp-text hover:bg-kp-elevated"
            aria-label="Close menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      )}

      {/* EcoTrack-style soft emerald Workspace Card */}
      <div className="kp-workspace-card space-y-1">
        <p className="text-[10.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{workspaceLabel}</span>
        </p>
        <p className="text-sm font-bold text-kp-text truncate pt-0.5">
          {user?.full_name || 'User'}
        </p>
        {workspaceSubtitle && (
          <p className="text-xs text-kp-muted truncate">{workspaceSubtitle}</p>
        )}
        {workspaceBadge && (
          <div className="pt-1.5">
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-white dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-700/50">
              {workspaceBadge}
            </span>
          </div>
        )}
      </div>

      {/* Navigation Links */}
      <nav className={`space-y-3 ${mobile ? 'flex-1 overflow-y-auto pr-1' : ''}`}>
        {navGroups.map((group, gIdx) => {
          const items = (group.items || []).filter((item) => !item.adminOnly || user?.role === 'admin');
          if (!items.length) return null;
          return (
            <div key={group.key || gIdx} className="space-y-1">
              {group.label && (
                <p className="px-3 pt-1 pb-0.5 text-[10px] font-bold uppercase tracking-widest text-kp-muted">
                  {group.label}
                </p>
              )}
              {items.map((item) => {
                const Icon = item.icon;
                const activeTone = item.danger ? 'bg-red-600 text-white font-semibold shadow-sm' : 'kp-nav-active';
                const inactiveTone = item.danger
                  ? 'text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10'
                  : 'kp-nav-inactive';
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) => `kp-nav-item ${isActive ? activeTone : inactiveTone}`}
                  >
                    <Icon className="w-[17px] h-[17px] shrink-0" />
                    <span className="truncate">{item.label}</span>
                    {item.badge > 0 && (
                      <span className="ml-auto px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-red-500 text-white">
                        {item.badge}
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          );
        })}
      </nav>

      {/* Optional Demo Reset */}
      {!isSupabaseConfigured && onResetDemo && (
        <button
          type="button"
          onClick={onResetDemo}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-kp-muted hover:text-kp-text hover:bg-kp-elevated border border-kp-border transition"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>{t('common.resetDemo')}</span>
        </button>
      )}

      {mobile && (
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-red-600 dark:text-red-400 border border-kp-border hover:bg-red-50 dark:hover:bg-red-500/10 transition"
        >
          <LogOut className="w-4 h-4" />
          <span>{t('common.logout')}</span>
        </button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-kp-bg">
      {/* Subtle Live / Demo Status Strip */}
      {!isSupabaseConfigured ? (
        <div className="bg-amber-500/10 border-b border-amber-500/25 px-4 py-1 text-[11px] text-amber-800 dark:text-amber-200 flex items-center justify-center gap-1.5 text-center">
          <FlaskConical className="w-3 h-3 shrink-0" />
          <span>{t('common.demoBanner')}</span>
        </div>
      ) : (
        <div className="bg-emerald-500/10 border-b border-emerald-500/20 px-4 py-1 text-[11px] text-emerald-800 dark:text-emerald-200 flex items-center justify-center gap-1.5 text-center">
          <Database className="w-3 h-3 shrink-0" />
          <span>{t('common.liveSupabase')}</span>
        </div>
      )}

      {/* Clean Full-Width White Top Navbar (EcoTrack Layout) */}
      <header className="sticky top-0 z-30 h-16 bg-kp-surface/95 backdrop-blur border-b border-kp-border">
        <div className={`${maxWidthClass} mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-3`}>
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-kp-border text-kp-text hover:bg-kp-elevated shrink-0"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to={homeTo} className="min-w-0">
              <BrandLogo size="sm" showTagline />
            </Link>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
            <Link
              to={homeTo}
              className="hidden md:inline-flex text-sm font-semibold text-kp-text/80 hover:text-kp-brand transition px-2 py-1"
            >
              {t('nav.dashboard')}
            </Link>

            {topAction && (
              <Link
                to={topAction.to}
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/15 hover:bg-emerald-100 dark:hover:bg-emerald-500/25 transition"
              >
                {topAction.icon && <topAction.icon className="w-3.5 h-3.5" />}
                <span>{topAction.label}</span>
              </Link>
            )}

            {/* User + Role Badge Pill */}
            <div className="hidden md:inline-flex items-center gap-2 rounded-full border border-kp-border bg-kp-bg px-3 py-1.5 text-xs">
              <ShieldCheck className="w-3.5 h-3.5 text-kp-muted shrink-0" />
              <span className="font-semibold text-kp-text max-w-[110px] truncate">
                {(user?.full_name || 'User').split(' ')[0]}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-[10px] font-bold uppercase tracking-wide">
                {roleBadge}
              </span>
            </div>

            <LanguageSwitcher compact />
            <ThemeToggle />

            {notificationsTo && (
              <button
                type="button"
                onClick={() => navigate(notificationsTo)}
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
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-kp-border bg-kp-surface px-3 py-1.5 text-xs font-semibold text-kp-text hover:bg-kp-elevated transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t('common.logout')}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] h-full shadow-2xl">
            <SidebarCard mobile />
          </aside>
        </div>
      )}

      {/* Main Content Grid: Floating Left Sidebar Card + Clean Workspace Content */}
      <div className={`flex-1 w-full ${maxWidthClass} mx-auto px-4 sm:px-6 py-5 sm:py-6 flex gap-6 items-start ${mobileBottomNav ? 'pb-24 lg:pb-8' : ''}`}>
        <aside className="hidden lg:block w-64 shrink-0 sticky top-[88px] max-h-[calc(100vh-110px)] overflow-y-auto">
          <SidebarCard />
        </aside>

        <main className={`flex-1 min-w-0 w-full ${contentMaxWidthClass}`}>
          <Outlet />
        </main>
      </div>

      {/* Optional Mobile Bottom Navigation (Farmer / Operator) */}
      {mobileBottomNav && (
        <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-kp-surface/95 backdrop-blur border-t border-kp-border">
          <div className={`max-w-xl mx-auto grid px-2 py-1.5 gap-1`} style={{ gridTemplateColumns: `repeat(${mobileBottomNav.length}, minmax(0, 1fr))` }}>
            {mobileBottomNav.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold min-h-[50px] transition ${
                      isActive
                        ? item.danger
                          ? 'bg-red-600 text-white shadow-sm'
                          : 'bg-[#059669] text-white shadow-sm'
                        : item.danger
                          ? 'text-red-600 dark:text-red-400 hover:bg-red-50'
                          : 'text-kp-muted hover:text-kp-text hover:bg-kp-elevated'
                    }`
                  }
                >
                  <Icon className="w-[18px] h-[18px] mb-0.5" />
                  <span className="truncate max-w-[72px]">{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
