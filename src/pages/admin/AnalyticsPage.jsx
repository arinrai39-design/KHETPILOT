import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ResponsiveContainer, LineChart, Line, BarChart, Bar, AreaChart, Area,
  PieChart, Pie, Cell, XAxis, YAxis, Tooltip, CartesianGrid, Legend
} from 'recharts';
import { RefreshCw, Database } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import {
  computeErpAnalytics, fetchLiveErpSnapshot, getDateBounds, subscribeErpRealtime
} from '../../services/analyticsService';
import { formatINR } from '../../utils/format';

const COLORS = ['#24834A', '#0EA5E9', '#F59E0B', '#EF4444', '#8B5CF6', '#14B8A6'];

function ChartCard({ title, empty, children, span = 'lg:col-span-6' }) {
  return (
    <div className={`${span} kp-card p-5 flex flex-col`}>
      <h2 className="font-display font-bold text-base text-kp-text mb-4">{title}</h2>
      {empty ? (
        <div className="h-[250px] flex items-center justify-center text-xs text-kp-muted text-center px-4">
          No database rows available for this date range yet.
        </div>
      ) : (
        <div className="h-[250px] w-full">{children}</div>
      )}
    </div>
  );
}

export default function AnalyticsPage() {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { isSupabaseConfigured } = useAuth();
  const { data } = useData();

  const [range, setRange] = useState('this_year');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const [liveSnap, setLiveSnap] = useState(null);
  const [loading, setLoading] = useState(false);

  const loadSnapshot = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setLoading(true);
    const snap = await fetchLiveErpSnapshot();
    if (snap) setLiveSnap(snap);
    setLoading(false);
  }, [isSupabaseConfigured]);

  useEffect(() => {
    loadSnapshot();
    if (!isSupabaseConfigured) return;
    return subscribeErpRealtime(() => loadSnapshot());
  }, [loadSnapshot, isSupabaseConfigured]);

  const source = isSupabaseConfigured
    ? (liveSnap || { farmers: [], operators: [], machines: [], machine_types: [], villages: [], bookings: [], payments: [], farmer_ledger: [], fuel_logs: [], maintenance_records: [] })
    : data;

  const bounds = useMemo(() => getDateBounds(range, customStart, customEnd), [range, customStart, customEnd]);
  const a = useMemo(() => computeErpAnalytics(source, bounds, i18n.language), [source, bounds, i18n.language]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-kp-text">
            {isHi ? 'व्यापार रिपोर्ट व 8 लाइव चार्ट' : 'Reports & Live Analytics (8 Charts)'}
          </h1>
          <p className="text-xs text-kp-muted mt-0.5 flex items-center gap-1.5">
            {isSupabaseConfigured && <Database className="w-3.5 h-3.5 text-emerald-500" />}
            <span>
              {isSupabaseConfigured
                ? '100% live Supabase PostgreSQL data — zero hardcoded mock numbers'
                : 'Demo Sandbox dataset (clearly separated from live Supabase)'}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select value={range} onChange={(e) => setRange(e.target.value)} className="kp-input w-auto py-2 text-xs font-semibold">
            <option value="today">{isHi ? 'आज' : 'Today'}</option>
            <option value="7d">{isHi ? '7 दिन' : '7 Days'}</option>
            <option value="30d">{isHi ? '30 दिन' : '30 Days'}</option>
            <option value="this_month">{isHi ? 'इस माह' : 'This Month'}</option>
            <option value="this_year">{isHi ? 'इस वर्ष' : 'This Year'}</option>
            <option value="custom">{isHi ? 'कस्टम तारीख' : 'Custom Range'}</option>
          </select>
          {range === 'custom' && (
            <>
              <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} className="kp-input w-auto py-2 text-xs" />
              <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} className="kp-input w-auto py-2 text-xs" />
            </>
          )}
          {isSupabaseConfigured && (
            <button type="button" onClick={loadSnapshot} className="kp-btn-secondary py-2 px-3 text-xs">
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          )}
        </div>
      </div>

      {/* ALL 8 INTERACTIVE CHARTS */}
      <div className="grid lg:grid-cols-12 gap-5">
        {/* 1. Revenue vs Expenses (Line Chart) */}
        <ChartCard title={isHi ? '1. राजस्व बनाम खर्च (Line)' : '1. Revenue vs Expenses (Line)'} empty={a.monthlySeries.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={a.monthlySeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--kp-border)" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: 'var(--kp-muted)', fontSize: 12 }} />
              <YAxis tick={{ fill: 'var(--kp-muted)', fontSize: 11 }} />
              <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ backgroundColor: 'var(--kp-surface)', borderColor: 'var(--kp-border)', borderRadius: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line type="monotone" dataKey="revenue" stroke="#24834A" strokeWidth={3} name="Revenue" />
              <Line type="monotone" dataKey="expenses" stroke="#EF4444" strokeWidth={2.5} name="Expenses" />
            </LineChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 2. Monthly Revenue (Bar Chart) */}
        <ChartCard title={isHi ? '2. मासिक राजस्व (Bar)' : '2. Monthly Revenue (Bar)'} empty={a.monthlySeries.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={a.monthlySeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--kp-border)" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: 'var(--kp-muted)', fontSize: 12 }} />
              <YAxis tick={{ fill: 'var(--kp-muted)', fontSize: 11 }} />
              <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ backgroundColor: 'var(--kp-surface)', borderColor: 'var(--kp-border)', borderRadius: 12 }} />
              <Bar dataKey="revenue" fill="#24834A" radius={[6, 6, 0, 0]} name="Revenue" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 3. Booking Status (Donut Chart) */}
        <ChartCard title={isHi ? '3. बुकिंग स्थिति (Donut)' : '3. Booking Status (Donut)'} empty={a.bookingStatusData.length === 0} span="lg:col-span-4">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={a.bookingStatusData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                {a.bookingStatusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: 'var(--kp-surface)', borderColor: 'var(--kp-border)', borderRadius: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 4. Machine Utilization (Bar Chart) */}
        <ChartCard title={isHi ? '4. मशीन उपयोग (Bar)' : '4. Machine Utilization (Bar)'} empty={a.machineUtilizationData.length === 0} span="lg:col-span-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={a.machineUtilizationData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--kp-border)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: 'var(--kp-muted)', fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fill: 'var(--kp-muted)', fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: 'var(--kp-surface)', borderColor: 'var(--kp-border)', borderRadius: 12 }} />
              <Bar dataKey="count" fill="#0EA5E9" radius={[6, 6, 0, 0]} name="Machines" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 5. Equipment Category Distribution (Pie Chart) */}
        <ChartCard title={isHi ? '5. मशीन श्रेणी वितरण (Pie)' : '5. Equipment Categories (Pie)'} empty={a.categoryData.length === 0} span="lg:col-span-4">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={a.categoryData} dataKey="value" nameKey="name" outerRadius={80} paddingAngle={2}>
                {a.categoryData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ backgroundColor: 'var(--kp-surface)', borderColor: 'var(--kp-border)', borderRadius: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 6. Village-wise Bookings (Bar Chart) */}
        <ChartCard title={isHi ? '6. गाँव-वार बुकिंग (Bar)' : '6. Village-Wise Bookings (Bar)'} empty={a.villageBookingsData.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={a.villageBookingsData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--kp-border)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: 'var(--kp-muted)', fontSize: 11 }} />
              <YAxis allowDecimals={false} tick={{ fill: 'var(--kp-muted)', fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: 'var(--kp-surface)', borderColor: 'var(--kp-border)', borderRadius: 12 }} />
              <Bar dataKey="count" fill="#F59E0B" radius={[6, 6, 0, 0]} name="Bookings" />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 7. Payment Methods (Pie Chart) */}
        <ChartCard title={isHi ? '7. भुगतान माध्यम (Pie)' : '7. Payment Methods (Pie)'} empty={a.paymentMethodsData.length === 0}>
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={a.paymentMethodsData} dataKey="value" nameKey="name" outerRadius={80} paddingAngle={2}>
                {a.paymentMethodsData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ backgroundColor: 'var(--kp-surface)', borderColor: 'var(--kp-border)', borderRadius: 12 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* 8. Monthly Profit / Loss (Area Chart) */}
        <ChartCard title={isHi ? '8. मासिक लाभ / हानि (Area)' : '8. Monthly Profit / Loss (Area)'} empty={a.monthlySeries.length === 0} span="lg:col-span-12">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={a.monthlySeries}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--kp-border)" vertical={false} />
              <XAxis dataKey="month" tick={{ fill: 'var(--kp-muted)', fontSize: 12 }} />
              <YAxis tick={{ fill: 'var(--kp-muted)', fontSize: 11 }} />
              <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ backgroundColor: 'var(--kp-surface)', borderColor: 'var(--kp-border)', borderRadius: 12 }} />
              <Area type="monotone" dataKey="profit" stroke="#24834A" fill="#24834A" fillOpacity={0.2} strokeWidth={2.5} name="Net Profit" />
            </AreaChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>
    </div>
  );
}
