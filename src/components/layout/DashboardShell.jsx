import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard, Users, MapPin, Tractor, ClipboardList, ListOrdered,
  CalendarDays, Fuel, Wrench, Hammer, BookOpen, Landmark, BarChart3,
  Bell, Settings, Radio, ShieldCheck
} from 'lucide-react';
import WorkspaceShell from './WorkspaceShell';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { BRAND } from '../../lib/brand';

export default function DashboardShell() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { data, resetAllDemo } = useData();
  const { showToast } = useToast();

  const unread = (data.notifications || []).filter((n) => !n.is_read).length;

  const navGroups = [
    {
      key: 'overview',
      label: isHi ? 'मुख्य दृश्य' : 'Overview',
      items: [
        { to: '/admin', icon: LayoutDashboard, label: t('nav.dashboard'), end: true },
        { to: '/admin/live', icon: Radio, label: t('khettrack.liveOps') },
        { to: '/admin/analytics', icon: BarChart3, label: t('nav.analytics') }
      ]
    },
    {
      key: 'operations',
      label: isHi ? 'संचालन' : 'Operations',
      items: [
        { to: '/admin/bookings', icon: ClipboardList, label: t('nav.bookings') },
        { to: '/admin/queue', icon: ListOrdered, label: t('nav.queue') },
        { to: '/admin/schedule', icon: CalendarDays, label: t('nav.schedule') },
        { to: '/admin/farmers', icon: Users, label: t('nav.farmers') },
        { to: '/admin/villages', icon: MapPin, label: t('nav.villages') },
        { to: '/admin/fleet', icon: Tractor, label: t('nav.fleet') },
        { to: '/admin/fuel', icon: Fuel, label: t('nav.fuel') },
        { to: '/admin/tools', icon: Hammer, label: t('nav.tools') },
        { to: '/admin/maintenance', icon: Wrench, label: t('nav.maintenance') }
      ]
    },
    {
      key: 'admin',
      label: isHi ? 'वित्त व प्रशासन' : 'Finance & Admin',
      items: [
        { to: '/admin/khata', icon: BookOpen, label: t('nav.khata') },
        { to: '/admin/finance', icon: Landmark, label: t('nav.finance'), adminOnly: true },
        { to: '/admin/team', icon: ShieldCheck, label: t('nav.team', { defaultValue: isHi ? 'टीम व भूमिकाएँ' : 'Team & Roles' }), adminOnly: true },
        { to: '/admin/notifications', icon: Bell, label: t('nav.notifications'), badge: unread },
        { to: '/admin/settings', icon: Settings, label: t('nav.settings'), adminOnly: true }
      ]
    }
  ];

  const handleReset = () => {
    resetAllDemo();
    showToast('Demo data reset to initial Dharti Agri Rentals state.', 'info');
  };

  return (
    <WorkspaceShell
      workspaceLabel={isHi ? 'एडमिन वर्कस्पेस' : 'Admin Workspace'}
      workspaceSubtitle={isHi ? BRAND.businessNameHi : BRAND.businessName}
      roleBadge={isHi ? 'एडमिन' : 'Admin'}
      homeTo="/admin"
      navGroups={navGroups}
      notificationsTo="/admin/notifications"
      onResetDemo={handleReset}
    />
  );
}
