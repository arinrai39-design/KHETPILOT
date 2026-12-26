/**
 * Configurable village-level Bigha <-> Acre conversions.
 * Never assume a universal bigha conversion across all MP regions!
 */

export function toCanonicalAcres(reportedArea, unit, bighaToAcreFactor = 0.625) {
  const area = Number(reportedArea);
  if (!Number.isFinite(area) || area <= 0) return 0;
  if (unit === 'acre') return round2(area);
  const factor = Number(bighaToAcreFactor);
  if (!Number.isFinite(factor) || factor <= 0) return 0;
  return round2(area * factor);
}

export function acresToBigha(acres, bighaToAcreFactor = 0.625) {
  const a = Number(acres);
  const factor = Number(bighaToAcreFactor);
  if (!Number.isFinite(a) || a <= 0 || !Number.isFinite(factor) || factor <= 0) return 0;
  return round2(a / factor);
}

export function round2(val) {
  return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
}
