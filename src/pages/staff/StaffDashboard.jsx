import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ClipboardList, Tractor, IndianRupee, Clock, CheckCircle2, AlertTriangle, Plus
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import KpiCard from '../../components/common/KpiCard';
import StatusBadge from '../../components/common/StatusBadge';
import CallButton from '../../components/common/CallButton';
import { formatINR, todayISO } from '../../utils/format';

export default function StaffDashboard() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user } = useAuth();
  const { data } = useData();
  const navigate = useNavigate();
  const [tab, setTab] = useState('pending'); // pending | today | completed

  const today = todayISO();

  const summary = useMemo(() => {
    const todaysBookings = data.bookings.filter((b) => b.preferred_date === today);
    const newRequests = data.bookings.filter((b) => b.status === 'new');
    const pendingConfirm = data.bookings.filter((b) => ['under_review', 'queued'].includes(b.status));
    const completed = data.bookings.filter((b) => b.status === 'completed');
    const availableMachines = data.machines.filter((m) => m.status === 'available').length;
    const todayPayments = data.farmer_ledger
      .filter((l) => l.entry_date === today && Number(l.credit) > 0)
      .reduce((s, l) => s + Number(l.credit || 0), 0);
    const totalDue = Math.max(
      0,
      data.farmer_ledger.reduce((s, l) => s + Number(l.debit || 0) - Number(l.credit || 0), 0)
    );
    return {
      todaysBookings,
      newRequests,
      pendingConfirm,
      pendingAll: [...newRequests, ...pendingConfirm],
      completed,
      availableMachines,
      todayPayments,
      totalDue
    };
  }, [data, today]);

  const activeRows = tab === 'today'
    ? summary.todaysBookings
    : tab === 'completed'
      ? summary.completed
      : summary.pendingAll;

  return (
    <div className="space-y-6">
      {/* Clean EcoTrack-style Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-kp-text">
            {isHi ? 'संचालन डेस्क' : 'Operations Desk'} · {(user?.full_name || 'Staff').split(' ')[0]}
          </h1>
          <p className="text-sm text-kp-muted mt-1">
            {isHi
              ? 'आज की बुकिंग, पुष्टि, मशीन आवंटन और दैनिक भुगतान संग्रह।'
              : 'Claim booking requests, confirm schedules, assign equipment, and collect payments.'}
          </p>
        </div>
        <button type="button" onClick={() => navigate('/staff/bookings')} className="kp-btn-primary text-xs shrink-0">
          <Plus className="w-4 h-4" />
          <span>{t('admin.logMissedCall')}</span>
        </button>
      </div>

      {/* 4 Crisp EcoTrack KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title={isHi ? 'आज की बुकिंग' : "Today's Bookings"}
          value={summary.todaysBookings.length}
          subtitle={isHi ? 'आज निर्धारित' : 'Scheduled for today'}
          icon={Clock}
          accent="sky"
          onClick={() => setTab('today')}
        />
        <KpiCard
          title={isHi ? 'पुष्टि बाकी' : 'Pending Queue'}
          value={summary.pendingAll.length}
          subtitle={isHi ? `${summary.newRequests.length} नए अनुरोध` : `${summary.newRequests.length} new requests`}
          icon={AlertTriangle}
          accent="warn"
          onClick={() => setTab('pending')}
        />
        <KpiCard
          title={t('admin.availableMachines')}
          value={summary.availableMachines}
          subtitle={`${data.machines.length} ${isHi ? 'कुल मशीनें' : 'total fleet'}`}
          icon={Tractor}
          accent="danger"
          onClick={() => navigate('/staff/fleet')}
        />
        <KpiCard
          title={isHi ? 'आज का संग्रह' : "Today's Collection"}
          value={formatINR(summary.todayPayments)}
          subtitle={`${t('admin.outstandingDues')}: ${formatINR(summary.totalDue)}`}
          icon={IndianRupee}
          accent="brand"
          onClick={() => navigate('/staff/khata')}
        />
      </section>

      {/* Segmented Pill Tabs (Exact EcoTrack Staff Style) */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('pending')}
          className={`kp-pill-tab ${tab === 'pending' ? 'kp-pill-tab-active' : 'kp-pill-tab-inactive'}`}
        >
          {isHi ? 'लंबित कतार' : 'Pending Queue'} ({summary.pendingAll.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('today')}
          className={`kp-pill-tab ${tab === 'today' ? 'kp-pill-tab-active' : 'kp-pill-tab-inactive'}`}
        >
          {isHi ? 'आज की बुकिंग' : "Today's Tasks"} ({summary.todaysBookings.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('completed')}
          className={`kp-pill-tab ${tab === 'completed' ? 'kp-pill-tab-active' : 'kp-pill-tab-inactive'}`}
        >
          {isHi ? 'पूर्ण बुकिंग' : 'Completed'} ({summary.completed.length})
        </button>
      </div>

      {/* Clean Task List Container */}
      <div className="kp-card overflow-hidden">
        {activeRows.length === 0 ? (
          <div className="py-14 px-6 flex flex-col items-center justify-center text-center gap-2">
            <div className="w-12 h-12 rounded-full bg-emerald-50 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 flex items-center justify-center">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <p className="font-display font-bold text-base text-kp-text">
              {isHi ? 'इस सूची में कोई कार्य नहीं है' : 'No tasks in this view'}
            </p>
            <p className="text-xs text-kp-muted max-w-sm">
              {isHi
                ? 'अन्य टैब देखें या नया कॉल बुकिंग अनुरोध दर्ज करें।'
                : 'Switch tabs to check queued requests or completed bookings.'}
            </p>
          </div>
        ) : (
          <div className="divide-y divide-kp-border">
            {activeRows.map((b) => {
              const v = data.villages.find((x) => x.id === b.village_id);
              return (
                <div key={b.id} className="px-5 py-4 flex flex-wrap items-center justify-between gap-3 hover:bg-kp-elevated/40 transition">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={b.status} />
                      <span className="text-xs font-semibold text-kp-muted">{b.booking_code}</span>
                    </div>
                    <p className="font-display text-sm sm:text-base font-bold text-kp-text mt-1 truncate">
                      {b.farmer_name}
                    </p>
                    <p className="text-xs text-kp-muted mt-0.5">
                      {isHi ? v?.name_hi : v?.name} • {b.preferred_date} • {b.crop || b.source}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <CallButton phone={b.farmer_phone} label="" size="sm" variant="secondary" />
                    <button
                      type="button"
                      onClick={() => navigate('/staff/bookings')}
                      className="kp-btn-secondary py-1.5 px-3 text-xs"
                    >
                      <ClipboardList className="w-3.5 h-3.5" />
                      <span>{isHi ? 'प्रबंधित करें' : 'Manage'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
