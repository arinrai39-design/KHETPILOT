import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Radio, Tractor, AlertTriangle, CheckCircle2, Clock, RefreshCw, MessageSquarePlus, FlaskConical
} from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import LiveTrackingMap from '../../components/tracking/LiveTrackingMap';
import BookingTimeline from '../../components/tracking/BookingTimeline';
import KpiCard from '../../components/common/KpiCard';
import StatusBadge from '../../components/common/StatusBadge';
import CallButton from '../../components/common/CallButton';
import Modal from '../../components/common/Modal';
import { formatTimeAgo, isLocationStale } from '../../services/trackingService';

export default function LiveOperationsPage() {
  const { t, i18n } = useTranslation();
  const isHi = i18n.language === 'hi';
  const { isSupabaseConfigured } = useAuth();
  const { data, assignReplacementMachine, addInternalJobNote } = useData();
  const { showToast } = useToast();

  const [filter, setFilter] = useState('all');
  const [selectedJob, setSelectedJob] = useState(null);
  const [replacementMachineId, setReplacementMachineId] = useState('');
  const [replaceReason, setReplaceReason] = useState('');
  const [noteText, setNoteText] = useState('');

  const enrichedJobs = useMemo(() => {
    return data.jobs.map((job) => {
      const booking = data.bookings.find((b) => b.id === job.booking_id);
      const machine = data.machines.find((m) => m.id === job.machine_id);
      const operator = data.operators.find((o) => o.id === job.operator_id);
      const village = data.villages.find((v) => v.id === booking?.village_id);
      const field = data.fields.find((f) => f.id === booking?.field_id);
      const lastGps = (data.gps_tracking_points || []).find((pt) => pt.job_id === job.id) || null;
      const stale = job.status !== 'completed' && lastGps ? isLocationStale(lastGps.recorded_at) : false;
      const activeBreakdown = data.breakdown_reports.find(
        (br) => (br.job_id === job.id || br.machine_id === job.machine_id) && br.status !== 'cleared'
      );
      return { job, booking, machine, operator, village, field, lastGps, stale, activeBreakdown };
    });
  }, [data]);

  const counts = useMemo(() => ({
    active: enrichedJobs.filter((x) => x.job.status !== 'completed').length,
    travelling: enrichedJobs.filter((x) => ['travelling', 'reached_village'].includes(x.job.tracking_status)).length,
    working: enrichedJobs.filter((x) => x.job.status === 'in_progress' || x.job.tracking_status === 'working').length,
    stale: enrichedJobs.filter((x) => x.stale).length,
    breakdowns: data.breakdown_reports.filter((b) => b.status !== 'cleared').length,
    completed: enrichedJobs.filter((x) => x.job.status === 'completed').length
  }), [enrichedJobs, data.breakdown_reports]);

  const filtered = enrichedJobs.filter((item) => {
    if (filter === 'active') return item.job.status !== 'completed';
    if (filter === 'travelling') return ['travelling', 'reached_village'].includes(item.job.tracking_status);
    if (filter === 'stale') return item.stale;
    if (filter === 'breakdown') return Boolean(item.activeBreakdown);
    if (filter === 'completed') return item.job.status === 'completed';
    return true;
  });

  const mapMarkers = useMemo(() => {
    return enrichedJobs
      .filter((x) => x.lastGps)
      .map((x) => ({
        lat: Number(x.lastGps.latitude),
        lng: Number(x.lastGps.longitude),
        label: x.machine?.asset_code || 'TR',
        isWarning: Boolean(x.activeBreakdown || x.stale),
        popupHtml: `<strong>${x.machine?.asset_code || ''} — ${x.operator?.full_name || ''}</strong><br/>${x.booking?.booking_code || ''} • ${x.booking?.farmer_name || ''}<br/>${formatTimeAgo(x.lastGps.recorded_at, i18n.language)}`
      }));
  }, [enrichedJobs, i18n.language]);

  const availableReplacements = data.machines.filter(
    (m) => m.status === 'available' && m.id !== selectedJob?.job?.machine_id
  );

  const selectedTimeline = selectedJob
    ? (data.job_timeline_events || [])
        .filter((e) => e.booking_id === selectedJob.booking?.id || e.job_id === selectedJob.job?.id)
        .sort((a, b) => new Date(a.event_time) - new Date(b.event_time))
    : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold text-kp-text flex items-center gap-2">
            <Radio className="w-6 h-6 text-kp-brand" />
            <span>{t('khettrack.liveOps')}</span>
          </h1>
          <p className="text-xs text-kp-muted mt-0.5">
            {isHi
              ? 'सक्रिय मशीनों की अधिकृत लाइव स्थिति, टाइमलाइन, ब्रेकडाउन और रिप्लेसमेंट प्रबंधन'
              : 'Authorized live fleet map, Flipkart-style timelines, breakdowns, replacements & audit notes'}
          </p>
        </div>
        {!isSupabaseConfigured && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 border border-amber-500/35 px-3 py-1 text-[11px] font-bold text-amber-800 dark:text-amber-200">
            <FlaskConical className="w-3.5 h-3.5" />
            {t('common.demoMode')}
          </span>
        )}
      </div>

      {/* Live Ops KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
        <KpiCard title={isHi ? 'सक्रिय काम' : 'Active Jobs'} value={counts.active} icon={Radio} />
        <KpiCard title={isHi ? 'रास्ते में' : 'Travelling'} value={counts.travelling} icon={Tractor} accent="sky" />
        <KpiCard title={isHi ? 'खेत में चालू' : 'Working'} value={counts.working} icon={Tractor} />
        <KpiCard title={isHi ? 'पुराना GPS' : 'Delayed GPS'} value={counts.stale} icon={Clock} accent="warn" />
        <KpiCard title={isHi ? 'ब्रेकडाउन' : 'Breakdowns'} value={counts.breakdowns} icon={AlertTriangle} accent="danger" />
        <KpiCard title={isHi ? 'पूरे काम' : 'Completed'} value={counts.completed} icon={CheckCircle2} />
      </div>

      {/* Multi-Machine Map */}
      <div className="kp-card p-3 space-y-2">
        <div className="flex items-center justify-between px-1">
          <p className="text-xs font-bold text-kp-text">
            {isHi ? `नक्शे पर सक्रिय मशीनें (${mapMarkers.length})` : `Authorized Fleet Map (${mapMarkers.length} tracked)`}
          </p>
          <span className="text-[11px] text-kp-muted">OpenStreetMap • Leaflet</span>
        </div>
        <LiveTrackingMap machines={mapMarkers} heightClass="h-[340px]" />
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'all', label: t('common.all') },
          { id: 'active', label: isHi ? 'सक्रिय' : 'Active' },
          { id: 'travelling', label: isHi ? 'रास्ते में' : 'Travelling' },
          { id: 'stale', label: isHi ? 'पुराना GPS' : 'Stale GPS' },
          { id: 'breakdown', label: isHi ? 'ब्रेकडाउन' : 'Breakdowns' },
          { id: 'completed', label: isHi ? 'पूरे हुए' : 'Completed' }
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
              filter === f.id
                ? 'bg-kp-brand text-white dark:text-[#0E1B13] border-kp-brand'
                : 'bg-kp-surface text-kp-muted border-kp-border hover:text-kp-text'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Job Cards Grid */}
      <div className="grid md:grid-cols-2 gap-4">
        {filtered.map((item) => (
          <div key={item.job.id} className="kp-card p-4 space-y-3 hover:border-kp-brand/50">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-kp-brand">
                  {item.booking?.booking_code} • {item.machine?.asset_code}
                </p>
                <h2 className="font-display font-bold text-base text-kp-text">
                  {item.booking?.farmer_name} ({isHi ? item.village?.name_hi : item.village?.name})
                </h2>
                <p className="text-xs text-kp-muted mt-0.5">
                  {item.operator?.full_name} • GPS: {item.lastGps ? formatTimeAgo(item.lastGps.recorded_at, i18n.language) : (isHi ? 'उपलब्ध नहीं' : 'No fix yet')}
                </p>
              </div>
              <StatusBadge status={item.activeBreakdown ? 'breakdown' : item.job.status} />
            </div>

            {item.activeBreakdown && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-700 dark:text-red-300">
                <strong>{item.activeBreakdown.report_type === 'delay' ? 'DELAY:' : 'BREAKDOWN:'}</strong> {item.activeBreakdown.symptom}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-kp-border">
              <CallButton phone={item.operator?.phone} label={t('common.callOperator')} size="sm" variant="secondary" />
              <CallButton phone={item.booking?.farmer_phone} label={t('common.callFarmer')} size="sm" variant="ghost" />
              <button
                type="button"
                onClick={() => {
                  setSelectedJob(item);
                  setReplacementMachineId(data.machines.find((m) => m.status === 'available' && m.id !== item.job.machine_id)?.id || '');
                  setReplaceReason('');
                  setNoteText('');
                }}
                className="kp-btn-primary text-xs py-1.5 px-3 ml-auto"
              >
                <span>{isHi ? 'टाइमलाइन व प्रबंधन' : 'Timeline & Manage'}</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Job Detail + Timeline + Replacement + Note Modal */}
      <Modal
        open={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        title={selectedJob ? `${selectedJob.booking?.booking_code} — ${selectedJob.booking?.farmer_name}` : ''}
        maxWidth="max-w-2xl"
      >
        {selectedJob && (
          <div className="space-y-5">
            {/* Replace Machine preserving historical assignment */}
            {selectedJob.job.status !== 'completed' && (
              <div className="rounded-xl bg-kp-elevated border border-kp-border p-4 space-y-2.5">
                <p className="text-xs font-bold text-kp-text flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-kp-brand" />
                  {t('khettrack.replaceMachine')}
                </p>
                <div className="grid sm:grid-cols-2 gap-2">
                  <select className="kp-input text-xs py-2" value={replacementMachineId} onChange={(e) => setReplacementMachineId(e.target.value)}>
                    <option value="">{isHi ? 'मशीन चुनें' : 'Select available machine'}</option>
                    {availableReplacements.map((m) => (
                      <option key={m.id} value={m.id}>{m.asset_code} — {m.name}</option>
                    ))}
                  </select>
                  <input
                    className="kp-input text-xs py-2"
                    placeholder={isHi ? 'कारण (जैसे: ब्रेकडाउन)' : 'Reason (e.g., breakdown)'}
                    value={replaceReason}
                    onChange={(e) => setReplaceReason(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  disabled={!replacementMachineId}
                  onClick={() => {
                    assignReplacementMachine(selectedJob.job.id, replacementMachineId, replaceReason);
                    showToast(isHi ? 'नई मशीन तय की गई और पुराना इतिहास सुरक्षित रखा गया!' : 'Replacement assigned; history preserved!');
                    setSelectedJob(null);
                  }}
                  className="kp-btn-primary text-xs py-2"
                >
                  {t('khettrack.replaceMachine')}
                </button>
              </div>
            )}

            {/* Internal Note */}
            <div className="flex gap-2">
              <input
                className="kp-input text-xs py-2 flex-1"
                placeholder={isHi ? 'आंतरिक टिप्पणी जोड़ें (Audit logged)...' : 'Add internal note (Audit logged)...'}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />
              <button
                type="button"
                disabled={!noteText.trim()}
                onClick={() => {
                  addInternalJobNote(selectedJob.booking?.id, selectedJob.job.id, noteText);
                  setNoteText('');
                  showToast(isHi ? 'टिप्पणी टाइमलाइन में जुड़ गई।' : 'Note added to timeline & audit log.');
                }}
                className="kp-btn-secondary text-xs py-2"
              >
                <MessageSquarePlus className="w-4 h-4" />
                <span>{t('common.add')}</span>
              </button>
            </div>

            {/* Flipkart-style Journey Timeline */}
            <BookingTimeline events={selectedTimeline} />
          </div>
        )}
      </Modal>
    </div>
  );
}
