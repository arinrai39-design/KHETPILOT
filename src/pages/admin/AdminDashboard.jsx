import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, CartesianGrid, Legend
} from 'recharts';
import {
  Tractor, ClipboardList, ListOrdered, IndianRupee, Wrench,
  AlertTriangle, Users, TrendingUp, TrendingDown, RefreshCw,
  BarChart3, Radio, Download, ArrowUpRight
} from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import KpiCard from '../../components/common/KpiCard';
import StatusBadge from '../../components/common/StatusBadge';
import CallButton from '../../components/common/CallButton';
import {
  computeErpAnalytics, fetchLiveErpSnapshot, getDateBounds, subscribeErpRealtime
} from '../../services/analyticsService';
import { formatINR } from '../../utils/format';

const DONUT_COLORS = ['#059669', '#0284C7', '#475569', '#D97706', '#94A3B8'];

export default function AdminDashboard() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { isSupabaseConfigured } = useAuth();
  const { data, queue } = useData();
  const navigate = useNavigate();

  const [dateRange, setDateRange] = useState('this_year');
  const [liveSnap, setLiveSnap] = useState(null);
  const [loadingSnap, setLoadingSnap] = useState(false);

  const loadSnapshot = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setLoadingSnap(true);
    const snap = await fetchLiveErpSnapshot();
    if (snap) setLiveSnap(snap);
    setLoadingSnap(false);
  }, [isSupabaseConfigured]);

  useEffect(() => {
    loadSnapshot();
    if (!isSupabaseConfigured) return;
    const unsub = subscribeErpRealtime(() => {
      loadSnapshot();
    });
    return unsub;
  }, [loadSnapshot, isSupabaseConfigured]);

  const source = isSupabaseConfigured
    ? (liveSnap || { farmers: [], operators: [], machines: [], machine_types: [], villages: [], bookings: [], payments: [], farmer_ledger: [], fuel_logs: [], maintenance_records: [] })
    : data;
  const bounds = useMemo(() => getDateBounds(dateRange), [dateRange]);
  const analytics = useMemo(() => computeErpAnalytics(source, bounds, i18n.language), [source, bounds, i18n.language]);
  const k = analytics.kpis;
  const openBreakdowns = (data.breakdown_reports || []).filter((b) => b.status !== 'cleared');

  const bookingRows = useMemo(() => {
    const list = source.bookings || [];
    return list.slice(0, 8);
  }, [source.bookings]);

  const exportCsv = () => {
    const rows = [
      ['Booking Code', 'Farmer', 'Date', 'Crop', 'Status', 'Estimated Amount'],
      ...bookingRows.map((b) => [
        b.booking_code || b.id,
        b.farmer_name || '',
        b.preferred_date || '',
        b.crop || '',
        b.status || '',
        b.estimated_amount || 0
      ])
    ];
    const csv = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `khetpilot-bookings-${dateRange}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Clean EcoTrack-style Page Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-kp-text">
            {t('admin.commandCenter')}
          </h1>
          <p className="text-sm text-kp-muted mt-1">
            {isHi
              ? 'आपकी कृषि मशीनरी, बुकिंग, भुगतान और शुद्ध लाभ का लाइव विश्लेषण।'
              : 'Live equipment rental analytics, fleet dispatch, and real-time booking monitoring.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            aria-label="Date range"
            className="rounded-xl border border-kp-border bg-kp-surface px-3 py-2 text-xs font-semibold text-kp-text focus:outline-none focus:ring-2 focus:ring-emerald-500/25"
          >
            <option value="today">{isHi ? 'आज' : 'Today'}</option>
            <option value="7d">{isHi ? '7 दिन' : '7 Days'}</option>
            <option value="30d">{isHi ? '30 दिन' : '30 Days'}</option>
            <option value="this_month">{isHi ? 'इस माह' : 'This Month'}</option>
            <option value="this_year">{isHi ? 'इस वर्ष' : 'This Year'}</option>
          </select>

          {isSupabaseConfigured && (
            <button
              type="button"
              onClick={loadSnapshot}
              title={isHi ? 'डेटा रीफ्रेश करें' : 'Refresh live data'}
              className="w-9 h-9 rounded-xl border border-kp-border bg-kp-surface flex items-center justify-center text-kp-muted hover:text-kp-text hover:bg-kp-elevated transition"
            >
              <RefreshCw className={`w-4 h-4 ${loadingSnap ? 'animate-spin' : ''}`} />
            </button>
          )}

          <button type="button" onClick={exportCsv} className="kp-btn-secondary py-2 px-3.5 text-xs">
            <Download className="w-3.5 h-3.5" />
            <span>{isHi ? `CSV निर्यात (${bookingRows.length})` : `Export CSV (${bookingRows.length})`}</span>
          </button>

          <button type="button" onClick={() => navigate('/admin/live')} className="kp-btn-primary py-2 px-3.5 text-xs">
            <Radio className="w-3.5 h-3.5" />
            <span>{t('khettrack.liveOps')}</span>
          </button>
        </div>
      </div>

      {openBreakdowns.length > 0 && !isSupabaseConfigured && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-50 dark:bg-rose-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-rose-700 dark:text-rose-300">
                {openBreakdowns.length} {isHi ? 'सक्रिय ब्रेकडाउन' : 'Active Breakdown'}
              </p>
              <p className="text-xs text-rose-700/80 dark:text-rose-200/80 mt-0.5">{openBreakdowns[0].symptom}</p>
            </div>
          </div>
          <CallButton phone={openBreakdowns[0].mechanic_phone} label={t('common.callMechanic')} variant="secondary" size="sm" />
        </div>
      )}

      {/* Primary 4-column KPI row (matches EcoTrack visual rhythm) */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <KpiCard
          title={isHi ? 'कुल बुकिंग' : 'Total Bookings'}
          value={k.totalBookings}
          subtitle={isHi ? 'इस अवधि के सभी रिकॉर्ड' : 'Records in selected range'}
          icon={ClipboardList}
          accent="sky"
          onClick={() => navigate('/admin/bookings')}
        />
        <KpiCard
          title={isHi ? 'लंबित बुकिंग' : 'Pending Backlog'}
          value={k.pendingBookings}
          subtitle={isHi ? 'कतार या आवंटन बाकी' : 'Queued or awaiting assignment'}
          icon={ListOrdered}
          accent="warn"
          onClick={() => navigate('/admin/queue')}
        />
        <KpiCard
          title={isHi ? 'कुल राजस्व' : 'Total Revenue'}
          value={formatINR(k.totalRevenue)}
          subtitle={isHi ? `शुद्ध लाभ: ${formatINR(k.netProfit)}` : `Net profit: ${formatINR(k.netProfit)}`}
          icon={IndianRupee}
          accent="brand"
          onClick={() => navigate('/admin/analytics')}
        />
        <KpiCard
          title={isHi ? 'बकाया भुगतान' : 'Outstanding Dues'}
          value={formatINR(k.outstandingPayments)}
          subtitle={isHi ? `${k.availableMachines}/${k.totalMachines} मशीनें उपलब्ध` : `${k.availableMachines}/${k.totalMachines} machines ready`}
          icon={AlertTriangle}
          accent="danger"
          onClick={() => navigate('/admin/khata')}
        />
      </section>

      {/* Secondary ERP Metrics Row */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <KpiCard title={isHi ? 'कुल किसान' : 'Farmers'} value={k.totalFarmers} icon={Users} accent="brand" onClick={() => navigate('/admin/farmers')} />
        <KpiCard title={isHi ? 'ऑपरेटर' : 'Operators'} value={k.activeOperators} icon={Users} accent="sky" onClick={() => navigate('/admin/team')} />
        <KpiCard title={isHi ? 'कुल मशीनें' : 'Machines'} value={k.totalMachines} icon={Tractor} accent="brand" onClick={() => navigate('/admin/fleet')} />
        <KpiCard title={isHi ? 'उपलब्ध' : 'Available'} value={k.availableMachines} icon={Tractor} accent="lime" onClick={() => navigate('/admin/fleet')} />
        <KpiCard title={isHi ? 'मासिक खर्च' : 'Expenses'} value={formatINR(k.monthlyExpenses)} icon={Wrench} accent="warn" onClick={() => navigate('/admin/fuel')} />
        <KpiCard
          title={isHi ? 'शुद्ध लाभ' : 'Net Profit'}
          value={formatINR(k.netProfit)}
          icon={k.netProfit >= 0 ? TrendingUp : TrendingDown}
          accent={k.netProfit >= 0 ? 'brand' : 'danger'}
          onClick={() => navigate('/admin/analytics')}
        />
      </section>

      {/* Primary Charts Row: Velocity Line Chart (7 cols) + Donut Breakdown (5 cols) */}
      <section className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 kp-card p-5 sm:p-6 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="font-display font-bold text-base text-kp-text">
                {isHi ? 'राजस्व बनाम खर्च गति' : 'Revenue vs Expenses Velocity'}
              </h2>
              <p className="text-xs text-kp-muted mt-0.5">
                {isHi ? 'मासिक आय और संचालन लागत का तुलनात्मक ग्राफ' : 'Time-series from database records'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin/analytics')}
              className="text-xs font-semibold text-kp-brand hover:underline inline-flex items-center gap-1 shrink-0"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>{isHi ? 'सभी 8 चार्ट' : 'All 8 Charts'}</span>
            </button>
          </div>
          {analytics.monthlySeries.length === 0 ? (
            <div className="h-[260px] rounded-xl bg-kp-elevated/50 border border-dashed border-kp-border flex items-center justify-center text-sm text-kp-muted text-center px-6">
              {isHi
                ? 'इस समय अवधि में अभी कोई लेन-देन डेटा उपलब्ध नहीं है।'
                : 'No live revenue or expense rows recorded in this date range yet.'}
            </div>
          ) : (
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.monthlySeries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--kp-border)" vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: 'var(--kp-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: 'var(--kp-muted)', fontSize: 11 }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                  <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ backgroundColor: 'var(--kp-surface)', borderColor: 'var(--kp-border)', borderRadius: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="revenue" stroke="#059669" strokeWidth={2.5} dot={{ r: 3 }} name={isHi ? 'राजस्व' : 'Revenue'} />
                  <Line type="monotone" dataKey="expenses" stroke="#0284C7" strokeWidth={2.5} dot={{ r: 3 }} name={isHi ? 'खर्च' : 'Expenses'} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 kp-card p-5 sm:p-6 flex flex-col">
          <div className="mb-4">
            <h2 className="font-display font-bold text-base text-kp-text">
              {isHi ? 'मशीन स्थिति विभाजन' : 'Fleet Status Breakdown'}
            </h2>
            <p className="text-xs text-kp-muted mt-0.5">
              {isHi ? 'वर्तमान फ्लीट उपलब्धता वितरण' : 'Live distribution across machinery'}
            </p>
          </div>
          {analytics.machineUtilizationData.length === 0 ? (
            <div className="h-[260px] rounded-xl bg-kp-elevated/50 border border-dashed border-kp-border flex items-center justify-center text-sm text-kp-muted">
              {t('common.noData')}
            </div>
          ) : (
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.machineUtilizationData}
                    dataKey="count"
                    nameKey="name"
                    innerRadius={62}
                    outerRadius={92}
                    paddingAngle={3}
                  >
                    {analytics.machineUtilizationData.map((entry, idx) => (
                      <Cell key={entry.name} fill={DONUT_COLORS[idx % DONUT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ backgroundColor: 'var(--kp-surface)', borderColor: 'var(--kp-border)', borderRadius: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </section>

      {/* Village/Utilization Bar Chart (EcoTrack Hotspot Rhythm) */}
      {analytics.machineUtilizationData.length > 0 && (
        <section className="kp-card p-5 sm:p-6">
          <div className="mb-4">
            <h2 className="font-display font-bold text-base text-kp-text">
              {isHi ? 'उपकरण उपयोग सारांश' : 'Fleet Utilization Overview'}
            </h2>
            <p className="text-xs text-kp-muted mt-0.5">
              {isHi ? 'स्थिति के अनुसार कुल मशीनों की संख्या' : 'Active vs available machines across fleet'}
            </p>
          </div>
          <div className="h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.machineUtilizationData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--kp-border)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: 'var(--kp-muted)', fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fill: 'var(--kp-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--kp-surface)', borderColor: 'var(--kp-border)', borderRadius: 12 }} />
                <Bar dataKey="count" fill="#059669" radius={[8, 8, 0, 0]} maxBarSize={56} name={isHi ? 'मशीन संख्या' : 'Machines'} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* Clean EcoTrack-style Dispatch & Queue Table */}
      <div className="kp-card overflow-hidden">
        <div className="px-5 sm:px-6 py-4 border-b border-kp-border flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-base text-kp-text">
              {isSupabaseConfigured
                ? (isHi ? 'हाल की बुकिंग व डिस्पैच' : 'Booking Dispatch & Triage')
                : t('nav.queue')}
            </h2>
            <p className="text-xs text-kp-muted mt-0.5">
              {isHi ? 'किसानों की बुकिंग देखें, कॉल करें और मशीन आवंटित करें।' : 'Inspect bookings, contact farmers, or jump to queue assignment.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate(isSupabaseConfigured ? '/admin/bookings' : '/admin/queue')}
            className="kp-btn-secondary py-1.5 px-3 text-xs"
          >
            <span>{t('common.viewAll')}</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-kp-elevated/60 text-kp-muted text-[11px] uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3">{isSupabaseConfigured ? (isHi ? 'कोड' : 'Booking') : '#'}</th>
                <th className="px-5 py-3">{t('nav.farmers')}</th>
                <th className="px-5 py-3">{isHi ? 'दिनांक / गाँव' : 'Date / Village'}</th>
                <th className="px-5 py-3">{t('common.status')}</th>
                <th className="px-5 py-3 text-right">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kp-border">
              {!isSupabaseConfigured ? (
                queue.slice(0, 6).map((q) => (
                  <tr key={q.booking_id} className="hover:bg-kp-elevated/40 transition">
                    <td className="px-5 py-3.5 font-bold text-kp-brand tabular-nums">#{q.queue_position}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-kp-text">{q.farmer_name}</p>
                      <p className="text-xs text-kp-muted">{isHi ? q.machine_type_name_hi : q.machine_type_name}</p>
                    </td>
                    <td className="px-5 py-3.5 text-kp-muted text-xs">{isHi ? q.village_name_hi : q.village_name}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={q.status} /></td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <CallButton phone={q.farmer_phone} label={t('common.callNow')} variant="secondary" size="sm" />
                        <button type="button" onClick={() => navigate('/admin/queue')} className="kp-btn-secondary py-1.5 px-3 text-xs">
                          <span>{isHi ? 'देखें' : 'View'}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : bookingRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-sm text-kp-muted">
                    {t('common.noData')}
                  </td>
                </tr>
              ) : (
                bookingRows.map((b) => (
                  <tr key={b.id} className="hover:bg-kp-elevated/40 transition">
                    <td className="px-5 py-3.5 font-semibold text-kp-text">{b.booking_code || String(b.id).slice(0, 8)}</td>
                    <td className="px-5 py-3.5">
                      <p className="font-semibold text-kp-text">{b.farmer_name || '—'}</p>
                      <p className="text-xs text-kp-muted">{b.crop || '—'}</p>
                    </td>
                    <td className="px-5 py-3.5 text-xs text-kp-muted">{b.preferred_date || '—'}</td>
                    <td className="px-5 py-3.5"><StatusBadge status={b.status} /></td>
                    <td className="px-5 py-3.5 text-right">
                      <button type="button" onClick={() => navigate('/admin/bookings')} className="kp-btn-secondary py-1.5 px-3 text-xs">
                        <span>{isHi ? 'देखें' : 'View'}</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
