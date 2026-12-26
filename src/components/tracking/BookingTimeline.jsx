import React from 'react';
import { useTranslation } from 'react-i18next';
import { Check, AlertTriangle, Clock, Camera } from 'lucide-react';
import { JOURNEY_STAGES } from '../../services/trackingService';
import { formatDateTime } from '../../utils/format';

/**
 * Flipkart-style vertical connected booking timeline.
 * Renders strictly from actual timeline events stored in DB / demo store.
 * Never fabricates completed stages.
 */
export default function BookingTimeline({ events = [], warnings = [], className = '' }) {
  const { i18n } = useTranslation();
  const isHi = i18n.language === 'hi';

  const eventMap = new Map();
  events.forEach((ev) => {
    if (!eventMap.has(ev.event_type)) {
      eventMap.set(ev.event_type, ev);
    }
  });

  // Determine highest completed milestone index strictly from actual persisted events
  let lastCompletedIdx = -1;
  JOURNEY_STAGES.forEach((stage, idx) => {
    if (eventMap.has(stage.key)) {
      lastCompletedIdx = idx;
    }
  });

  const warningEvents = [
    ...events.filter((e) => e.event_type === 'breakdown_reported' || e.event_type === 'delay_reported' || e.event_type === 'replacement_assigned'),
    ...(warnings || [])
  ];

  const currentIdx = lastCompletedIdx >= 0 && lastCompletedIdx < JOURNEY_STAGES.length - 1
    ? lastCompletedIdx
    : lastCompletedIdx === JOURNEY_STAGES.length - 1
    ? lastCompletedIdx
    : 0;

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Breakdown / Delay / Replacement Warning Callouts */}
      {warningEvents.length > 0 && (
        <div className="space-y-2">
          {warningEvents.map((w, idx) => {
            const isReplacement = w.event_type === 'replacement_assigned';
            return (
              <div
                key={w.id || `warn_${idx}`}
                className={`rounded-xl border px-3.5 py-2.5 flex items-start gap-2.5 text-xs ${
                  isReplacement
                    ? 'border-sky-500/35 bg-sky-500/10 text-sky-800 dark:text-sky-200'
                    : 'border-red-500/35 bg-red-500/10 text-red-700 dark:text-red-300'
                }`}
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <div className="flex-1 min-w-0">
                  <p className="font-bold">{isHi ? (w.title_hi || w.title_en) : (w.title_en || w.title_hi)}</p>
                  {w.notes && <p className="opacity-90 mt-0.5">{w.notes}</p>}
                  {w.event_time && (
                    <p className="text-[10px] opacity-75 mt-1">{formatDateTime(w.event_time, i18n.language)}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 15-stage connected vertical timeline */}
      <ol className="relative space-y-0">
        {JOURNEY_STAGES.map((stage, idx) => {
          const ev = eventMap.get(stage.key);
          const isCompleted = Boolean(ev);
          const isCurrent = isCompleted && idx === currentIdx && idx < JOURNEY_STAGES.length - 1;
          const isFinalDone = isCompleted && idx === JOURNEY_STAGES.length - 1;
          const isLast = idx === JOURNEY_STAGES.length - 1;
          const lineGreen = idx < lastCompletedIdx;

          return (
            <li key={stage.key} className="relative flex items-start gap-3.5 pb-5 last:pb-0">
              {/* Vertical connecting line */}
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`absolute left-[11px] top-6 bottom-0 w-[2px] transition-colors ${
                    lineGreen ? 'bg-kp-brand' : 'bg-kp-border'
                  }`}
                />
              )}

              {/* Progress Dot */}
              <div className="relative z-10 mt-0.5 shrink-0">
                {isCurrent ? (
                  <span className="relative flex h-6 w-6">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-kp-brand opacity-45" />
                    <span className="relative inline-flex items-center justify-center rounded-full h-6 w-6 bg-kp-brand text-white dark:text-[#0E1B13] shadow-sm">
                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                    </span>
                  </span>
                ) : isCompleted || isFinalDone ? (
                  <span className="inline-flex items-center justify-center rounded-full h-6 w-6 bg-kp-brand text-white dark:text-[#0E1B13]">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                ) : (
                  <span className="inline-flex items-center justify-center rounded-full h-6 w-6 bg-kp-elevated border-2 border-kp-border text-kp-muted">
                    <span className="w-1.5 h-1.5 rounded-full bg-kp-muted/50" />
                  </span>
                )}
              </div>

              {/* Stage Content */}
              <div className={`flex-1 min-w-0 pt-0.5 ${isCompleted ? '' : 'opacity-55'}`}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className={`text-sm font-bold leading-snug ${
                    isCurrent
                      ? 'text-kp-brand'
                      : isCompleted
                      ? 'text-kp-text'
                      : 'text-kp-muted font-medium'
                  }`}>
                    {isHi ? stage.labelHi : stage.labelEn}
                  </p>
                  {ev?.event_time ? (
                    <span className="text-[11px] text-kp-muted inline-flex items-center gap-1 whitespace-nowrap">
                      <Clock className="w-3 h-3" />
                      {formatDateTime(ev.event_time, i18n.language)}
                    </span>
                  ) : null}
                </div>

                {ev?.notes && (
                  <p className="text-xs text-kp-muted mt-1 leading-relaxed">{ev.notes}</p>
                )}
                {ev?.photo_path && (
                  <span className="mt-1.5 inline-flex items-center gap-1 rounded-lg bg-kp-soft px-2 py-1 text-[11px] font-semibold text-kp-brand">
                    <Camera className="w-3 h-3" />
                    {isHi ? 'फोटो संलग्न' : 'Photo attached'}
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
