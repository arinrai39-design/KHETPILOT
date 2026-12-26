import React from 'react';
import { useTranslation } from 'react-i18next';

const STYLE_MAP = {
  available: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  completed: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  paid: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  approved: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  disbursed: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  cleared: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  returned: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
  confirmed: 'bg-teal-500/12 text-teal-700 dark:text-teal-300 border-teal-500/30',
  assigned: 'bg-sky-500/12 text-sky-700 dark:text-sky-300 border-sky-500/30',
  in_progress: 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/30',
  in_use: 'bg-blue-500/12 text-blue-700 dark:text-blue-300 border-blue-500/30',
  queued: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
  new: 'bg-indigo-500/12 text-indigo-700 dark:text-indigo-300 border-indigo-500/30',
  under_review: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
  under_verification: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
  partially_paid: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
  maintenance: 'bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/30',
  checked_out: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
  under_repair: 'bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/30',
  breakdown: 'bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/30',
  overdue: 'bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/30',
  open: 'bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/30',
  cancelled: 'bg-slate-500/12 text-slate-600 dark:text-slate-300 border-slate-500/30',
  rejected: 'bg-red-500/12 text-red-700 dark:text-red-300 border-red-500/30',
  delayed: 'bg-orange-500/12 text-orange-700 dark:text-orange-300 border-orange-500/30'
};

export default function StatusBadge({ status }) {
  const { t } = useTranslation();
  const key = status || 'new';
  const style = STYLE_MAP[key] || 'bg-kp-elevated text-kp-muted border-kp-border';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap ${style}`}>
      {t(`status.${key}`, { defaultValue: key.replace(/_/g, ' ') })}
    </span>
  );
}
