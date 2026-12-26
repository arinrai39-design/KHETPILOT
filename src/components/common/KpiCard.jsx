import React from 'react';

const ICON_BADGES = {
  brand: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  lime: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  sky: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300',
  warn: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
  danger: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300'
};

export default function KpiCard({ title, value, subtitle, icon: Icon, accent = 'brand', onClick }) {
  const iconCls = ICON_BADGES[accent] || ICON_BADGES.brand;

  return (
    <div
      onClick={onClick}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onClick(); } } : undefined}
      className={`kp-card p-5 h-full flex items-start justify-between gap-3 ${
        onClick
          ? 'cursor-pointer hover:border-emerald-400/60 hover:-translate-y-0.5 hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/50'
          : ''
      }`}
    >
      <div className="min-w-0 flex flex-col justify-between h-full">
        <p className="text-[11px] font-bold uppercase tracking-wider text-kp-muted leading-snug">
          {title}
        </p>
        <p className="font-display text-2xl sm:text-[28px] font-extrabold text-kp-text tracking-tight tabular-nums leading-tight mt-2">
          {value}
        </p>
        {subtitle && (
          <p className="mt-2 text-xs text-kp-muted leading-snug line-clamp-2">
            {subtitle}
          </p>
        )}
      </div>

      {Icon && (
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${iconCls}`}>
          <Icon className="w-[19px] h-[19px]" />
        </div>
      )}
    </div>
  );
}
