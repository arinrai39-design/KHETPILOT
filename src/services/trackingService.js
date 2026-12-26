/**
 * KhetTrack — Live GPS Tracking, OSRM Routing, Flipkart-Style Timeline & Realtime Service.
 *
 * PRIVACY & HONESTY RULES:
 *  - Never fabricate live coordinates in production.
 *  - Demo simulation is strictly isolated and permanently labeled DEMO MODE.
 *  - Never invent ETA if routing API fails.
 *  - Track operators ONLY during active assigned jobs.
 */
import { isSupabaseConfigured, supabase } from '../lib/supabase';

export const STALE_THRESHOLD_MINS = 3;

/**
 * Exact 15-stage Flipkart-style agricultural booking journey.
 */
export const JOURNEY_STAGES = [
  { key: 'request_received', labelEn: 'Booking Request Received', labelHi: 'बुकिंग अनुरोध प्राप्त हुआ' },
  { key: 'under_review', labelEn: 'Booking Under Review', labelHi: 'बुकिंग की जाँच चल रही है' },
  { key: 'booking_confirmed', labelEn: 'Booking Confirmed', labelHi: 'बुकिंग की पुष्टि हो गई' },
  { key: 'operator_assigned', labelEn: 'Operator Assigned', labelHi: 'ऑपरेटर तय हो गया' },
  { key: 'machine_assigned', labelEn: 'Machine Assigned', labelHi: 'मशीन तय हो गई' },
  { key: 'job_scheduled', labelEn: 'Job Scheduled', labelHi: 'काम का समय तय हुआ' },
  { key: 'journey_started', labelEn: 'Operator Started Journey', labelHi: 'ऑपरेटर रवाना हुआ' },
  { key: 'on_the_way', labelEn: 'Machine On The Way', labelHi: 'मशीन रास्ते में है' },
  { key: 'reached_village', labelEn: 'Reached Village', labelHi: 'गाँव पहुँच गई' },
  { key: 'reached_field', labelEn: "Reached Farmer's Field", labelHi: 'किसान के खेत पर पहुँची' },
  { key: 'work_started', labelEn: 'Field Work Started', labelHi: 'खेत में काम शुरू हुआ' },
  { key: 'work_completed', labelEn: 'Field Work Completed', labelHi: 'खेत का काम पूरा हुआ' },
  { key: 'farmer_confirmed', labelEn: 'Farmer Confirmation', labelHi: 'किसान की पुष्टि हुई' },
  { key: 'invoice_generated', labelEn: 'Invoice Generated', labelHi: 'बिल तैयार हुआ' },
  { key: 'payment_completed', labelEn: 'Payment Completed', labelHi: 'भुगतान पूरा हुआ' }
];

export const STAGE_LABEL_MAP = Object.fromEntries(
  JOURNEY_STAGES.map((s) => [s.key, { en: s.labelEn, hi: s.labelHi }])
);

/**
 * Representative hub->Sanwer field coordinates ONLY for clearly labeled DEMO MODE simulation.
 * NEVER inserted into live Supabase gps_tracking_points.
 */
export const DEMO_ROUTE_WAYPOINTS = [
  { lat: 22.8255, lng: 75.8577, label: 'Dharti Agri Yard (Indore North)' },
  { lat: 22.8520, lng: 75.8512, label: 'Ujjain Highway Junction' },
  { lat: 22.8814, lng: 75.8440, label: 'Kshipra Crossing' },
  { lat: 22.9098, lng: 75.8384, label: 'Pali Road Turn' },
  { lat: 22.9362, lng: 75.8325, label: 'Sanwer Outer' },
  { lat: 22.9585, lng: 75.8288, label: 'Sanwer Village Center' },
  { lat: 22.9762, lng: 75.8263, label: 'Nahar Wala Khet (Destination)' }
];

export const INDORE_DEFAULT_CENTER = [22.885, 75.842];

