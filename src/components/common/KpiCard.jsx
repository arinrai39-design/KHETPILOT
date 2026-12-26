import React from 'react';

export default function KpiCard({ title, value, subtitle, icon: Icon, accent = 'brand', onClick }) {
  const accentBg =
    accent === 'danger' ? 'bg-red-500/10 text-red-600 dark:text-red-400' :
    accent === 'warn' ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400' :
    accent === 'sky' ? 'bg-sky-500/10 text-sky-600 dark:text-sky-400' :
    'bg-kp-soft text-kp-brand';

  return (
    <div
      onClick={onClick}
      className={`kp-card p-5 flex items-start justify-between gap-3 ${onClick ? 'cursor-pointer hover:border-kp-brand/50' : ''}`}
    >
      <div className="min-w-0">
        <p className="text-xs font-semibold text-kp-muted truncate">{title}</p>
        <p className="mt-2 font-display text-2xl font-extrabold text-kp-text tracking-tight">{value}</p>
        {subtitle && <p className="mt-1 text-xs text-kp-muted truncate">{subtitle}</p>}
      </div>
      {Icon && (
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${accentBg}`}>
          <Icon className="w-5 h-5" />
        </div>
      )}
    </div>
  );
}
