import React from 'react';
import { useTranslation } from 'react-i18next';
import { Bell, CheckCheck, History } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { formatDateTime } from '../../utils/format';

export default function NotificationsPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { data, markNotificationRead, markAllNotificationsRead } = useData();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-extrabold text-kp-text">{t('nav.notifications')}</h1>
        <button type="button" onClick={markAllNotificationsRead} className="kp-btn-secondary text-xs">
          <CheckCheck className="w-4 h-4" />
          <span>{isHi ? 'सभी पढ़ा चिह्नित करें' : 'Mark All Read'}</span>
        </button>
      </div>

      <div className="kp-card divide-y divide-kp-border overflow-hidden">
        {data.notifications.map((n) => (
          <div
            key={n.id}
            onClick={() => markNotificationRead(n.id)}
            className={`p-4 flex items-start gap-3 cursor-pointer transition ${
              n.is_read ? 'opacity-70' : 'bg-kp-soft/45'
            }`}
          >
            <Bell className={`w-5 h-5 shrink-0 mt-0.5 ${n.is_read ? 'text-kp-muted' : 'text-kp-brand'}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-kp-text">{isHi ? n.title_hi : n.title_en}</p>
              <p className="text-xs text-kp-muted mt-0.5">{isHi ? n.body_hi : n.body_en}</p>
              <p className="text-[11px] text-kp-muted mt-1">{formatDateTime(n.created_at, i18n.language)}</p>
            </div>
            {!n.is_read && <span className="w-2.5 h-2.5 rounded-full bg-kp-brand shrink-0 mt-2" />}
          </div>
        ))}
      </div>

      <div className="kp-card p-5 space-y-3">
        <h2 className="font-display font-bold text-base text-kp-text flex items-center gap-2">
          <History className="w-4 h-4 text-kp-brand" />
          {isHi ? 'ऑडिट इतिहास' : 'Recent Audit Trail'}
        </h2>
        <div className="space-y-2 text-xs">
          {(data.audit_logs || []).slice(0, 10).map((log) => (
            <div key={log.id} className="rounded-xl bg-kp-elevated px-3 py-2 flex flex-wrap justify-between gap-2">
              <span><strong>{log.action}</strong> — {log.reason}</span>
              <span className="text-kp-muted">{formatDateTime(log.created_at, i18n.language)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