export function haversineKm(lat1, lng1, lat2, lng2) {
  if (![lat1, lng1, lat2, lng2].every((v) => Number.isFinite(Number(v)))) return null;
  const R = 6371;
  const dLat = ((Number(lat2) - Number(lat1)) * Math.PI) / 180;
  const dLng = ((Number(lng2) - Number(lng1)) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((Number(lat1) * Math.PI) / 180) *
      Math.cos((Number(lat2) * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

export function isLocationStale(recordedAt, thresholdMins = STALE_THRESHOLD_MINS) {
  if (!recordedAt) return true;
  const ageMs = Date.now() - new Date(recordedAt).getTime();
  return !Number.isFinite(ageMs) || ageMs > thresholdMins * 60 * 1000;
}

export function formatTimeAgo(timestamp, lang = 'en') {
  if (!timestamp) return lang === 'hi' ? 'उपलब्ध नहीं' : 'Unavailable';
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(timestamp).getTime()) / 1000));
  if (diffSec < 15) return lang === 'hi' ? 'अभी-अभी' : 'Just now';
  if (diffSec < 60) return lang === 'hi' ? `${diffSec} सेकंड पहले` : `${diffSec}s ago`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return lang === 'hi' ? `${diffMin} मिनट पहले` : `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return lang === 'hi' ? `${diffHr} घंटे पहले` : `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  return lang === 'hi' ? `${diffDay} दिन पहले` : `${diffDay}d ago`;
}

export function formatEta(durationMinutes, lang = 'en') {
  if (!Number.isFinite(durationMinutes) || durationMinutes <= 0) return null;
  const mins = Math.max(1, Math.round(durationMinutes));
  if (mins < 60) return lang === 'hi' ? `लगभग ${mins} मिनट` : `~${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return lang === 'hi'
    ? `लगभग ${h} घंटा ${m > 0 ? `${m} मिनट` : ''}`.trim()
    : `~${h}h ${m > 0 ? `${m}m` : ''}`.trim();
}

/**
 * Fetch driving route via public OSRM API.
 * Gracefully falls back with routingAvailable: false and NO invented ETA if request fails.
 */
export async function fetchRouteOSRM(fromLat, fromLng, toLat, toLng, signal) {
  const straightKm = haversineKm(fromLat, fromLng, toLat, toLng);
  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${Number(fromLng)},${Number(fromLat)};${Number(toLng)},${Number(toLat)}?overview=full&geometries=geojson`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    if (signal) signal.addEventListener('abort', () => controller.abort(), { once: true });

    const res = await fetch(url, { signal: controller.signal });
    clearTimeout(timer);

    if (!res.ok) throw new Error(`OSRM HTTP ${res.status}`);
    const json = await res.json();
    const route = json?.routes?.[0];
    if (!route?.geometry?.coordinates?.length) throw new Error('No route geometry');

    return {
      routingAvailable: true,
      coordinates: route.geometry.coordinates.map(([lng, lat]) => [lat, lng]),
      distanceKm: Math.round((route.distance / 1000) * 100) / 100,
      durationMins: Math.round(route.duration / 60),
      source: 'osrm'
    };
  } catch {
    return {
      routingAvailable: false,
      coordinates:
        straightKm != null
          ? [
              [Number(fromLat), Number(fromLng)],
              [Number(toLat), Number(toLng)]
            ]
          : [],
      distanceKm: straightKm,
      durationMins: null, // Never invent ETA when routing fails!
      source: 'fallback_straight'
    };
  }
}

/**
 * Persist a real GPS coordinate row to Supabase `gps_tracking_points`.
 */
