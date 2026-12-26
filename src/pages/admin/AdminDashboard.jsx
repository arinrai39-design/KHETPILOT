import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend
} from 'recharts';
import {
  Tractor, ClipboardList, ListOrdered, IndianRupee, Fuel, Wrench,
  AlertTriangle, Users, ArrowRight
} from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import KpiCard from '../../components/common/KpiCard';
import StatusBadge from '../../components/common/StatusBadge';
import CallButton from '../../components/common/CallButton';
import { formatINR } from '../../utils/format';

export default function AdminDashboard() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { data, queue } = useData();
  const navigate = useNavigate();

  const metrics = useMemo(() => {
    const availMachines = data.machines.filter((m) => m.status === 'available').length;
    const inUseMachines = data.machines.filter((m) => ['in_use', 'assigned'].includes(m.status)).length;
    const breakdownMachines = data.machines.filter((m) => m.status === 'breakdown').length;
    const pendingBookings = data.bookings.filter((b) => ['new', 'under_review', 'queued'].includes(b.status)).length;
    const activeJobs = data.jobs.filter((j) => ['pending', 'in_progress'].includes(j.status)).length;
    const totalRevenue = data.farmer_ledger.reduce((s, l) => s + Number(l.debit || 0), 0);
    const totalPaid = data.farmer_ledger.reduce((s, l) => s + Number(l.credit || 0), 0);
    const outstandingDues = Math.max(0, totalRevenue - totalPaid);
    const dieselCost = data.fuel_logs.reduce((s, f) => s + Number(f.total_cost || 0), 0);
    const maintenanceCost = data.maintenance_records.reduce((s, m) => s + Number(m.total_cost || 0), 0);
    return {
      availMachines, inUseMachines, breakdownMachines, pendingBookings, activeJobs,
      totalRevenue, outstandingDues, dieselCost, maintenanceCost
    };
  }, [data]);

  const openBreakdowns = data.breakdown_reports.filter((b) => b.status !== 'cleared');

  const villageDues = useMemo(() => {
    return data.villages
      .map((v) => {
        const vFarmerIds = data.farmers.filter((f) => f.village_id === v.id).map((f) => f.id);
        const due = data.farmer_ledger
          .filter((l) => vFarmerIds.includes(l.farmer_id))
          .reduce((s, l) => s + Number(l.debit || 0) - Number(l.credit || 0), 0);
        return { name: isHi ? v.name_hi : v.name, due: Math.max(0, due) };
      })
      .filter((x) => x.due > 0)
      .sort((a, b) => b.due - a.due);
  }, [data, isHi]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-kp-text">{t('admin.commandCenter')}</h1>
          <p className="text-sm text-kp-muted mt-0.5">{t('admin.commandSub')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => navigate('/admin/bookings')} className="kp-btn-primary text-xs">
            <ClipboardList className="w-4 h-4" />
            <span>{t('admin.logMissedCall')}</span>
          </button>
          <button type="button" onClick={() => navigate('/admin/queue')} className="kp-btn-secondary text-xs">
            <ListOrdered className="w-4 h-4" />
            <span>{t('nav.queue')} ({queue.length})</span>
          </button>
        </div>
      </div>

      {/* Breakdown Alert Banner */}
      {openBreakdowns.length > 0 && (
        <div className="rounded-2xl border border-red-500/35 bg-red-500/10 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-bold text-red-700 dark:text-red-300">
                {openBreakdowns.length} {isHi ? 'सक्रिय ब्रेकडाउन — मशीन अनुपलब्ध है' : 'Active Breakdown — Machine Locked Unavailable'}
              </p>
              <p className="text-xs text-red-700/80 dark:text-red-200/80 mt-0.5">{openBreakdowns[0].symptom}</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <CallButton phone={openBreakdowns[0].mechanic_phone} label={t('common.callMechanic')} variant="secondary" size="sm" />
            <button type="button" onClick={() => navigate('/admin/maintenance')} className="kp-btn-secondary text-xs py-1.5">
              {t('common.viewAll')}
            </button>
          </div>
        </div>
      )}

      {/* Primary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title={t('admin.availableMachines')} value={`${metrics.availMachines} / ${data.machines.length}`} subtitle={`${metrics.inUseMachines} ${isHi ? 'काम पर' : 'in use'} • ${metrics.breakdownMachines} ${isHi ? 'ब्रेकडाउन' : 'breakdown'}`} icon={Tractor} onClick={() => navigate('/admin/fleet')} />
        <KpiCard title={t('admin.pendingRequests')} value={metrics.pendingBookings} subtitle={`${t('admin.queueSize')}: ${queue.length}`} icon={ListOrdered} accent="warn" onClick={() => navigate('/admin/queue')} />
        <KpiCard title={t('admin.totalRevenue')} value={formatINR(metrics.totalRevenue)} subtitle={`${isHi ? 'चालू काम' : 'Active Jobs'}: ${metrics.activeJobs}`} icon={IndianRupee} onClick={() => navigate('/admin/khata')} />
        <KpiCard title={t('admin.outstandingDues')} value={formatINR(metrics.outstandingDues)} subtitle={`${data.farmers.length} ${t('nav.farmers')}`} icon={Users} accent="danger" onClick={() => navigate('/admin/khata')} />
      </div>

      {/* Secondary KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard title={t('admin.dieselCost')} value={formatINR(metrics.dieselCost)} subtitle={`${data.fuel_logs.length} ${isHi ? 'एंट्री' : 'logs'}`} icon={Fuel} accent="sky" onClick={() => navigate('/admin/fuel')} />
        <KpiCard title={t('admin.maintenanceCost')} value={formatINR(metrics.maintenanceCost)} subtitle={`${data.maintenance_records.length} ${isHi ? 'सर्विस रिकॉर्ड' : 'records'}`} icon={Wrench} accent="warn" onClick={() => navigate('/admin/maintenance')} />
        <KpiCard
          title={isHi ? 'आगामी EMI' : 'Upcoming EMIs'}
          value={data.loans.length}
          subtitle={data.loans[0] ? `${formatINR(data.loans[0].emi_amount)} • ${data.loans[0].next_due_date}` : '—'}
          icon={IndianRupee}
          onClick={() => navigate('/admin/finance')}
        />
        <KpiCard
          title={isHi ? '40% सब्सिडी दावा' : '40% Harvester Subsidy'}
          value={formatINR(data.subsidy_claims[0]?.claimed_amount || 0)}
          subtitle={t(`status.${data.subsidy_claims[0]?.status || 'submitted'}`)}
          icon={Tractor}
          accent="sky"
          onClick={() => navigate('/admin/finance')}
        />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 kp-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-base text-kp-text">
              {isHi ? 'मासिक आय बनाम डीज़ल और रखरखाव खर्च' : 'Revenue vs Diesel & Maintenance Trend'}
            </h2>
            <span className="text-[11px] text-kp-muted">{isHi ? 'प्रतिनिधि मौसमी डेटा' : 'Seasonal overview'}</span>
          </div>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.monthly_metrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--kp-border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: 'var(--kp-muted)', fontSize: 12 }} />
                <YAxis tick={{ fill: 'var(--kp-muted)', fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip
                  formatter={(value) => formatINR(value)}
                  contentStyle={{ backgroundColor: 'var(--kp-surface)', borderColor: 'var(--kp-border)', borderRadius: 12, color: 'var(--kp-text)' }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="revenue" name={isHi ? 'आय' : 'Revenue'} fill="#24834A" radius={[6, 6, 0, 0]} />
                <Bar dataKey="diesel" name={isHi ? 'डीज़ल' : 'Diesel'} fill="#0EA5E9" radius={[6, 6, 0, 0]} />
                <Bar dataKey="maintenance" name={isHi ? 'रखरखाव' : 'Maintenance'} fill="#F59E0B" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 kp-card p-5 flex flex-col">
          <h2 className="font-display font-bold text-base text-kp-text mb-4">
            {isHi ? 'गाँव-वार बकाया राशि' : 'Village-Wise Outstanding Dues'}
          </h2>
          <div className="space-y-3 flex-1">
            {villageDues.map((v) => (
              <div key={v.name} className="space-y-1">
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-kp-text">{v.name}</span>
                  <span className="text-red-600 dark:text-red-400">{formatINR(v.due)}</span>
                </div>
                <div className="h-2 rounded-full bg-kp-elevated overflow-hidden">
                  <div
                    className="h-full rounded-full bg-kp-brand"
                    style={{ width: `${Math.min(100, (v.due / Math.max(1, villageDues[0]?.due || 1)) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          <button
            type="button"
            onClick={() => navigate('/admin/khata')}
            className="mt-4 inline-flex items-center justify-center gap-1.5 text-xs font-bold text-kp-brand hover:underline"
          >
            <span>{t('nav.khata')}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Live Queue Snapshot */}
      <div className="kp-card overflow-hidden">
        <div className="px-5 py-4 border-b border-kp-border flex items-center justify-between">
          <h2 className="font-display font-bold text-base text-kp-text">{t('nav.queue')}</h2>
          <button type="button" onClick={() => navigate('/admin/queue')} className="text-xs font-bold text-kp-brand hover:underline">
            {t('common.viewAll')} →
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-kp-elevated text-kp-muted text-xs">
              <tr>
                <th className="px-4 py-3">#</th>
                <th className="px-4 py-3">{t('nav.farmers')}</th>
                <th className="px-4 py-3">{t('common.village')}</th>
                <th className="px-4 py-3">{isHi ? 'मशीन' : 'Machine'}</th>
                <th className="px-4 py-3">{t('common.status')}</th>
                <th className="px-4 py-3">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kp-border">
              {queue.slice(0, 5).map((q) => (
                <tr key={q.booking_id} className="hover:bg-kp-elevated/50">
                  <td className="px-4 py-3 font-bold text-kp-brand">#{q.queue_position}</td>
                  <td className="px-4 py-3 font-semibold text-kp-text">{q.farmer_name}</td>
                  <td className="px-4 py-3 text-kp-muted">{isHi ? q.village_name_hi : q.village_name}</td>
                  <td className="px-4 py-3 text-kp-text">{isHi ? q.machine_type_name_hi : q.machine_type_name}</td>
                  <td className="px-4 py-3"><StatusBadge status={q.status} /></td>
                  <td className="px-4 py-3">
                    <CallButton phone={q.farmer_phone} label={t('common.callNow')} variant="ghost" size="sm" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
