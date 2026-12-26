/**
 * Real-Database ERP Analytics Service for KHETPILOT.
 *
 * ZERO hardcoded fake numbers:
 *  - When live Supabase is connected, queries real PostgreSQL tables.
 *  - When a table has 0 rows, returns 0 / empty arrays for honest empty states.
 *  - Supports date filters: today | 7d | 30d | this_month | this_year | custom.
 */
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export function getDateBounds(range = 'this_year', customStart = '', customEnd = '') {
  const now = new Date();
  const end = new Date(now);
  end.setHours(23, 59, 59, 999);
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);

  if (range === 'today') {
    return { start: start.toISOString(), end: end.toISOString() };
  }
  if (range === '7d') {
    start.setDate(start.getDate() - 6);
    return { start: start.toISOString(), end: end.toISOString() };
  }
  if (range === '30d') {
    start.setDate(start.getDate() - 29);
    return { start: start.toISOString(), end: end.toISOString() };
  }
  if (range === 'this_month') {
    start.setDate(1);
    return { start: start.toISOString(), end: end.toISOString() };
  }
  if (range === 'custom' && customStart && customEnd) {
    const cs = new Date(`${customStart}T00:00:00`);
    const ce = new Date(`${customEnd}T23:59:59`);
    if (!Number.isNaN(cs.getTime()) && !Number.isNaN(ce.getTime())) {
      return { start: cs.toISOString(), end: ce.toISOString() };
    }
  }
  // default: this_year
  start.setMonth(0, 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

function inRange(dateStr, bounds) {
  if (!dateStr) return true;
  const ts = new Date(dateStr).getTime();
  if (Number.isNaN(ts)) return true;
  return ts >= new Date(bounds.start).getTime() && ts <= new Date(bounds.end).getTime();
}

export async function fetchLiveErpSnapshot() {
  if (!isSupabaseConfigured || !supabase) return null;

  const [
    farmersRes,
    operatorsRes,
    machinesRes,
    machineTypesRes,
    villagesRes,
    bookingsRes,
    paymentsRes,
    ledgerRes,
    fuelRes,
    maintRes
  ] = await Promise.all([
    supabase.from('farmers').select('id, village_id, status'),
    supabase.from('operators').select('id, is_available, status, full_name'),
    supabase.from('machines').select('id, asset_code, name, machine_type_id, status'),
    supabase.from('machine_types').select('id, name_en, name_hi, slug'),
    supabase.from('villages').select('id, name, name_hi'),
    supabase.from('bookings').select('id, status, village_id, machine_type_id, estimated_amount, created_at, preferred_date'),
    supabase.from('payments').select('id, amount, method, payment_date'),
    supabase.from('farmer_ledger').select('id, debit, credit, entry_date, entry_type'),
    supabase.from('fuel_logs').select('id, total_cost, filling_date, machine_id'),
    supabase.from('maintenance_records').select('id, total_cost, service_date, machine_id')
  ]);

  return {
    farmers: farmersRes.data || [],
    operators: operatorsRes.data || [],
    machines: machinesRes.data || [],
    machine_types: machineTypesRes.data || [],
    villages: villagesRes.data || [],
    bookings: bookingsRes.data || [],
    payments: paymentsRes.data || [],
    farmer_ledger: ledgerRes.data || [],
    fuel_logs: fuelRes.data || [],
    maintenance_records: maintRes.data || [],
    errors: [
      farmersRes.error, operatorsRes.error, machinesRes.error, bookingsRes.error,
      paymentsRes.error, ledgerRes.error, fuelRes.error, maintRes.error
    ].filter(Boolean).map((e) => e.message)
  };
}

/**
 * Pure computation producing all 10 ERP KPIs + all 8 interactive chart datasets.
 */
export function computeErpAnalytics(source, bounds, lang = 'en') {
  const isHi = lang === 'hi';
  const farmers = source?.farmers || [];
  const operators = source?.operators || [];
  const machines = source?.machines || [];
  const machineTypes = source?.machine_types || [];
  const villages = source?.villages || [];
  const allBookings = source?.bookings || [];
  const allPayments = source?.payments || [];
  const allLedger = source?.farmer_ledger || [];
  const allFuel = source?.fuel_logs || [];
  const allMaint = source?.maintenance_records || [];

  const bookings = allBookings.filter((b) => inRange(b.created_at || b.preferred_date, bounds));
  const payments = allPayments.filter((p) => inRange(p.payment_date, bounds));
  const ledger = allLedger.filter((l) => inRange(l.entry_date, bounds));
  const fuel = allFuel.filter((f) => inRange(f.filling_date, bounds));
  const maint = allMaint.filter((m) => inRange(m.service_date, bounds));

  const ledgerDebit = ledger.reduce((s, l) => s + Number(l.debit || 0), 0);
  const ledgerCredit = ledger.reduce((s, l) => s + Number(l.credit || 0), 0);
  const paymentSum = payments.reduce((s, p) => s + Number(p.amount || 0), 0);
  const totalRevenue = ledgerDebit > 0 ? ledgerDebit : paymentSum;

  const totalDebitAll = allLedger.reduce((s, l) => s + Number(l.debit || 0), 0);
  const totalCreditAll = allLedger.reduce((s, l) => s + Number(l.credit || 0), 0);
  const outstandingPayments = Math.max(0, totalDebitAll - totalCreditAll);

  const fuelExpense = fuel.reduce((s, f) => s + Number(f.total_cost || 0), 0);
  const maintExpense = maint.reduce((s, m) => s + Number(m.total_cost || 0), 0);
  const totalExpenses = fuelExpense + maintExpense;
  const netProfit = totalRevenue - totalExpenses;

  const kpis = {
    totalRevenue,
    totalBookings: bookings.length,
    totalFarmers: farmers.length,
    activeOperators: operators.filter((o) => o.is_available !== false && o.status !== 'inactive').length,
    totalMachines: machines.length,
    availableMachines: machines.filter((m) => m.status === 'available').length,
    pendingBookings: bookings.filter((b) => ['new', 'under_review', 'queued'].includes(b.status)).length,
    outstandingPayments,
    monthlyExpenses: totalExpenses,
    netProfit
  };

  // Monthly buckets from actual rows (last 6 months if live data sparse)
  const monthMap = new Map();
  const addBucket = (dateStr, rev, exp) => {
    if (!dateStr) return;
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return;
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
    const cur = monthMap.get(key) || { key, month: label, revenue: 0, expenses: 0, profit: 0 };
    cur.revenue += rev;
    cur.expenses += exp;
    cur.profit = cur.revenue - cur.expenses;
    monthMap.set(key, cur);
  };

  ledger.forEach((l) => {
    if (Number(l.debit) > 0) addBucket(l.entry_date, Number(l.debit), 0);
  });
  payments.forEach((p) => {
    if (ledgerDebit === 0) addBucket(p.payment_date, Number(p.amount), 0);
  });
  fuel.forEach((f) => addBucket(f.filling_date, 0, Number(f.total_cost || 0)));
  maint.forEach((m) => addBucket(m.service_date, 0, Number(m.total_cost || 0)));

  const monthlySeries = Array.from(monthMap.values()).sort((a, b) => a.key.localeCompare(b.key));

  // Chart 3: Booking Status distribution
  const statusCounts = {};
  bookings.forEach((b) => {
    statusCounts[b.status] = (statusCounts[b.status] || 0) + 1;
  });
  const bookingStatusData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));

  // Chart 4: Machine Utilization by status
  const utilCounts = { available: 0, in_use: 0, assigned: 0, maintenance: 0, breakdown: 0 };
  machines.forEach((m) => {
    if (utilCounts[m.status] !== undefined) utilCounts[m.status] += 1;
  });
  const machineUtilizationData = Object.entries(utilCounts)
    .filter(([, v]) => v > 0)
    .map(([name, count]) => ({ name, count }));

  // Chart 5: Equipment Category Distribution
  const categoryCounts = {};
  machines.forEach((m) => {
    const mt = machineTypes.find((t) => t.id === m.machine_type_id);
    const label = mt ? (isHi ? mt.name_hi : mt.name_en) : 'Other';
    categoryCounts[label] = (categoryCounts[label] || 0) + 1;
  });
  const categoryData = Object.entries(categoryCounts).map(([name, value]) => ({ name, value }));

  // Chart 6: Village-wise Bookings
  const villageCounts = {};
  bookings.forEach((b) => {
    const v = villages.find((x) => x.id === b.village_id);
    const label = v ? (isHi ? v.name_hi || v.name : v.name) : 'Unknown';
    villageCounts[label] = (villageCounts[label] || 0) + 1;
  });
  const villageBookingsData = Object.entries(villageCounts)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  // Chart 7: Payment Methods
  const methodTotals = {};
  if (payments.length > 0) {
    payments.forEach((p) => {
      const m = (p.method || 'other').toUpperCase();
      methodTotals[m] = (methodTotals[m] || 0) + Number(p.amount || 0);
    });
  } else {
    ledger
      .filter((l) => l.entry_type === 'payment' && Number(l.credit) > 0)
      .forEach((l) => {
        const desc = (l.description_en || '').toUpperCase();
        const m = desc.includes('UPI') ? 'UPI' : desc.includes('CASH') ? 'CASH' : 'OTHER';
        methodTotals[m] = (methodTotals[m] || 0) + Number(l.credit || 0);
      });
  }
  const paymentMethodsData = Object.entries(methodTotals).map(([name, value]) => ({ name, value }));

  return {
    kpis,
    monthlySeries,
    bookingStatusData,
    machineUtilizationData,
    categoryData,
    villageBookingsData,
    paymentMethodsData
  };
}

/**
 * Subscribe to live ERP table changes to auto-refresh dashboards.
 */
export function subscribeErpRealtime(onChange) {
  if (!isSupabaseConfigured || !supabase) return () => {};
  const channel = supabase
    .channel(`khetpilot_erp_${Date.now()}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'bookings' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'payments' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'farmer_ledger' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'machines' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'fuel_logs' }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'maintenance_records' }, onChange)
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
