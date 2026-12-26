import React from 'react';
import { useTranslation } from 'react-i18next';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, BarChart, Bar
} from 'recharts';
import { useData } from '../../contexts/DataContext';
import { formatINR } from '../../utils/format';

const COLORS = ['#24834A', '#0EA5E9', '#F59E0B', '#EF4444'];

export default function AnalyticsPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { data } = useData();

  const fleetStatusData = [
    { name: t('status.available'), value: data.machines.filter((m) => m.status === 'available').length },
    { name: t('status.in_use'), value: data.machines.filter((m) => ['in_use', 'assigned'].includes(m.status)).length },
    { name: t('status.maintenance'), value: data.machines.filter((m) => m.status === 'maintenance').length },
    { name: t('status.breakdown'), value: data.machines.filter((m) => m.status === 'breakdown').length }
  ].filter((x) => x.value > 0);

  const operatorLoad = data.operators.slice(0, 8).map((op) => ({
    name: op.full_name.split(' ')[0],
    hours: op.hours_this_month
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-extrabold text-kp-text">{t('nav.analytics')}</h1>
        <p className="text-xs text-kp-muted mt-0.5">
          {isHi ? 'खरीफ (सोयाबीन) व रबी (गेहूँ) मौसमी विश्लेषण, मशीन उपयोग और ऑपरेटर कार्यभार' : 'Seasonal soybean/wheat performance, fleet utilization & operator workload'}
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-8 kp-card p-5">
          <h2 className="font-display font-bold text-base text-kp-text mb-4">
            {isHi ? 'मासिक बुकिंग मांग और राजस्व' : 'Monthly Booking Demand & Revenue'}
          </h2>
          <div className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.monthly_metrics}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--kp-border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: 'var(--kp-muted)', fontSize: 12 }} />
                <YAxis tick={{ fill: 'var(--kp-muted)', fontSize: 11 }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(v) => formatINR(v)} contentStyle={{ backgroundColor: 'var(--kp-surface)', borderColor: 'var(--kp-border)', borderRadius: 12 }} />
                <Line type="monotone" dataKey="revenue" stroke="#24834A" strokeWidth={3} dot={{ r: 4 }} name={isHi ? 'राजस्व' : 'Revenue'} />
                <Line type="monotone" dataKey="diesel" stroke="#0EA5E9" strokeWidth={2.5} dot={{ r: 3 }} name={isHi ? 'डीज़ल' : 'Diesel'} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 kp-card p-5">
          <h2 className="font-display font-bold text-base text-kp-text mb-4">
            {isHi ? 'मशीन स्थिति वितरण' : 'Fleet Status Breakdown'}
          </h2>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={fleetStatusData} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={3}>
                  {fleetStatusData.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: 'var(--kp-surface)', borderColor: 'var(--kp-border)', borderRadius: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-3 justify-center text-xs mt-2">
            {fleetStatusData.map((item, idx) => (
              <span key={item.name} className="inline-flex items-center gap-1.5 text-kp-muted">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                {item.name} ({item.value})
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="kp-card p-5">
        <h2 className="font-display font-bold text-base text-kp-text mb-4">
          {isHi ? 'ऑपरेटर कार्यभार (घंटे / माह)' : 'Operator Workload (Hours / Month)'}
        </h2>
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={operatorLoad}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--kp-border)" vertical={false} />
              <XAxis dataKey="name" tick={{ fill: 'var(--kp-muted)', fontSize: 12 }} />
              <YAxis tick={{ fill: 'var(--kp-muted)', fontSize: 11 }} />
              <Tooltip contentStyle={{ backgroundColor: 'var(--kp-surface)', borderColor: 'var(--kp-border)', borderRadius: 12 }} />
              <Bar dataKey="hours" fill="#24834A" radius={[6, 6, 0, 0]} name={isHi ? 'घंटे' : 'Hours'} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
