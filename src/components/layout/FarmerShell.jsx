import React from 'react';
import { useTranslation } from 'react-i18next';
import { Home, Tractor, CalendarCheck, MapPin, Wallet, UserRound, Plus } from 'lucide-react';
import WorkspaceShell from './WorkspaceShell';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { formatINR } from '../../utils/format';
import { BRAND } from '../../lib/brand';

export default function FarmerShell() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user, isSupabaseConfigured } = useAuth();
  const { data, getFarmerBalance } = useData();

  const farmerId = isSupabaseConfigured ? (user?.farmer_id || null) : (user?.farmer_id || data.farmers[0]?.id);
  const balance = farmerId ? getFarmerBalance(farmerId) : 0;

  const navItems = [
    { to: '/farmer', icon: Home, label: t('nav.home'), end: true },
    { to: '/farmer/book', icon: Tractor, label: t('nav.bookMachine') },
    { to: '/farmer/bookings', icon: CalendarCheck, label: t('nav.myBookings') },
    { to: '/farmer/fields', icon: MapPin, label: t('nav.myFields') },
    { to: '/farmer/payments', icon: Wallet, label: t('nav.payments') }
  ];

  const navGroups = [
    {
      key: 'farmer',
      items: [
        ...navItems,
        { to: '/farmer/account', icon: UserRound, label: t('nav.myAccount') }
      ]
    }
  ];

  return (
    <WorkspaceShell
      workspaceLabel={isHi ? 'किसान वर्कस्पेस' : 'Farmer Workspace'}
      workspaceSubtitle={isHi ? BRAND.businessNameHi : BRAND.businessName}
      workspaceBadge={`${isHi ? 'बकाया' : 'Due'}: ${formatINR(balance)}`}
      roleBadge={isHi ? 'किसान' : 'Farmer'}
      homeTo="/farmer"
      topAction={{ to: '/farmer/book', icon: Plus, label: t('nav.bookMachine') }}
      navGroups={navGroups}
      mobileBottomNav={navItems}
    />
  );
}