export async function saveRealGpsPoint({ machineId, jobId, operatorId, latitude, longitude, accuracyMeters, speedKmph, headingDeg }) {
  if (!isSupabaseConfigured || !supabase) {
    return { ok: false, error: 'SUPABASE_NOT_CONFIGURED' };
  }
  const { data, error } = await supabase
    .from('gps_tracking_points')
    .insert({
      machine_id: machineId,
      job_id: jobId,
      operator_id: operatorId,
      latitude: Number(latitude),
      longitude: Number(longitude),
      accuracy_meters: accuracyMeters != null ? Math.round(Number(accuracyMeters) * 100) / 100 : null,
      speed_kmph: speedKmph != null && Number.isFinite(Number(speedKmph)) ? Math.round(Number(speedKmph) * 3.6 * 100) / 100 : null,
      heading_deg: headingDeg != null && Number.isFinite(Number(headingDeg)) ? Math.round(Number(headingDeg) * 100) / 100 : null,
      source: 'operator_phone',
      recorded_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) return { ok: false, error: error.message };

  if (jobId) {
    await supabase
      .from('jobs')
      .update({ last_gps_at: data.recorded_at, gps_sharing_active: true })
      .eq('id', jobId);
  }
  return { ok: true, data };
}

export async function fetchLatestGpsForJob(jobId) {
  if (!isSupabaseConfigured || !supabase || !jobId) return null;
  const { data, error } = await supabase
    .from('gps_tracking_points')
    .select('*')
    .eq('job_id', jobId)
    .order('recorded_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) return null;
  return data;
}

export async function fetchBookingTimelineLive(bookingId, jobId) {
  if (!isSupabaseConfigured || !supabase) return [];
  let query = supabase
    .from('job_timeline_events')
    .select('*')
    .order('event_time', { ascending: true });

  if (bookingId && jobId) {
    query = query.or(`booking_id.eq.${bookingId},job_id.eq.${jobId}`);
  } else if (bookingId) {
    query = query.eq('booking_id', bookingId);
  } else if (jobId) {
    query = query.eq('job_id', jobId);
  } else {
    return [];
  }

  const { data, error } = await query;
  if (error) return [];
  return data || [];
}

export async function insertTimelineEventLive({ bookingId, jobId, eventType, titleEn, titleHi, notes = null, details = {}, photoPath = null, actorId = null }) {
  if (!isSupabaseConfigured || !supabase) return { ok: false, error: 'SUPABASE_NOT_CONFIGURED' };
  const { data, error } = await supabase
    .from('job_timeline_events')
    .insert({
      booking_id: bookingId || null,
      job_id: jobId || null,
      event_type: eventType,
      title_en: titleEn || STAGE_LABEL_MAP[eventType]?.en || eventType,
      title_hi: titleHi || STAGE_LABEL_MAP[eventType]?.hi || eventType,
      notes,
      details,
      photo_path: photoPath,
      actor_id: actorId,
      event_time: new Date().toISOString()
    })
    .select()
    .maybeSingle();

  // Duplicate milestone unique violation (23505) is handled gracefully
  if (error && error.code === '23505') return { ok: true, duplicate: true };
  if (error) return { ok: false, error: error.message };
  return { ok: true, data };
}

/**
 * Subscribe to Supabase Realtime updates for one job's GPS points & booking timeline.
 * Returns a strict cleanup function to prevent duplicate subscriptions & memory leaks.
 */
export function subscribeToBookingTracking({ bookingId, jobId, onGpsPoint, onTimelineEvent }) {
  if (!isSupabaseConfigured || !supabase) return () => {};
  const channelName = `khettrack_${bookingId || 'b'}_${jobId || 'j'}_${Date.now()}`;
  const channel = supabase.channel(channelName);

  if (jobId && onGpsPoint) {
    channel.on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'gps_tracking_points', filter: `job_id=eq.${jobId}` },
      (payload) => {
        if (payload?.new) onGpsPoint(payload.new);
      }
    );
  }

  if (bookingId && onTimelineEvent) {
    channel.on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'job_timeline_events', filter: `booking_id=eq.${bookingId}` },
      (payload) => {
        if (payload?.new) onTimelineEvent(payload.new);
      }
    );
  } else if (jobId && onTimelineEvent) {
    channel.on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'job_timeline_events', filter: `job_id=eq.${jobId}` },
      (payload) => {
        if (payload?.new) onTimelineEvent(payload.new);
      }
    );
  }

  channel.subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
