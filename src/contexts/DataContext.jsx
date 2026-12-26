import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { loadDemoState, resetDemoState, saveDemoState } from '../services/demoStore';
import { calculateQueueRanking } from '../services/queueEngine';
import { calculateJobBilling, calculateToolSettlement, computeFarmerBalance } from '../services/billingEngine';
import { STAGE_LABEL_MAP } from '../services/trackingService';
import { todayISO, uid } from '../utils/format';
import { toCanonicalAcres } from '../utils/units';

const DataContext = createContext(null);

export function DataProvider({ children }) {
  const [state, setState] = useState(() => loadDemoState());
  const [syncStatus, setSyncStatus] = useState(isSupabaseConfigured ? 'live' : 'demo');

  // Persist demo state changes locally
  useEffect(() => {
    if (!isSupabaseConfigured) {
      saveDemoState(state);
    }
  }, [state]);

  // Hydrate core catalog & operational records when Supabase is configured
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let cancelled = false;
    (async () => {
      try {
        const [vRes, mtRes, mRes, fRes, opRes] = await Promise.all([
          supabase.from('villages').select('*').order('name'),
          supabase.from('machine_types').select('*, machine_rates(*)'),
          supabase.from('machines').select('*').order('asset_code'),
          supabase.from('farmers').select('*').order('full_name'),
          supabase.from('operators').select('*').order('operator_code')
        ]);
        if (cancelled) return;
        setState((prev) => ({
          ...prev,
          villages: vRes.data?.length ? vRes.data : prev.villages,
          machine_types: mtRes.data?.length
            ? mtRes.data.map((mt) => {
                const curRate = (mt.machine_rates || []).find((r) => r.is_current);
                return { ...mt, rate_amount: curRate?.rate_amount ?? 0, deposit_amount: curRate?.deposit_amount ?? 0 };
              })
            : prev.machine_types,
          machines: mRes.data?.length ? mRes.data : prev.machines,
          farmers: fRes.data?.length ? fRes.data : prev.farmers,
          operators: opRes.data?.length ? opRes.data : prev.operators
        }));
        setSyncStatus('live');
      } catch {
        setSyncStatus('live_fallback');
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const queue = useMemo(
    () => calculateQueueRanking(state.bookings, state.villages, state.machine_types),
    [state.bookings, state.villages, state.machine_types]
  );

  const pushAudit = (prev, action, entity_type, reason) => [
    { id: uid('au'), actor_name: 'Authorized User', action, entity_type, reason, created_at: new Date().toISOString() },
    ...(prev.audit_logs || [])
  ];

  const pushNotification = (prev, category, title_en, title_hi, body_en, body_hi) => [
    { id: uid('nt'), category, title_en, title_hi, body_en, body_hi, is_read: false, created_at: new Date().toISOString() },
    ...(prev.notifications || [])
  ];

  const MILESTONE_TYPES = new Set(Object.keys(STAGE_LABEL_MAP));

  const appendTimelineEvent = (prev, { booking_id, job_id = null, event_type, title_en, title_hi, notes = null, photo_path = null }) => {
    const existing = prev.job_timeline_events || [];
    if (booking_id && MILESTONE_TYPES.has(event_type)) {
      const dup = existing.some((e) => e.booking_id === booking_id && e.event_type === event_type);
      if (dup) return existing;
    }
    return [
      ...existing,
      {
        id: uid('te'),
        booking_id: booking_id || null,
        job_id: job_id || null,
        event_type,
        title_en: title_en || STAGE_LABEL_MAP[event_type]?.en || event_type,
        title_hi: title_hi || STAGE_LABEL_MAP[event_type]?.hi || event_type,
        notes,
        photo_path,
        event_time: new Date().toISOString()
      }
    ];
  };

  // --- Farmers & Fields ---
  const addFarmer = useCallback((payload) => {
    const newFarmer = {
      id: uid('f'),
      farmer_code: `KM-${Math.floor(1100 + Math.random() * 8800)}`,
      registered_at: todayISO(),
      status: 'active',
      preferred_language: 'hi',
      credit_limit: 25000,
      ...payload
    };
    setState((prev) => ({
      ...prev,
      farmers: [newFarmer, ...prev.farmers],
      audit_logs: pushAudit(prev, 'FARMER_CREATED', 'farmers', `Registered ${newFarmer.full_name}`)
    }));
    return newFarmer;
  }, []);

  const addField = useCallback((payload) => {
    let created = null;
    setState((prev) => {
      const village = prev.villages.find((v) => v.id === payload.village_id);
      const factor = village?.bigha_to_acre_factor || 0.625;
      const areaAcres = toCanonicalAcres(payload.reported_area, payload.reported_unit, factor);
      created = {
        id: uid('fld'),
        ...payload,
        bigha_factor_used: payload.reported_unit === 'bigha' ? factor : null,
        area_acres: areaAcres
      };
      return {
        ...prev,
        fields: [created, ...prev.fields]
      };
    });
    return created;
  }, []);

  const updateVillage = useCallback((villageId, updates) => {
    setState((prev) => ({
      ...prev,
      villages: prev.villages.map((v) => (v.id === villageId ? { ...v, ...updates } : v)),
      audit_logs: pushAudit(prev, 'VILLAGE_UPDATED', 'villages', `Updated village config ${villageId}`)
    }));
  }, []);

  // --- Machine Rates ---
  const updateMachineRate = useCallback((machineTypeId, newRate) => {
    const rate = Number(newRate);
    if (!Number.isFinite(rate) || rate < 0) return;
    setState((prev) => ({
      ...prev,
      machine_types: prev.machine_types.map((mt) => (mt.id === machineTypeId ? { ...mt, rate_amount: rate } : mt)),
      audit_logs: pushAudit(prev, 'RATE_UPDATED', 'machine_rates', `Rate updated to ₹${rate}; historical bookings keep snapshot`)
    }));
  }, []);

  // --- Bookings & Missed Calls / Voice Notes ---
  const createBooking = useCallback((payload) => {
    let created = null;
    setState((prev) => {
      const mType = prev.machine_types.find((t) => t.id === payload.machine_type_id);
      const farmer = prev.farmers.find((f) => f.id === payload.farmer_id);
      const rate = Number(payload.agreed_rate ?? mType?.rate_amount ?? 0);
      const units = Number(payload.estimated_units || 1);
      created = {
        id: uid('bk'),
        booking_code: `BK-${Math.floor(2700 + Math.random() * 7000)}`,
        farmer_name: payload.farmer_name || farmer?.full_name || 'Farmer',
        farmer_phone: payload.farmer_phone || farmer?.phone || '',
        village_id: payload.village_id || farmer?.village_id || prev.villages[0]?.id,
        billing_unit: mType?.billing_unit || 'hour',
        agreed_rate: rate, // Snapshot rate!
        estimated_units: units,
        estimated_amount: Math.round(rate * units),
        status: payload.status || 'queued',
        source: payload.source || 'website',
        created_at: new Date().toISOString(),
        ...payload
      };
      return {
        ...prev,
        bookings: [created, ...prev.bookings],
        job_timeline_events: appendTimelineEvent(prev, {
          booking_id: created.id,
          event_type: 'request_received',
          notes: `Source: ${created.source}`
        }),
        notifications: pushNotification(
          prev,
          'booking',
          `New booking: ${created.booking_code} (${created.farmer_name})`,
          `नई बुकिंग: ${created.booking_code} (${created.farmer_name})`,
          `${mType?.name_en || 'Machine'} for ${created.preferred_date}`,
          `${mType?.name_hi || 'मशीन'} — तारीख ${created.preferred_date}`
        )
      };
    });
    return created;
  }, []);

  const updateBookingStatus = useCallback((bookingId, status) => {
    setState((prev) => {
      let timeline = prev.job_timeline_events;
      if (status === 'under_review') {
        timeline = appendTimelineEvent({ ...prev, job_timeline_events: timeline }, { booking_id: bookingId, event_type: 'under_review' });
      } else if (status === 'confirmed') {
        timeline = appendTimelineEvent({ ...prev, job_timeline_events: timeline }, { booking_id: bookingId, event_type: 'under_review' });
        timeline = appendTimelineEvent({ ...prev, job_timeline_events: timeline }, { booking_id: bookingId, event_type: 'booking_confirmed' });
      }
      return {
        ...prev,
        bookings: prev.bookings.map((b) => (b.id === bookingId ? { ...b, status } : b)),
        job_timeline_events: timeline
      };
    });
  }, []);

  const assignBooking = useCallback((bookingId, machineId, operatorId, scheduledStart, scheduledEnd) => {
    let error = null;
    setState((prev) => {
      const machine = prev.machines.find((m) => m.id === machineId);
      if (!machine || ['maintenance', 'breakdown', 'retired'].includes(machine.status)) {
        error = 'MACHINE_UNAVAILABLE';
        return prev;
      }

      const start = new Date(scheduledStart).getTime();
      const end = new Date(scheduledEnd).getTime();
      const conflict = prev.bookings.some((b) => {
        if (b.id === bookingId || !['assigned', 'in_progress', 'confirmed'].includes(b.status)) return false;
        if (b.assigned_machine_id !== machineId && b.assigned_operator_id !== operatorId) return false;
        if (!b.scheduled_start || !b.scheduled_end) return false;
        const bStart = new Date(b.scheduled_start).getTime();
        const bEnd = new Date(b.scheduled_end).getTime();
        return start < bEnd && end > bStart;
      });
      if (conflict) {
        error = 'CONFLICT_DETECTED';
        return prev;
      }

      const newJobExists = prev.jobs.some((j) => j.booking_id === bookingId);
      const nextBookings = prev.bookings.map((b) =>
        b.id === bookingId
          ? { ...b, status: 'assigned', assigned_machine_id: machineId, assigned_operator_id: operatorId, scheduled_start: scheduledStart, scheduled_end: scheduledEnd }
          : b
      );
      const nextMachines = prev.machines.map((m) => (m.id === machineId ? { ...m, status: 'assigned' } : m));
      const nextJobs = newJobExists
        ? prev.jobs
        : [
            {
              id: uid('job'),
              booking_id: bookingId,
              machine_id: machineId,
              operator_id: operatorId,
              job_date: scheduledStart.slice(0, 10),
              start_hour_meter: machine.current_hour_meter,
              end_hour_meter: null,
              idle_hours: 0,
              billable_hours: 0,
              charge_idle_approved: false,
              area_completed_acres: 0,
              diesel_liters: 0,
              status: 'pending',
              photo_attached: false,
              farmer_confirmed: false
            },
            ...prev.jobs
          ];

      const assignedJob = nextJobs.find((j) => j.booking_id === bookingId);
      const operator = prev.operators.find((o) => o.id === operatorId);
      let nextTimeline = prev.job_timeline_events || [];
      [
        { event_type: 'request_received' },
        { event_type: 'under_review' },
        { event_type: 'booking_confirmed' },
        { event_type: 'operator_assigned', notes: operator ? `${operator.full_name} (${operator.operator_code})` : null },
        { event_type: 'machine_assigned', notes: `${machine.name} (${machine.asset_code})` },
        { event_type: 'job_scheduled', notes: scheduledStart.replace('T', ' ') }
      ].forEach((evt) => {
        nextTimeline = appendTimelineEvent(
          { ...prev, job_timeline_events: nextTimeline },
          { booking_id: bookingId, job_id: assignedJob?.id || null, ...evt }
        );
      });

      return {
        ...prev,
        bookings: nextBookings,
        machines: nextMachines,
        jobs: nextJobs,
        job_timeline_events: nextTimeline,
        audit_logs: pushAudit(prev, 'BOOKING_ASSIGNED', 'bookings', `Assigned ${machine.asset_code} to booking ${bookingId}`)
      };
    });
    return { ok: !error, error };
  }, []);

  // --- Fair Queue Override & 100mm Rainfall Simulation ---
  const overrideQueuePosition = useCallback((bookingId, reason) => {
    if (!reason?.trim()) return false;
    setState((prev) => ({
      ...prev,
      bookings: prev.bookings.map((b) =>
        b.id === bookingId
          ? { ...b, queue_override_reason: reason.trim(), queue_override_score: 500 }
          : b
      ),
      audit_logs: pushAudit(prev, 'QUEUE_OVERRIDE', 'booking_queue', `Booking ${bookingId}: ${reason.trim()}`)
    }));
    return true;
  }, []);

  const simulateRainfallSurge = useCallback(() => {
    setState((prev) => {
      const surgeNames = ['Mahesh Patidar', 'Babulal Verma', 'Prakash Rathore', 'Omprakash Chouhan', 'Devendra Sharma'];
      const newBookings = surgeNames.map((name, i) => ({
        id: uid('bk_rain'),
        booking_code: `BK-RN-${Math.floor(100 + Math.random() * 899)}`,
        farmer_id: prev.farmers[i % prev.farmers.length]?.id || 'f_01',
        farmer_name: name,
        farmer_phone: `+91982630010${i}`,
        village_id: prev.villages[i % prev.villages.length]?.id || 'v_01',
        machine_type_id: 'mt_sd',
        group_id: i % 2 === 0 ? 'grp_01' : null,
        crop: 'Soybean',
        preferred_date: todayISO(),
        status: 'queued',
        source: i % 2 === 0 ? 'phone_call' : 'whatsapp',
        billing_unit: 'acre',
        agreed_rate: 900,
        estimated_units: 3 + i,
        estimated_amount: (3 + i) * 900,
        created_at: new Date(Date.now() - (i + 1) * 45 * 60000).toISOString(),
        notes: '100 mm monsoon rain seed-drill surge request'
      }));
      return {
        ...prev,
        rainfall_records: [{ id: uid('rn'), recorded_date: todayISO(), village_id: 'v_01', rainfall_mm: 102 }, ...prev.rainfall_records],
        bookings: [...newBookings, ...prev.bookings],
        notifications: pushNotification(
          prev,
          'queue',
          '100 mm Rain Surge: 5 new seed-drill requests queued',
          '100 मिमी बारिश उछाल: 5 नई सीड ड्रिल बुकिंग कतार में',
          'Fair Queue recalculated automatically.',
          'उचित कतार स्वतः अपडेट हो गई है।'
        )
      };
    });
  }, []);

  // --- Operator Job Execution & Straw Reaper Follow-up ---
  const completeJob = useCallback((jobId, payload) => {
    setState((prev) => {
      const job = prev.jobs.find((j) => j.id === jobId);
      if (!job) return prev;
      const booking = prev.bookings.find((b) => b.id === job.booking_id);
      if (!booking) return prev;

      const billing = calculateJobBilling({
        billingUnit: booking.billing_unit,
        agreedRate: booking.agreed_rate,
        startHourMeter: payload.start_hour_meter,
        endHourMeter: payload.end_hour_meter,
        idleHours: payload.idle_hours,
        chargeIdleApproved: payload.charge_idle_approved,
        areaCompletedAcres: payload.area_completed_acres
      });

      const nextJobs = prev.jobs.map((j) =>
        j.id === jobId
          ? { ...j, ...payload, billable_hours: billing.billableHours, status: 'completed' }
          : j
      );
      const nextBookings = prev.bookings.map((b) => (b.id === booking.id ? { ...b, status: 'completed' } : b));
      const nextMachines = prev.machines.map((m) =>
        m.id === job.machine_id
          ? { ...m, status: 'available', current_hour_meter: Math.max(m.current_hour_meter, Number(payload.end_hour_meter || m.current_hour_meter)) }
          : m
      );

      const ledgerEntry = {
        id: uid('lg'),
        farmer_id: booking.farmer_id,
        entry_date: todayISO(),
        entry_type: 'job_charge',
        description_en: `${booking.booking_code}: ${billing.billableUnits} ${booking.billing_unit}(s) @ ₹${booking.agreed_rate}`,
        description_hi: `${booking.booking_code}: ${billing.billableUnits} ${booking.billing_unit === 'hour' ? 'घंटे' : 'एकड़'} @ ₹${booking.agreed_rate}`,
        debit: billing.totalAmount,
        credit: 0
      };

      const fuelEntries = Number(payload.diesel_liters) > 0
        ? [
            {
              id: uid('fl'),
              machine_id: job.machine_id,
              job_id: job.id,
              operator_id: job.operator_id,
              filling_date: todayISO(),
              liters: Number(payload.diesel_liters),
              rate_per_liter: 93.5,
              total_cost: Math.round(Number(payload.diesel_liters) * 93.5 * 100) / 100,
              hour_meter_reading: Number(payload.end_hour_meter || 0),
              vendor_name: 'Field Job Entry'
            },
            ...prev.fuel_logs
          ]
        : prev.fuel_logs;

      let extraBookings = nextBookings;
      let nextNotifs = prev.notifications;
      if (payload.straw_reaper_requested && booking.machine_type_id === 'mt_ch') {
        const srType = prev.machine_types.find((t) => t.slug === 'straw_reaper');
        const srBooking = {
          id: uid('bk_sr'),
          booking_code: `BK-SR-${Math.floor(100 + Math.random() * 899)}`,
          farmer_id: booking.farmer_id,
          farmer_name: booking.farmer_name,
          farmer_phone: booking.farmer_phone,
          village_id: booking.village_id,
          field_id: booking.field_id,
          machine_type_id: srType?.id || 'mt_sr',
          crop: booking.crop,
          preferred_date: todayISO(),
          status: 'new',
          source: 'website',
          billing_unit: 'acre',
          agreed_rate: srType?.rate_amount || 1200,
          estimated_units: Number(payload.area_completed_acres || booking.estimated_units),
          estimated_amount: Math.round((srType?.rate_amount || 1200) * Number(payload.area_completed_acres || booking.estimated_units)),
          parent_booking_id: booking.id,
          created_at: new Date().toISOString(),
          notes: `Follow-up straw reaper after harvest ${booking.booking_code}`
        };
        extraBookings = [srBooking, ...nextBookings];
        nextNotifs = pushNotification(
          prev,
          'straw_reaper',
          `Straw reaper follow-up created: ${srBooking.booking_code}`,
          `स्ट्रॉ रीपर फॉलो-अप बना: ${srBooking.booking_code}`,
          `Linked to harvest ${booking.booking_code}`,
          `कटाई बुकिंग ${booking.booking_code} से जुड़ा`
        );
      }

      let nextTimeline = prev.job_timeline_events || [];
      nextTimeline = appendTimelineEvent(
        { ...prev, job_timeline_events: nextTimeline },
        { booking_id: booking.id, job_id: job.id, event_type: 'work_completed', notes: payload.operator_notes || null, photo_path: payload.photo_attached ? 'field_photo_attached' : null }
      );
      if (payload.farmer_confirmed) {
        nextTimeline = appendTimelineEvent(
          { ...prev, job_timeline_events: nextTimeline },
          { booking_id: booking.id, job_id: job.id, event_type: 'farmer_confirmed' }
        );
      }
      nextTimeline = appendTimelineEvent(
        { ...prev, job_timeline_events: nextTimeline },
        { booking_id: booking.id, job_id: job.id, event_type: 'invoice_generated', notes: `₹${billing.totalAmount}` }
      );

      return {
        ...prev,
        jobs: nextJobs.map((j) => (j.id === jobId ? { ...j, gps_sharing_active: false, tracking_status: 'completed' } : j)),
        bookings: extraBookings,
        machines: nextMachines,
        fuel_logs: fuelEntries,
        farmer_ledger: [ledgerEntry, ...prev.farmer_ledger],
        job_timeline_events: nextTimeline,
        notifications: nextNotifs
      };
    });
  }, []);

  const confirmJobByFarmer = useCallback((jobId) => {
    setState((prev) => {
      const job = prev.jobs.find((j) => j.id === jobId);
      return {
        ...prev,
        jobs: prev.jobs.map((j) => (j.id === jobId ? { ...j, farmer_confirmed: true } : j)),
        job_timeline_events: job
          ? appendTimelineEvent(prev, { booking_id: job.booking_id, job_id: job.id, event_type: 'farmer_confirmed' })
          : prev.job_timeline_events
      };
    });
  }, []);

  // --- Diesel ---
  const addFuelLog = useCallback((payload) => {
    const liters = Number(payload.liters || 0);
    const rate = Number(payload.rate_per_liter || 93.5);
    setState((prev) => ({
      ...prev,
      fuel_logs: [
        { id: uid('fl'), ...payload, liters, rate_per_liter: rate, total_cost: Math.round(liters * rate * 100) / 100 },
        ...prev.fuel_logs
      ]
    }));
  }, []);

  // --- Small Tools & ₹1,000 Deposit ---
  const checkoutTool = useCallback((payload) => {
    setState((prev) => {
      const tool = prev.tools.find((t) => t.id === payload.tool_id);
      if (!tool || tool.status !== 'available') return prev;
      const checkout = {
        id: uid('tc'),
        ...payload,
        daily_rate_snapshot: tool.daily_rate,
        deposit_amount: tool.deposit_required,
        condition_out: tool.condition,
        status: 'out'
      };
      return {
        ...prev,
        tools: prev.tools.map((t) => (t.id === tool.id ? { ...t, status: 'checked_out' } : t)),
        tool_checkouts: [checkout, ...prev.tool_checkouts]
      };
    });
  }, []);

  const returnTool = useCallback((checkoutId, { actual_return_date, condition_in, damage_charge = 0, notes = '' }) => {
    setState((prev) => {
      const co = prev.tool_checkouts.find((c) => c.id === checkoutId);
      if (!co) return prev;
      const tool = prev.tools.find((t) => t.id === co.tool_id);
      const settlement = calculateToolSettlement({
        checkoutDate: co.checkout_date,
        expectedReturnDate: co.expected_return_date,
        actualReturnDate: actual_return_date,
        dailyRate: co.daily_rate_snapshot,
        depositAmount: co.deposit_amount,
        lateFeePerDay: tool?.late_fee_per_day || 150,
        damageCharge: damage_charge
      });

      const ledgerEntries = [
        {
          id: uid('lg'),
          farmer_id: co.farmer_id,
          entry_date: actual_return_date,
          entry_type: 'tool_charge',
          description_en: `${tool?.name_en || 'Tool'} (${settlement.rentalDays} day rental)`,
          description_hi: `${tool?.name_hi || 'औज़ार'} (${settlement.rentalDays} दिन किराया)`,
          debit: settlement.rentalCharge,
          credit: 0
        }
      ];
      if (settlement.lateCharge > 0) {
        ledgerEntries.push({
          id: uid('lg'),
          farmer_id: co.farmer_id,
          entry_date: actual_return_date,
          entry_type: 'late_fee',
          description_en: `Late return fee (${settlement.lateDays} days)`,
          description_hi: `देरी से वापसी शुल्क (${settlement.lateDays} दिन)`,
          debit: settlement.lateCharge,
          credit: 0
        });
      }
      if (settlement.damageCharge > 0) {
        ledgerEntries.push({
          id: uid('lg'),
          farmer_id: co.farmer_id,
          entry_date: actual_return_date,
          entry_type: 'damage_deduction',
          description_en: `Tool damage deduction`,
          description_hi: `औज़ार क्षति कटौती`,
          debit: settlement.damageCharge,
          credit: 0
        });
      }

      return {
        ...prev,
        tools: prev.tools.map((t) => (t.id === co.tool_id ? { ...t, status: 'available', condition: condition_in } : t)),
        tool_checkouts: prev.tool_checkouts.map((c) => (c.id === checkoutId ? { ...c, status: 'returned' } : c)),
        tool_returns: [{ id: uid('tr'), checkout_id: checkoutId, actual_return_date, condition_in, ...settlement, notes }, ...prev.tool_returns],
        farmer_ledger: [...ledgerEntries, ...prev.farmer_ledger]
      };
    });
  }, []);

  // --- Breakdown / Delay & Maintenance ---
  const reportBreakdown = useCallback((payload) => {
    const isDelay = payload.report_type === 'delay';
    setState((prev) => {
      const machine = prev.machines.find((m) => m.id === payload.machine_id);
      const job = payload.job_id
        ? prev.jobs.find((j) => j.id === payload.job_id)
        : prev.jobs.find((j) => j.machine_id === payload.machine_id && j.status !== 'completed');
      const report = {
        id: uid('br'),
        report_type: isDelay ? 'delay' : 'breakdown',
        ...payload,
        job_id: job?.id || payload.job_id || null,
        reported_at: new Date().toISOString(),
        status: 'open',
        repair_cost: 0
      };
      return {
        ...prev,
        machines: isDelay
          ? prev.machines
          : prev.machines.map((m) => (m.id === payload.machine_id ? { ...m, status: 'breakdown' } : m)),
        jobs: job
          ? prev.jobs.map((j) =>
              j.id === job.id
                ? { ...j, tracking_status: isDelay ? 'delayed' : 'breakdown', gps_sharing_active: isDelay ? j.gps_sharing_active : false }
                : j
            )
          : prev.jobs,
        breakdown_reports: [report, ...prev.breakdown_reports],
        job_timeline_events: job
          ? appendTimelineEvent(prev, {
              booking_id: job.booking_id,
              job_id: job.id,
              event_type: isDelay ? 'delay_reported' : 'breakdown_reported',
              title_en: isDelay ? `Delay Reported (${machine?.asset_code || 'Machine'})` : `Breakdown Reported (${machine?.asset_code || 'Machine'})`,
              title_hi: isDelay ? `देरी की सूचना (${machine?.asset_code || 'मशीन'})` : `ब्रेकडाउन सूचना (${machine?.asset_code || 'मशीन'})`,
              notes: payload.symptom,
              photo_path: payload.photo_path || null
            })
          : prev.job_timeline_events,
        notifications: pushNotification(
          prev,
          'breakdown',
          `${isDelay ? 'Delay' : 'Breakdown'}: ${machine?.asset_code || 'Machine'}`,
          `${isDelay ? 'देरी' : 'ब्रेकडाउन'}: ${machine?.asset_code || 'मशीन'}`,
          payload.symptom,
          payload.symptom
        ),
        audit_logs: pushAudit(prev, isDelay ? 'DELAY_REPORTED' : 'BREAKDOWN_REPORTED', 'breakdown_reports', payload.symptom)
      };
    });
  }, []);

  const clearBreakdown = useCallback((breakdownId, repairCost, resolutionNotes) => {
    setState((prev) => {
      const br = prev.breakdown_reports.find((r) => r.id === breakdownId);
      if (!br) return prev;
      return {
        ...prev,
        breakdown_reports: prev.breakdown_reports.map((r) =>
          r.id === breakdownId ? { ...r, status: 'cleared', repair_cost: Number(repairCost || 0), resolution_notes: resolutionNotes } : r
        ),
        machines: prev.machines.map((m) => (m.id === br.machine_id ? { ...m, status: 'available' } : m)),
        audit_logs: pushAudit(prev, 'BREAKDOWN_CLEARED', 'breakdown_reports', `Cleared ${breakdownId}, cost ₹${repairCost}`)
      };
    });
  }, []);

  const useSparePart = useCallback((partId, qty) => {
    const amount = Number(qty || 1);
    setState((prev) => ({
      ...prev,
      spare_parts: prev.spare_parts.map((p) => (p.id === partId ? { ...p, stock_qty: Math.max(0, p.stock_qty - amount) } : p))
    }));
  }, []);

  // --- Digital Khata Payments (Append-Only!) ---
  const recordPayment = useCallback(({ farmer_id, amount, method = 'upi', reference_no = '', notes = '' }) => {
    const val = Number(amount);
    if (!Number.isFinite(val) || val <= 0) return;
    setState((prev) => {
      const farmer = prev.farmers.find((f) => f.id === farmer_id);
      return {
        ...prev,
        farmer_ledger: [
          {
            id: uid('lg'),
            farmer_id,
            entry_date: todayISO(),
            entry_type: 'payment',
            description_en: `${method.toUpperCase()} Payment${reference_no ? ` (${reference_no})` : ''}${notes ? ` — ${notes}` : ''}`,
            description_hi: `${method.toUpperCase()} भुगतान${reference_no ? ` (${reference_no})` : ''}${notes ? ` — ${notes}` : ''}`,
            debit: 0,
            credit: val
          },
          ...prev.farmer_ledger
        ],
        notifications: pushNotification(
          prev,
          'payment',
          `Payment received: ₹${val} from ${farmer?.full_name || 'Farmer'}`,
          `भुगतान प्राप्त: ₹${val} (${farmer?.full_name || 'किसान'})`,
          `Mode: ${method.toUpperCase()}`,
          `माध्यम: ${method.toUpperCase()}`
        )
      };
    });
  }, []);

  // --- Owner Finance ---
  const payEmi = useCallback((loanId) => {
    setState((prev) => ({
      ...prev,
      loans: prev.loans.map((ln) => {
        if (ln.id !== loanId) return ln;
        const nextDue = new Date(ln.next_due_date);
        nextDue.setMonth(nextDue.getMonth() + 1);
        return { ...ln, paid_count: ln.paid_count + 1, next_due_date: nextDue.toISOString().slice(0, 10) };
      }),
      audit_logs: pushAudit(prev, 'EMI_PAID', 'loans', `Marked EMI paid for loan ${loanId}`)
    }));
  }, []);

  const updateSubsidy = useCallback((id, updates) => {
    setState((prev) => ({
      ...prev,
      subsidy_claims: prev.subsidy_claims.map((s) => (s.id === id ? { ...s, ...updates } : s)),
      audit_logs: pushAudit(prev, 'SUBSIDY_UPDATED', 'subsidy_claims', `Updated subsidy ${id} status to ${updates.status || 'unchanged'}`)
    }));
  }, []);

  const markNotificationRead = useCallback((id) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, is_read: true } : n))
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, is_read: true }))
    }));
  }, []);

  const updateFieldLocation = useCallback((fieldId, { lat, lng }) => {
    setState((prev) => ({
      ...prev,
      fields: prev.fields.map((fl) =>
        fl.id === fieldId ? { ...fl, gps_lat: Number(lat), gps_lng: Number(lng) } : fl
      ),
      audit_logs: pushAudit(prev, 'FIELD_LOCATION_UPDATED', 'fields', `Pinned field ${fieldId} to ${lat}, ${lng}`)
    }));
  }, []);

  const addTimelineEvent = useCallback(({ booking_id, job_id = null, event_type, title_en, title_hi, notes = null, photo_path = null }) => {
    setState((prev) => ({
      ...prev,
      job_timeline_events: appendTimelineEvent(prev, { booking_id, job_id, event_type, title_en, title_hi, notes, photo_path })
    }));
  }, []);

  const recordGpsPoint = useCallback(({ machine_id, job_id, operator_id, latitude, longitude, accuracy_meters = null, speed_kmph = null, source = 'demo' }) => {
    const pt = {
      id: uid('gps'),
      machine_id,
      job_id,
      operator_id,
      latitude: Number(latitude),
      longitude: Number(longitude),
      accuracy_meters,
      speed_kmph,
      source,
      recorded_at: new Date().toISOString()
    };
    setState((prev) => ({
      ...prev,
      gps_tracking_points: [pt, ...(prev.gps_tracking_points || [])].slice(0, 200),
      jobs: prev.jobs.map((j) =>
        j.id === job_id ? { ...j, last_gps_at: pt.recorded_at, gps_sharing_active: true } : j
      )
    }));
    return pt;
  }, []);

  const updateJobJourney = useCallback((jobId, { tracking_status, event_type, gps_sharing_active, notes = null, photo_path = null }) => {
    setState((prev) => {
      const job = prev.jobs.find((j) => j.id === jobId);
      if (!job) return prev;
      const booking = prev.bookings.find((b) => b.id === job.booking_id);
      const nextJobs = prev.jobs.map((j) =>
        j.id === jobId
          ? {
              ...j,
              ...(tracking_status ? { tracking_status } : {}),
              ...(typeof gps_sharing_active === 'boolean' ? { gps_sharing_active } : {}),
              ...(tracking_status === 'working' ? { status: 'in_progress' } : {}),
              ...(tracking_status === 'completed' ? { status: 'completed', gps_sharing_active: false } : {})
            }
          : j
      );
      const nextBookings =
        tracking_status === 'working'
          ? prev.bookings.map((b) => (b.id === job.booking_id ? { ...b, status: 'in_progress' } : b))
          : prev.bookings;
      const nextTimeline = event_type
        ? appendTimelineEvent(prev, { booking_id: job.booking_id, job_id: job.id, event_type, notes, photo_path })
        : prev.job_timeline_events;
      const label = event_type ? STAGE_LABEL_MAP[event_type] : null;
      const nextNotifs = label
        ? pushNotification(
            prev,
            'tracking',
            `${booking?.booking_code || 'Job'}: ${label.en}`,
            `${booking?.booking_code || 'काम'}: ${label.hi}`,
            notes || `${booking?.farmer_name || 'Farmer'} tracking updated`,
            notes || `${booking?.farmer_name || 'किसान'} की ट्रैकिंग अपडेट हुई`
          )
        : prev.notifications;

      return {
        ...prev,
        jobs: nextJobs,
        bookings: nextBookings,
        job_timeline_events: nextTimeline,
        notifications: nextNotifs
      };
    });
  }, []);

  const assignReplacementMachine = useCallback((jobId, newMachineId, reason = '') => {
    setState((prev) => {
      const job = prev.jobs.find((j) => j.id === jobId);
      if (!job) return prev;
      const oldMachine = prev.machines.find((m) => m.id === job.machine_id);
      const newMachine = prev.machines.find((m) => m.id === newMachineId);
      if (!newMachine || ['breakdown', 'maintenance', 'retired'].includes(newMachine.status)) return prev;

      const noteText = `Replaced ${oldMachine?.asset_code || 'old machine'} with ${newMachine.asset_code}${reason ? ` — ${reason}` : ''}`;
      return {
        ...prev,
        jobs: prev.jobs.map((j) =>
          j.id === jobId ? { ...j, machine_id: newMachineId, tracking_status: 'accepted' } : j
        ),
        bookings: prev.bookings.map((b) =>
          b.id === job.booking_id ? { ...b, assigned_machine_id: newMachineId } : b
        ),
        machines: prev.machines.map((m) =>
          m.id === newMachineId ? { ...m, status: 'assigned' } : m
        ),
        job_timeline_events: appendTimelineEvent(prev, {
          booking_id: job.booking_id,
          job_id: job.id,
          event_type: 'replacement_assigned',
          title_en: `Replacement Machine Assigned: ${newMachine.asset_code}`,
          title_hi: `नई मशीन तय की गई: ${newMachine.asset_code}`,
          notes: noteText
        }),
        notifications: pushNotification(
          prev,
          'breakdown',
          `Replacement machine assigned: ${newMachine.asset_code}`,
          `ब्रेकडाउन के बाद नई मशीन तय: ${newMachine.asset_code}`,
          noteText,
          noteText
        ),
        audit_logs: pushAudit(prev, 'REPLACEMENT_ASSIGNED', 'jobs', noteText)
      };
    });
  }, []);

  const addInternalJobNote = useCallback((bookingId, jobId, noteText) => {
    if (!noteText?.trim()) return;
    setState((prev) => ({
      ...prev,
      job_timeline_events: appendTimelineEvent(prev, {
        booking_id: bookingId,
        job_id: jobId,
        event_type: 'note',
        title_en: 'Staff / Admin Note',
        title_hi: 'ऑफिस टिप्पणी',
        notes: noteText.trim()
      }),
      audit_logs: pushAudit(prev, 'JOB_NOTE_ADDED', 'jobs', noteText.trim())
    }));
  }, []);

  const resetAllDemo = useCallback(() => {
    setState(resetDemoState());
  }, []);

  const getFarmerBalance = useCallback(
    (farmerId) => computeFarmerBalance(farmerId, state.farmer_ledger),
    [state.farmer_ledger]
  );

  return (
    <DataContext.Provider
      value={{
        data: state,
        queue,
        syncStatus,
        getFarmerBalance,
        addFarmer,
        addField,
        updateVillage,
        updateMachineRate,
        createBooking,
        updateBookingStatus,
        assignBooking,
        overrideQueuePosition,
        simulateRainfallSurge,
        completeJob,
        confirmJobByFarmer,
        addFuelLog,
        checkoutTool,
        returnTool,
        reportBreakdown,
        clearBreakdown,
        useSparePart,
        recordPayment,
        payEmi,
        updateSubsidy,
        markNotificationRead,
        markAllNotificationsRead,
        updateFieldLocation,
        addTimelineEvent,
        recordGpsPoint,
        updateJobJourney,
        assignReplacementMachine,
        addInternalJobNote,
        resetAllDemo
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used inside DataProvider');
  return ctx;
}
