import React from 'react';
import { useTranslation } from 'react-i18next';
import { ClipboardList, AlertTriangle } from 'lucide-react';
import WorkspaceShell from './WorkspaceShell';
import { useAuth } from '../../contexts/AuthContext';
import { BRAND } from '../../lib/brand';

export default function OperatorShell() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user } = useAuth();

  const navItems = [
    { to: '/operator', icon: ClipboardList, label: t('nav.operatorJobs'), end: true },
    { to: '/operator/breakdown', icon: AlertTriangle, label: t('nav.reportBreakdown'), danger: true }
  ];

  return (
    <WorkspaceShell
      workspaceLabel={isHi ? 'ऑपरेटर वर्कस्पेस' : 'Operator Workspace'}
      workspaceSubtitle={isHi ? BRAND.businessNameHi : BRAND.businessName}
      workspaceBadge={user?.operator_code ? `#${user.operator_code}` : (isHi ? 'फील्ड मोड' : 'Field Mode')}
      roleBadge={isHi ? 'ऑपरेटर' : 'Operator'}
      homeTo="/operator"
      navGroups={[{ key: 'operator', items: navItems }]}
      mobileBottomNav={navItems}
    />
  );
}
