// Deterministic impact math. Kept simple, transparent and conservative.
//
// Cigarette equivalence: Berkeley Earth estimate that breathing air with
// 22 µg/m³ of PM2.5 for 24 hours is roughly comparable to smoking one
// cigarette. So cigarettes = (PM2.5 × hours) / (22 × 24).
//
// CO2 per passenger-km: typical petrol car ≈ 0.17 kg, city bus/metro ≈ 0.03 kg.

export const PM25_PER_CIGARETTE_DAY = 22;
export const CO2_KG_PER_KM = { car: 0.17, carpool: 0.085, bus: 0.03, walk: 0 };
export const TYPICAL_COMMUTE_KM = 12;

export function cigarettesFromExposure(pm25, hours) {
  if (!pm25 || pm25 <= 0 || !hours) return 0;
  return (pm25 * hours) / (PM25_PER_CIGARETTE_DAY * 24);
}

export function avoidedCigarettes(fromPm, toPm, hours) {
  return cigarettesFromExposure(Math.max(0, (fromPm ?? 0) - (toPm ?? 0)), hours);
}

export function co2Saved(km = TYPICAL_COMMUTE_KM, from = 'car', to = 'bus') {
  return Math.max(0, km * (CO2_KG_PER_KM[from] - CO2_KG_PER_KM[to]));
}

export function formatCigs(n) {
  if (!n || n < 0.05) return null;
  if (n < 1) return `${n.toFixed(1)} cigarette's`;
  const v = n < 10 ? n.toFixed(1) : Math.round(n);
  return `${v} cigarettes'`;
}

export function formatKg(kg) {
  if (!kg || kg < 0.05) return null;
  return `${kg < 10 ? kg.toFixed(1) : Math.round(kg)} kg`;
}

/** Plain-English reward line for the toast. */
export function impactSentence({ cigs = 0, co2 = 0 }) {
  const parts = [];
  const c = formatCigs(cigs);
  const k = formatKg(co2);
  if (c) parts.push(`kept about ${c} worth of smoke out of your family's lungs`);
  if (k) parts.push(`saved ${k} of CO₂`);
  if (!parts.length) return 'Every calm, careful choice adds up. Well done.';
  return `Lovely! That ${parts.join(' and ')}.`;
}
