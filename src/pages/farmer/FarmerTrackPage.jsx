import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ArrowLeft, RefreshCw, Navigation, Clock, WifiOff, AlertTriangle,
  CheckCircle2, FlaskConical, Play, Pause, Tractor, MapPin, ShieldCheck
} from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import LiveTrackingMap from '../../components/tracking/LiveTrackingMap';
import BookingTimeline from '../../components/tracking/BookingTimeline';
import StatusBadge from '../../components/common/StatusBadge';
import CallButton from '../../components/common/CallButton';
import {
  DEMO_ROUTE_WAYPOINTS,
  fetchBookingTimelineLive,
  fetchLatestGpsForJob,
  fetchRouteOSRM,
  formatEta,
  formatTimeAgo,
  isLocationStale,
  subscribeToBookingTracking
} from '../../services/trackingService';
import { formatDate } from '../../utils/format';
import { formatPhoneDisplay } from '../../utils/phone';

export default function FarmerTrackPage() {
  const { bookingId } = useParams();
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { isSupabaseConfigured } = useAuth();
  const { data } = useData();

  const booking = data.bookings.find((b) => b.id === bookingId) || data.bookings[0];
  const job = booking ? data.jobs.find((j) => j.booking_id === booking.id) : null;
  const machine = data.machines.find((m) => m.id === (job?.machine_id || booking?.assigned_machine_id));
  const machineType = data.machine_types.find((mt) => mt.id === booking?.machine_type_id);
  const operator = data.operators.find((o) => o.id === (job?.operator_id || booking?.assigned_operator_id));
  const village = data.villages.find((v) => v.id === booking?.village_id);
  const field = data.fields.find((f) => f.id === booking?.field_id);

  const destination = useMemo(() => {
    if (field?.gps_lat && field?.gps_lng) {
      return { lat: Number(field.gps_lat), lng: Number(field.gps_lng) };
    }
    return null;
  }, [field]);

  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [liveGps, setLiveGps] = useState(null);
  const [liveTimeline, setLiveTimeline] = useState([]);
  const [routeInfo, setRouteInfo] = useState({ coordinates: [], distanceKm: null, durationMins: null, routingAvailable: false });
  const [refreshing, setRefreshing] = useState(false);

  // Strictly isolated DEMO MODE simulation (never mixed with real Supabase GPS!)
  const [demoSimActive, setDemoSimActive] = useState(false);
  const [demoIdx, setDemoIdx] = useState(0);
  const simTimerRef = useRef(null);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Load initial live data & subscribe to Supabase Realtime with strict cleanup
  const refreshLive = async () => {
    if (!booking) return;
    setRefreshing(true);
    if (isSupabaseConfigured) {
      const [gps, tl] = await Promise.all([
        job?.id ? fetchLatestGpsForJob(job.id) : Promise.resolve(null),
        fetchBookingTimelineLive(booking.id, job?.id)
      ]);
      if (gps) setLiveGps(gps);
      if (tl?.length) setLiveTimeline(tl);
    }
    setTimeout(() => setRefreshing(false), 300);
  };

  useEffect(() => {
    refreshLive();
    if (!isSupabaseConfigured || !booking) return;
    const unsubscribe = subscribeToBookingTracking({
      bookingId: booking.id,
      jobId: job?.id,
      onGpsPoint: (pt) => setLiveGps(pt),
      onTimelineEvent: (ev) => {
        setLiveTimeline((prev) => (prev.some((x) => x.id === ev.id) ? prev : [...prev, ev]));
      }
    });
    return unsubscribe;
  }, [booking?.id, job?.id, isSupabaseConfigured]);

  // Isolated Demo Mode simulator (disabled when live Supabase is connected)
  useEffect(() => {
    if (!demoSimActive || isSupabaseConfigured) {
      if (simTimerRef.current) clearInterval(simTimerRef.current);
      return;
    }
    simTimerRef.current = setInterval(() => {
      setDemoIdx((prev) => (prev < DEMO_ROUTE_WAYPOINTS.length - 1 ? prev + 1 : prev));
    }, 2400);
    return () => clearInterval(simTimerRef.current);
  }, [demoSimActive, isSupabaseConfigured]);

  const demoPoint = useMemo(() => {
    if (!demoSimActive || isSupabaseConfigured) return null;
    const wp = DEMO_ROUTE_WAYPOINTS[demoIdx];
    return {
      latitude: wp.lat,
      longitude: wp.lng,
      accuracy_meters: 12,
      recorded_at: new Date().toISOString(),
      source: 'demo',
      waypointLabel: wp.label
    };
  }, [demoSimActive, demoIdx, isSupabaseConfigured]);

  const storedDemoGps = useMemo(() => {
    if (isSupabaseConfigured || !job) return null;
    return (data.gps_tracking_points || []).find((pt) => pt.job_id === job.id) || null;
  }, [data.gps_tracking_points, job, isSupabaseConfigured]);

  const activeGps = demoPoint || liveGps || storedDemoGps;
  const isCompleted = booking?.status === 'completed' || job?.status === 'completed';
  const stale = activeGps && !isCompleted ? isLocationStale(activeGps.recorded_at) : false;

  const machineCoords = activeGps
    ? { lat: Number(activeGps.latitude), lng: Number(activeGps.longitude) }
    : null;

  // Fetch OSRM route when both coordinates exist
  useEffect(() => {
    if (!machineCoords || !destination) {
      setRouteInfo({ coordinates: [], distanceKm: null, durationMins: null, routingAvailable: false });
      return;
    }
    const ctrl = new AbortController();
    fetchRouteOSRM(machineCoords.lat, machineCoords.lng, destination.lat, destination.lng, ctrl.signal).then(
      (res) => setRouteInfo(res)
    );
    return () => ctrl.abort();
  }, [machineCoords?.lat, machineCoords?.lng, destination?.lat, destination?.lng]);

  const timelineEvents = useMemo(() => {
    if (isSupabaseConfigured && liveTimeline.length) return liveTimeline;
    return (data.job_timeline_events || [])
      .filter((e) => e.booking_id === booking?.id || (job?.id && e.job_id === job.id))
      .sort((a, b) => new Date(a.event_time) - new Date(b.event_time));
  }, [isSupabaseConfigured, liveTimeline, data.job_timeline_events, booking?.id, job?.id]);

  if (!booking) {
    return (
      <div className="kp-card p-8 text-center space-y-3">
        <p className="text-sm text-kp-muted">{t('farmer.noBookings')}</p>
        <Link to="/farmer/bookings" className="kp-btn-primary">{t('nav.myBookings')}</Link>
      </div>
    );
  }

  const activeBreakdown = data.breakdown_reports.find(
    (br) => (br.job_id === job?.id || br.machine_id === machine?.id) && br.status !== 'cleared'
  );

  const etaLabel = routeInfo.routingAvailable ? formatEta(routeInfo.durationMins, i18n.language) : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link to="/farmer/bookings" className="inline-flex items-center gap-1.5 text-sm font-semibold text-kp-muted hover:text-kp-text">
          <ArrowLeft className="w-4 h-4" />
          <span>{t('common.back')}</span>
        </Link>
        <StatusBadge status={booking.status} />
      </div>

      <div>
        <p className="text-xs font-bold text-kp-brand">{booking.booking_code} • {t('khettrack.title')}</p>
        <h1 className="font-display text-2xl font-extrabold text-kp-text">
          {isHi ? machineType?.name_hi : machineType?.name_en}
        </h1>
      </div>

      {/* Explicit DEMO MODE label — never presented as real live GPS */}
      {(!isSupabaseConfigured || demoPoint) && (
        <div className="rounded-xl border border-amber-500/40 bg-amber-500/12 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-amber-800 dark:text-amber-200">
          <div className="flex items-center gap-2 font-bold">
            <FlaskConical className="w-4 h-4 shrink-0" />
            <span>{t('khettrack.demoModeActive')}</span>
          </div>
          {!isSupabaseConfigured && !isCompleted && (
            <button
              type="button"
              onClick={() => {
                if (!demoSimActive) setDemoIdx(0);
                setDemoSimActive((v) => !v);
              }}
              className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold inline-flex items-center gap-1 shrink-0"
            >
              {demoSimActive ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              <span>{demoSimActive ? 'Stop' : 'Simulate'}</span>
            </button>
          )}
        </div>
      )}

      {/* Breakdown / Delay / Offline / Stale / Completed Warnings */}
      {activeBreakdown && (
        <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3.5 flex items-start gap-2.5 text-xs text-red-700 dark:text-red-300">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">
              {activeBreakdown.report_type === 'delay'
                ? (isHi ? 'मशीन पहुँचने में देरी की सूचना' : 'Delay Reported')
                : (isHi ? 'मशीन में खराबी (ब्रेकडाउन) — हमारी टीम दूसरी मशीन की व्यवस्था कर रही है' : 'Machine Breakdown — Team arranging replacement')}
            </p>
            <p className="mt-0.5">{activeBreakdown.symptom}</p>
          </div>
        </div>
      )}

      {!isOnline && (
        <div className="rounded-xl border border-orange-500/35 bg-orange-500/10 px-3.5 py-2.5 text-xs text-orange-800 dark:text-orange-200 flex items-center gap-2">
          <WifiOff className="w-4 h-4 shrink-0" />
          <span>{t('khettrack.offlineWarning')}</span>
        </div>
      )}

      {isCompleted && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{t('khettrack.completedStopped')}</span>
        </div>
      )}

      {stale && !isCompleted && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-800 dark:text-amber-200 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{t('khettrack.staleWarning')}</span>
        </div>
      )}

      {/* Live Map Card */}
      <div className="kp-card p-3 space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="flex items-center gap-2 text-xs font-bold">
            <span className={`w-2.5 h-2.5 rounded-full ${activeGps && !stale && !isCompleted ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
            <span className="text-kp-text">
              {demoPoint
                ? t('khettrack.demoModeActive')
                : !activeGps
                ? t('khettrack.noCoordinates')
                : isCompleted
                ? t('khettrack.completedStopped')
                : stale
                ? (isHi ? 'पुराना स्थान' : 'Stale Location')
                : t('khettrack.liveAvailable')}
            </span>
          </div>
          <button
            type="button"
            onClick={refreshLive}
            className="inline-flex items-center gap-1 text-xs font-semibold text-kp-brand hover:underline"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{t('khettrack.refreshLocation')}</span>
          </button>
        </div>

        <LiveTrackingMap
          machineLocation={machineCoords}
          machineLabel={machine?.asset_code || 'Tractor'}
          isLive={Boolean(activeGps && !stale && !isCompleted)}
          destination={destination}
          destinationLabel={field?.field_name || (isHi ? 'आपका खेत' : 'Your Field')}
          routeCoordinates={routeInfo.coordinates}
          routeIsFallback={!routeInfo.routingAvailable}
          heightClass="h-[300px]"
        />

        {!destination && (
          <div className="rounded-xl bg-amber-500/10 border border-amber-500/30 px-3 py-2 text-xs text-amber-800 dark:text-amber-200 flex items-center justify-between gap-2">
            <span>{t('khettrack.missingFieldCoords')}</span>
            <Link to="/farmer/fields" className="font-bold underline shrink-0">{t('nav.myFields')}</Link>
          </div>
        )}

        {activeGps && destination && !routeInfo.routingAvailable && (
          <p className="text-[11px] text-kp-muted px-1">{t('khettrack.routeUnavailable')}</p>
        )}

        {/* Route KPI Strip */}
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-kp-elevated p-2.5">
            <p className="text-[10px] text-kp-muted flex items-center justify-center gap-1"><Navigation className="w-3 h-3" /> {t('khettrack.distanceRemaining')}</p>
            <p className="font-display font-extrabold text-sm text-kp-text mt-0.5">
              {routeInfo.distanceKm != null ? `${routeInfo.distanceKm} km` : '—'}
            </p>
          </div>
          <div className="rounded-xl bg-kp-elevated p-2.5">
            <p className="text-[10px] text-kp-muted flex items-center justify-center gap-1"><Clock className="w-3 h-3" /> {t('khettrack.eta')}</p>
            <p className="font-display font-extrabold text-sm text-kp-brand mt-0.5">
              {etaLabel || '—'}
            </p>
          </div>
          <div className="rounded-xl bg-kp-elevated p-2.5">
            <p className="text-[10px] text-kp-muted">{t('khettrack.lastUpdated')}</p>
            <p className="font-bold text-xs text-kp-text mt-1">
              {activeGps ? formatTimeAgo(activeGps.recorded_at, i18n.language) : '—'}
            </p>
          </div>
        </div>
        {activeGps?.accuracy_meters != null && (
          <p className="text-[11px] text-kp-muted px-1 flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-kp-brand" />
            {t('khettrack.accuracy')}: ±{Math.round(activeGps.accuracy_meters)}m
          </p>
        )}
      </div>

      {/* Machine & Operator Details */}
      <div className="kp-card p-4 space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-kp-soft text-kp-brand flex items-center justify-center shrink-0">
              <Tractor className="w-6 h-6" />
            </div>
            <div className="text-xs space-y-0.5">
              <p className="font-display font-bold text-sm text-kp-text">
                {machine ? `${machine.name} (${machine.asset_code})` : (isHi ? 'मशीन आवंटन प्रतीक्षित' : 'Machine pending assignment')}
              </p>
              <p className="text-kp-muted">
                {operator ? `${operator.full_name} • ${formatPhoneDisplay(operator.phone)}` : (isHi ? 'ऑपरेटर तय होना बाकी' : 'Operator pending')}
              </p>
              <p className="text-kp-muted flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {isHi ? village?.name_hi : village?.name} • {field?.field_name || '—'} • {formatDate(booking.preferred_date, i18n.language)}
              </p>
            </div>
          </div>
        </div>
        {operator?.phone && (
          <CallButton phone={operator.phone} label={t('common.callOperator')} size="lg" className="w-full" />
        )}
      </div>

      {/* Flipkart-Style 15-Stage Vertical Timeline */}
      <div className="kp-card p-5 space-y-4">
        <h2 className="font-display text-base font-extrabold text-kp-text">
          {t('khettrack.journeyTitle')}
        </h2>
        <BookingTimeline events={timelineEvents} />
      </div>
    </div>
  );
}
