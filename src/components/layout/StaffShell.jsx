import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  LayoutDashboard, ClipboardList, ListOrdered, CalendarDays, Users,
  Tractor, BookOpen, Hammer, Bell, Radio
} from 'lucide-react';
import WorkspaceShell from './WorkspaceShell';
import { useData } from '../../contexts/DataContext';
import { BRAND } from '../../lib/brand';

export default function StaffShell() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { data } = useData();
  const unread = (data.notifications || []).filter((n) => !n.is_read).length;

  const navGroups = [
    {
      key: 'desk',
      label: isHi ? 'संचालन डेस्क' : 'Operations Desk',
      items: [
        { to: '/staff', icon: LayoutDashboard, label: t('nav.dashboard'), end: true },
        { to: '/staff/live', icon: Radio, label: t('khettrack.liveOps') },
        { to: '/staff/bookings', icon: ClipboardList, label: t('nav.bookings') },
        { to: '/staff/queue', icon: ListOrdered, label: t('nav.queue') },
        { to: '/staff/schedule', icon: CalendarDays, label: t('nav.schedule') }
      ]
    },
    {
      key: 'records',
      label: isHi ? 'रिकॉर्ड व बिलिंग' : 'Records & Billing',
      items: [
        { to: '/staff/farmers', icon: Users, label: t('nav.farmers') },
        { to: '/staff/fleet', icon: Tractor, label: t('nav.fleet') },
        { to: '/staff/tools', icon: Hammer, label: t('nav.tools') },
        { to: '/staff/khata', icon: BookOpen, label: t('nav.khata') },
        { to: '/staff/notifications', icon: Bell, label: t('nav.notifications'), badge: unread }
      ]
    }
  ];

  return (
    <WorkspaceShell
      workspaceLabel={isHi ? 'स्टाफ वर्कस्पेस' : 'Staff Workspace'}
      workspaceSubtitle={isHi ? BRAND.businessNameHi : BRAND.businessName}
      roleBadge={isHi ? 'स्टाफ' : 'Staff'}
      homeTo="/staff"
      navGroups={navGroups}
      notificationsTo="/staff/notifications"
    />
  );
}
