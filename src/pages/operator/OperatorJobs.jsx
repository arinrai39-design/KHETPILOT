import React, { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  CheckCircle2, Camera, Tractor, Fuel, Radio, Square, Navigation,
  MapPin, Play, ShieldAlert, FlaskConical, Wallet, ExternalLink, Clock
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import CallButton from '../../components/common/CallButton';
import StatusBadge from '../../components/common/StatusBadge';
import KpiCard from '../../components/common/KpiCard';
import Modal from '../../components/common/Modal';
import { calculateJobBilling } from '../../services/billingEngine';
import {
  DEMO_ROUTE_WAYPOINTS,
  saveRealGpsPoint,
  insertTimelineEventLive
} from '../../services/trackingService';
import { formatINR } from '../../utils/format';

export default function OperatorJobs() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { user, isSupabaseConfigured } = useAuth();
  const { data, completeJob, updateJobJourney, recordGpsPoint } = useData();
  const { showToast } = useToast();

  const opId = user?.operator_id || null;
  const opCode = user?.operator_code || null;
  const currentOp = opId ? data.operators.find((o) => o.id === opId) || null : null;
  const [jobTab, setJobTab] = useState('active'); // active | upcoming | completed | earnings
  const todayStr = new Date().toISOString().slice(0, 10);
  const scopedJobs = opId ? data.jobs.filter((j) => j.operator_id === opId) : [];
  const jobs = scopedJobs.filter((j) => {
    if (jobTab === 'completed') return j.status === 'completed';
    if (jobTab === 'upcoming') return j.status !== 'completed' && j.job_date > todayStr;
    return j.status !== 'completed';
  });

  // Live GPS watch state
  const [sharingJobId, setSharingJobId] = useState(null);
  const [gpsStatus, setGpsStatus] = useState('idle'); // idle | active | denied | error
  const [lastCoords, setLastCoords] = useState(null);
  const watchIdRef = useRef(null);
  const lastSentRef = useRef(0);
  const demoStepRef = useRef(0);

  // Stop geolocation watcher cleanly on unmount
  useEffect(() => {
    return () => {
      if (watchIdRef.current != null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const stopGpsSharing = (jobId = null) => {
    if (watchIdRef.current != null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setSharingJobId(null);
    setGpsStatus('idle');
    if (jobId) {
      updateJobJourney(jobId, { gps_sharing_active: false });
    }
    showToast(isHi ? 'लोकेशन शेयरिंग बंद कर दी गई।' : 'Location sharing stopped.', 'info');
  };

  const startGpsSharing = (job) => {
    if (job.status === 'completed') {
      showToast(t('khettrack.completedStopped'), 'error');
      return;
    }
    if (!navigator.geolocation) {
      setGpsStatus('error');
      showToast(isHi ? 'इस डिवाइस में GPS उपलब्ध नहीं है।' : 'Geolocation is not supported on this device.', 'error');
      return;
    }

    if (watchIdRef.current != null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
    }

    setSharingJobId(job.id);
    setGpsStatus('active');
    updateJobJourney(job.id, { gps_sharing_active: true, tracking_status: job.tracking_status || 'travelling' });

    watchIdRef.current = navigator.geolocation.watchPosition(
      async (pos) => {
        const now = Date.now();
        // Throttle writes to once every 10 seconds to save bandwidth & battery
        if (now - lastSentRef.current < 10000) return;
        lastSentRef.current = now;

        const { latitude, longitude, accuracy, speed, heading } = pos.coords;
        setLastCoords({ lat: latitude, lng: longitude, accuracy, ts: new Date().toISOString() });

        if (isSupabaseConfigured) {
          const res = await saveRealGpsPoint({
            machineId: job.machine_id,
            jobId: job.id,
            operatorId: job.operator_id,
            latitude,
            longitude,
            accuracyMeters: accuracy,
            speedKmph: speed,
            headingDeg: heading
          });
          if (!res.ok) {
            showToast(`GPS upload failed: ${res.error}`, 'error');
          }
        } else {
          // Clearly tagged device GPS in demo store
          recordGpsPoint({
            machine_id: job.machine_id,
            job_id: job.id,
            operator_id: job.operator_id,
            latitude,
            longitude,
            accuracy_meters: accuracy,
            speed_kmph: speed ? Math.round(speed * 3.6 * 10) / 10 : null,
            source: 'demo_device_gps'
          });
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setGpsStatus('denied');
          showToast(t('khettrack.gpsPermissionDenied'), 'error');
        } else {
          setGpsStatus('error');
          showToast(err.message || 'Unable to acquire GPS fix.', 'error');
        }
        setSharingJobId(null);
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );

    showToast(isHi ? 'लाइव लोकेशन शेयरिंग शुरू हो गई!' : 'Live GPS location sharing started!');
  };

  // Demo-only route step (strictly hidden when live Supabase is connected!)
  const sendDemoWaypoint = (job) => {
    if (isSupabaseConfigured) return;
    const wp = DEMO_ROUTE_WAYPOINTS[demoStepRef.current % DEMO_ROUTE_WAYPOINTS.length];
    demoStepRef.current += 1;
    recordGpsPoint({
      machine_id: job.machine_id,
      job_id: job.id,
      operator_id: job.operator_id,
      latitude: wp.lat,
      longitude: wp.lng,
      accuracy_meters: 10,
      speed_kmph: 20,
      source: 'demo'
    });
    setLastCoords({ lat: wp.lat, lng: wp.lng, accuracy: 10, ts: new Date().toISOString() });
    showToast(`DEMO GPS step: ${wp.label}`, 'info');
  };

  const triggerStage = async (job, tracking_status, event_type, label) => {
    updateJobJourney(job.id, { tracking_status, event_type });
    if (isSupabaseConfigured) {
      await insertTimelineEventLive({
        bookingId: job.booking_id,
        jobId: job.id,
        eventType: event_type
      });
    }
    showToast(`${label} ✓`);
  };

  // Complete job modal state
  const [activeJob, setActiveJob] = useState(null);
  const [form, setForm] = useState({
    start_hour_meter: '',
    end_hour_meter: '',
    idle_hours: '0',
    area_completed_acres: '',
    diesel_liters: '',
    farmer_confirmed: true,
    straw_reaper_requested: false,
    photo_name: '',
    operator_notes: ''
  });

  const openComplete = (job) => {
    const booking = data.bookings.find((b) => b.id === job.booking_id);
    setActiveJob({ job, booking });
    setForm({
      start_hour_meter: String(job.start_hour_meter ?? ''),
      end_hour_meter: String(job.end_hour_meter ?? (Number(job.start_hour_meter || 0) + 3)),
      idle_hours: String(job.idle_hours ?? 0),
      area_completed_acres: String(job.area_completed_acres || booking?.estimated_units || ''),
      diesel_liters: String(job.diesel_liters || ''),
      farmer_confirmed: Boolean(job.farmer_confirmed),
      straw_reaper_requested: false,
      photo_name: '',
      operator_notes: job.operator_notes || ''
    });
  };

  const previewBilling = activeJob
    ? calculateJobBilling({
        billingUnit: activeJob.booking?.billing_unit,
        agreedRate: activeJob.booking?.agreed_rate,
        startHourMeter: form.start_hour_meter,
        endHourMeter: form.end_hour_meter,
        idleHours: form.idle_hours,
        chargeIdleApproved: false,
        areaCompletedAcres: form.area_completed_acres
      })
    : null;

  const submitJob = (e) => {
    e.preventDefault();
    if (Number(form.end_hour_meter) < Number(form.start_hour_meter)) {
      showToast(t('errors.meterOrder'), 'error');
      return;
    }
    if (sharingJobId === activeJob.job.id) {
      stopGpsSharing(activeJob.job.id);
    }
    completeJob(activeJob.job.id, {
      start_hour_meter: Number(form.start_hour_meter),
      end_hour_meter: Number(form.end_hour_meter),
      idle_hours: Number(form.idle_hours || 0),
      area_completed_acres: Number(form.area_completed_acres || 0),
      diesel_liters: Number(form.diesel_liters || 0),
      farmer_confirmed: form.farmer_confirmed,
      photo_attached: Boolean(form.photo_name),
      straw_reaper_requested: form.straw_reaper_requested,
      operator_notes: form.operator_notes
    });
    showToast(isHi ? 'काम पूरा दर्ज हुआ, GPS बंद हुआ और बिल डिजिटल खाते में जुड़ा!' : 'Job completed, GPS stopped & ledger charge recorded!');
    setActiveJob(null);
  };

  const activeJobsCount = scopedJobs.filter((j) => j.status !== 'completed' && j.job_date <= todayStr).length;
  const upcomingJobsCount = scopedJobs.filter((j) => j.status !== 'completed' && j.job_date > todayStr).length;
  const completedJobsCount = scopedJobs.filter((j) => j.status === 'completed').length;

  return (
    <div className="space-y-6">
      {/* Clean EcoTrack-style Operator Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-kp-text">
            {t('operator.todayJobs')}
          </h1>
          <p className="text-sm text-kp-muted mt-1">{t('operator.title')}</p>
        </div>
        <span className="inline-flex items-center self-start sm:self-center px-3 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-500/15 border border-emerald-200 dark:border-emerald-700/40 text-xs font-bold text-emerald-700 dark:text-emerald-300 tabular-nums">
          {opCode ? `#${opCode}` : (opId ? `#${opId.slice(0, 8)}` : (isHi ? 'लिंक लंबित' : 'Not linked'))}
        </span>
      </div>

      {/* 4 Crisp Operator KPI Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard title={isHi ? 'आज के काम' : 'Active Jobs'} value={activeJobsCount} icon={Tractor} accent="sky" onClick={() => setJobTab('active')} />
        <KpiCard title={isHi ? 'आगामी' : 'Upcoming'} value={upcomingJobsCount} icon={Clock} accent="warn" onClick={() => setJobTab('upcoming')} />
        <KpiCard title={isHi ? 'पूर्ण कार्य' : 'Completed'} value={completedJobsCount} icon={CheckCircle2} accent="brand" onClick={() => setJobTab('completed')} />
        <KpiCard title={isHi ? 'इस माह घंटे' : 'Hours'} value={currentOp?.hours_this_month || 0} subtitle={`${formatINR(currentOp?.daily_wage || 0)}/day`} icon={Wallet} accent="brand" onClick={() => setJobTab('earnings')} />
      </section>

      {!opId && (
        <div className="rounded-xl bg-amber-500/12 border border-amber-500/35 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 flex items-start gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            {isHi
              ? 'आपका खाता अभी किसी ऑपरेटर रिकॉर्ड से लिंक नहीं है। कृपया एडमिन/ऑफिस से संपर्क करें।'
              : 'Your account is not linked to an operator record yet. Please contact the Admin/office.'}
          </span>
        </div>
      )}

      {/* Operator Privacy & Browser Notice */}
      <div className="rounded-xl bg-kp-soft/70 border border-emerald-200/80 dark:border-emerald-700/40 px-3.5 py-2.5 text-[11px] text-emerald-900 dark:text-emerald-100 flex items-start gap-2">
        <ShieldAlert className="w-4 h-4 text-kp-brand shrink-0 mt-0.5" />
        <span>{t('khettrack.privacyNote')}</span>
      </div>

      {gpsStatus === 'denied' && (
        <div className="rounded-xl bg-red-500/10 border border-red-500/35 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300 font-semibold">
          {t('khettrack.gpsPermissionDenied')}
        </div>
      )}

      {lastCoords && sharingJobId && (
        <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/35 px-3.5 py-2 text-xs text-emerald-800 dark:text-emerald-200 flex items-center justify-between">
          <span className="flex items-center gap-1.5 font-bold">
            <Radio className="w-3.5 h-3.5 animate-pulse" />
            {lastCoords.lat.toFixed(5)}, {lastCoords.lng.toFixed(5)} (±{Math.round(lastCoords.accuracy || 0)}m)
          </span>
        </div>
      )}

      {/* Segmented Pill Tabs (EcoTrack Style) */}
      <div className="flex flex-wrap items-center gap-2">
        {[
          { id: 'active', label: `${isHi ? 'आज के' : 'Active'} (${activeJobsCount})` },
          { id: 'upcoming', label: `${isHi ? 'आगामी' : 'Upcoming'} (${upcomingJobsCount})` },
          { id: 'completed', label: `${isHi ? 'पूरे' : 'Done'} (${completedJobsCount})` },
          { id: 'earnings', label: isHi ? 'कमाई' : 'Wages' }
        ].map((tb) => (
          <button
            key={tb.id}
            type="button"
            onClick={() => setJobTab(tb.id)}
            className={`kp-pill-tab ${jobTab === tb.id ? 'kp-pill-tab-active' : 'kp-pill-tab-inactive'}`}
          >
            {tb.label}
          </button>
        ))}
      </div>

      {jobTab === 'earnings' ? (
        <div className="kp-card p-5 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-kp-soft text-kp-brand flex items-center justify-center">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-kp-muted">{isHi ? 'दैनिक मजदूरी दर' : 'Daily Wage Rate'}</p>
              <p className="font-display text-2xl font-extrabold text-kp-text">{formatINR(currentOp?.daily_wage || 0)} / day</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl bg-kp-elevated p-3">
              <p className="text-kp-muted">{isHi ? 'इस माह घंटे' : 'Hours This Month'}</p>
              <p className="font-bold text-base text-kp-text mt-0.5">{currentOp?.hours_this_month || 0} hrs</p>
            </div>
            <div className="rounded-xl bg-kp-elevated p-3">
              <p className="text-kp-muted">{isHi ? 'अनुमानित भुगतान' : 'Estimated Earnings'}</p>
              <p className="font-bold text-base text-kp-brand mt-0.5">
                {formatINR(Math.round(((currentOp?.hours_this_month || 0) / 8) * (currentOp?.daily_wage || 0)))}
              </p>
            </div>
          </div>
        </div>
      ) : jobs.length === 0 ? (
        <div className="kp-card p-8 text-center text-sm text-kp-muted">{t('operator.noJobs')}</div>
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => {
            const booking = data.bookings.find((b) => b.id === job.booking_id);
            const machine = data.machines.find((m) => m.id === job.machine_id);
            const village = data.villages.find((v) => v.id === booking?.village_id);
            const field = data.fields.find((f) => f.id === booking?.field_id);
            const farmer = data.farmers.find((f) => f.id === booking?.farmer_id);
            const isSharingThis = sharingJobId === job.id;

            return (
              <div key={job.id} className="kp-card p-4 space-y-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-kp-brand">{booking?.booking_code}</p>
                    <h2 className="font-display text-lg font-extrabold text-kp-text">{farmer?.full_name || booking?.farmer_name}</h2>
                    <p className="text-xs text-kp-muted flex items-center gap-1 mt-0.5">
                      <Tractor className="w-3.5 h-3.5" />
                      {machine?.asset_code} • {isHi ? village?.name_hi : village?.name} • {field?.field_name || booking?.crop}
                    </p>
                  </div>
                  <StatusBadge status={job.tracking_status === 'breakdown' ? 'breakdown' : job.status} />
                </div>

                <div className="grid grid-cols-3 gap-2 text-xs bg-kp-elevated rounded-xl p-3">
                  <div>
                    <p className="text-kp-muted">{isHi ? 'शुरुआती मीटर' : 'Start'}</p>
                    <p className="font-bold text-kp-text">{job.start_hour_meter ?? '—'}</p>
                  </div>
                  <div>
                    <p className="text-kp-muted">{isHi ? 'खड़ा समय' : 'Idle'}</p>
                    <p className="font-bold text-kp-text">{job.idle_hours || 0} h</p>
                  </div>
                  <div>
                    <p className="text-kp-muted flex items-center gap-1"><Fuel className="w-3 h-3" /> {isHi ? 'डीज़ल' : 'Diesel'}</p>
                    <p className="font-bold text-kp-text">{job.diesel_liters || 0} L</p>
                  </div>
                </div>

                {/* Full KhetTrack Operator Journey Controls */}
                {job.status !== 'completed' && (
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => triggerStage(job, 'accepted', 'booking_confirmed', t('khettrack.acceptJob'))}
                      className="kp-btn-secondary text-xs py-2.5 min-h-[44px]"
                    >
                      <CheckCircle2 className="w-4 h-4 text-kp-brand" />
                      <span>{t('khettrack.acceptJob')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerStage(job, 'travelling', 'journey_started', t('khettrack.startJourney'))}
                      className="kp-btn-secondary text-xs py-2.5 min-h-[44px]"
                    >
                      <Navigation className="w-4 h-4 text-sky-500" />
                      <span>{t('khettrack.startJourney')}</span>
                    </button>

                    {!isSharingThis ? (
                      <button
                        type="button"
                        onClick={() => startGpsSharing(job)}
                        className="col-span-2 kp-btn-primary text-xs py-3 min-h-[46px]"
                      >
                        <Radio className="w-4 h-4" />
                        <span>{t('khettrack.startGps')}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => stopGpsSharing(job.id)}
                        className="col-span-2 rounded-xl bg-red-600 text-white font-bold text-xs py-3 min-h-[46px] inline-flex items-center justify-center gap-2 hover:bg-red-700"
                      >
                        <Square className="w-4 h-4" />
                        <span>{t('khettrack.stopGps')}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => triggerStage(job, 'reached_village', 'reached_village', t('khettrack.reachedVillage'))}
                      className="kp-btn-secondary text-xs py-2.5 min-h-[44px]"
                    >
                      <MapPin className="w-4 h-4 text-emerald-600" />
                      <span>{t('khettrack.reachedVillage')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerStage(job, 'reached_field', 'reached_field', t('khettrack.reachedField'))}
                      className="kp-btn-secondary text-xs py-2.5 min-h-[44px]"
                    >
                      <MapPin className="w-4 h-4 text-kp-brand" />
                      <span>{t('khettrack.reachedField')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => triggerStage(job, 'working', 'work_started', t('khettrack.startFieldWork'))}
                      className="col-span-2 kp-btn-secondary text-xs py-2.5 min-h-[44px] border-kp-brand/40"
                    >
                      <Play className="w-4 h-4 text-kp-brand" />
                      <span>{t('khettrack.startFieldWork')}</span>
                    </button>

                    {!isSupabaseConfigured && (
                      <button
                        type="button"
                        onClick={() => sendDemoWaypoint(job)}
                        className="col-span-2 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-200 text-xs font-bold py-2 inline-flex items-center justify-center gap-1.5"
                      >
                        <FlaskConical className="w-3.5 h-3.5" />
                        <span>DEMO: Advance Simulated GPS Point</span>
                      </button>
                    )}
                  </div>
                )}

                <div className="flex flex-wrap gap-2 pt-2 border-t border-kp-border">
                  <CallButton phone={farmer?.phone || booking?.farmer_phone} label={t('common.callFarmer')} variant="secondary" size="md" />
                  {field?.gps_lat && field?.gps_lng && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${field.gps_lat},${field.gps_lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="kp-btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>{isHi ? 'रास्ता देखें' : 'Navigate'}</span>
                    </a>
                  )}
                  {job.status !== 'completed' && (
                    <button
                      type="button"
                      onClick={() => openComplete(job)}
                      className="kp-btn-primary flex-1 min-h-[44px]"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>{t('khettrack.completeFieldWork')}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(activeJob)} onClose={() => setActiveJob(null)} title={t('operator.completeJob')}>
        {activeJob && (
          <form onSubmit={submitJob} className="space-y-3.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="kp-label">{t('operator.startMeter')}</label>
                <input type="number" step="0.1" required value={form.start_hour_meter} onChange={(e) => setForm({ ...form, start_hour_meter: e.target.value })} className="kp-input" />
              </div>
              <div>
                <label className="kp-label">{t('operator.endMeter')}</label>
                <input type="number" step="0.1" required value={form.end_hour_meter} onChange={(e) => setForm({ ...form, end_hour_meter: e.target.value })} className="kp-input" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="kp-label">{t('operator.idleHours')}</label>
                <input type="number" step="0.1" min="0" value={form.idle_hours} onChange={(e) => setForm({ ...form, idle_hours: e.target.value })} className="kp-input" />
              </div>
              <div>
                <label className="kp-label">{t('operator.areaCompleted')}</label>
                <input type="number" step="0.1" min="0" value={form.area_completed_acres} onChange={(e) => setForm({ ...form, area_completed_acres: e.target.value })} className="kp-input" />
              </div>
            </div>

            <div>
              <label className="kp-label">{t('operator.dieselUsed')}</label>
              <input type="number" step="0.1" min="0" value={form.diesel_liters} onChange={(e) => setForm({ ...form, diesel_liters: e.target.value })} className="kp-input" />
            </div>

            <label className="flex items-center gap-3 p-3 rounded-xl border border-dashed border-kp-brand/50 bg-kp-soft/40 cursor-pointer">
              <Camera className="w-5 h-5 text-kp-brand shrink-0" />
              <div className="text-xs">
                <p className="font-semibold text-kp-text">{t('operator.fieldPhoto')}</p>
                <p className="text-kp-muted">{form.photo_name || 'JPG / PNG'}</p>
              </div>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => setForm({ ...form, photo_name: e.target.files?.[0]?.name || '' })} />
            </label>

            <label className="flex items-center gap-2.5 text-sm font-medium text-kp-text">
              <input type="checkbox" checked={form.farmer_confirmed} onChange={(e) => setForm({ ...form, farmer_confirmed: e.target.checked })} className="w-4 h-4 accent-kp-brand" />
              <span>{t('operator.farmerConfirm')}</span>
            </label>

            {activeJob.booking?.machine_type_id === 'mt_ch' && (
              <label className="flex items-center gap-2.5 text-sm font-medium text-amber-700 dark:text-amber-300 bg-amber-500/10 p-3 rounded-xl">
                <input type="checkbox" checked={form.straw_reaper_requested} onChange={(e) => setForm({ ...form, straw_reaper_requested: e.target.checked })} className="w-4 h-4 accent-amber-600" />
                <span>{t('operator.strawReaperFollowup')}</span>
              </label>
            )}

            {previewBilling && (
              <div className="rounded-xl bg-kp-soft p-3.5 text-xs space-y-1">
                <p>{t('operator.engineHours')}: <strong>{previewBilling.engineHours}</strong> | {t('operator.billableHours')}: <strong>{previewBilling.billableHours}</strong></p>
                <p className="text-kp-muted">{t('operator.idleNote')}</p>
                <p className="text-sm font-extrabold text-kp-primary dark:text-kp-brand pt-1">
                  {isHi ? 'अनुमानित बिल:' : 'Calculated Bill:'} {formatINR(previewBilling.totalAmount)}
                </p>
              </div>
            )}

            <button type="submit" className="kp-btn-primary w-full py-3.5 text-base min-h-[50px]">
              {t('operator.completeJob')}
            </button>
          </form>
        )}
      </Modal>
    </div>
  );
}
