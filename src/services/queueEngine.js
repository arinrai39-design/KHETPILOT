/**
 * Transparent Fair Queue Engine for KHETPILOT.
 * Ranks queued/confirmed bookings using explainable criteria:
 *  - Request timestamp (FIFO fairness)
 *  - Preferred date urgency
 *  - Village travel time clustering
 *  - Agreed group commitment
 *  - Optional manual admin override (with mandatory audit reason)
 */

export function calculateQueueRanking(bookings, villages, machineTypes) {
  const villageMap = Object.fromEntries((villages || []).map((v) => [v.id, v]));
  const typeMap = Object.fromEntries((machineTypes || []).map((t) => [t.id, t]));

  const eligible = (bookings || []).filter((b) =>
    ['queued', 'confirmed', 'new', 'under_review', 'delayed'].includes(b.status)
  );

  const now = Date.now();

  const scored = eligible.map((b) => {
    const village = villageMap[b.village_id] || { name: 'Indore', travel_time_mins: 25, group_discount_pct: 0 };
    const mType = typeMap[b.machine_type_id] || { name_en: 'Machine', slug: 'tractor_rotavator' };

    const createdMs = new Date(b.created_at || now).getTime();
    const waitHours = Math.max(0, (now - createdMs) / (1000 * 60 * 60));
    const waitScore = Math.min(40, Math.round(waitHours * 0.6));

    const prefDateMs = new Date(b.preferred_date || now).getTime();
    const daysAway = (prefDateMs - now) / (1000 * 60 * 60 * 24);
    const urgencyScore = daysAway <= 0 ? 30 : daysAway <= 2 ? 24 : daysAway <= 5 ? 16 : 8;

    const travelPenalty = Math.min(12, Math.round((village.travel_time_mins || 25) / 5));
    const groupBonus = b.group_id ? 10 : 0;
    const overrideBoost = b.queue_override_score || 0;

    const priorityScore = waitScore + urgencyScore + groupBonus + overrideBoost - travelPenalty;

    const reasonsEn = [
      `FIFO wait: +${waitScore}`,
      `Date urgency: +${urgencyScore}`,
      groupBonus ? `Village group booking: +${groupBonus}` : null,
      `Travel buffer (${village.travel_time_mins} min): -${travelPenalty}`,
      b.queue_override_reason ? `Admin override: ${b.queue_override_reason}` : null
    ].filter(Boolean);

    const reasonsHi = [
      `कतार प्रतीक्षा: +${waitScore}`,
      `तारीख प्राथमिकता: +${urgencyScore}`,
      groupBonus ? `समूह बुकिंग: +${groupBonus}` : null,
      `गाँव दूरी (${village.travel_time_mins} मिनट): -${travelPenalty}`,
      b.queue_override_reason ? `एडमिन कारण: ${b.queue_override_reason}` : null
    ].filter(Boolean);

    return {
      booking_id: b.id,
      booking_code: b.booking_code,
      farmer_id: b.farmer_id,
      farmer_name: b.farmer_name,
      farmer_phone: b.farmer_phone,
      village_id: b.village_id,
      village_name: village.name,
      village_name_hi: village.name_hi || village.name,
      machine_type_id: b.machine_type_id,
      machine_type_name: mType.name_en,
      machine_type_name_hi: mType.name_hi || mType.name_en,
      preferred_date: b.preferred_date,
      crop: b.crop,
      status: b.status,
      estimated_units: b.estimated_units,
      billing_unit: b.billing_unit,
      priority_score: priorityScore,
      is_admin_override: Boolean(b.queue_override_reason),
      override_reason: b.queue_override_reason || null,
      reason_en: reasonsEn.join(' • '),
      reason_hi: reasonsHi.join(' • ')
    };
  });

  scored.sort((a, b) => {
    if (a.is_admin_override !== b.is_admin_override) return a.is_admin_override ? -1 : 1;
    if (b.priority_score !== a.priority_score) return b.priority_score - a.priority_score;
    return new Date(a.preferred_date) - new Date(b.preferred_date);
  });

  return scored.map((item, idx) => ({
    ...item,
    queue_position: idx + 1,
    estimated_window: estimateServiceWindow(idx, item.machine_type_id, machineTypes)
  }));
}

function estimateServiceWindow(index, machineTypeId, machineTypes) {
  const mType = (machineTypes || []).find((t) => t.id === machineTypeId);
  const capacityPerDay = mType?.slug === 'combine_harvester' ? 2 : mType?.slug === 'seed_drill' ? 4 : 5;
  const dayOffset = Math.floor(index / capacityPerDay);
  const start = new Date();
  start.setDate(start.getDate() + dayOffset);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10)
  };
}
