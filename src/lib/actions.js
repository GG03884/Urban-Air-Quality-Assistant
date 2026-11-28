// Deterministic action engine: builds a scored list of candidate actions from
// the air forecast + household. The local model (when running) picks and
// re-words the top 3; otherwise the top 3 by score are used as-is.

import { levelFor, windowLabel, formatHour } from './airQuality.js';
import {
  avoidedCigarettes,
  cigarettesFromExposure,
  co2Saved,
  TYPICAL_COMMUTE_KM,
} from './impact.js';

const SENSITIVE_BONUS = 10;

export function buildCandidates(summary, household) {
  const { level, current, best, worst, th, morningAvg } = summary;
  const m = new Set(household.members);
  const s = new Set(household.setup);
  const pm = current.pm25 ?? 0;
  const smoggy = level !== 'clean';
  const severe = level === 'severe';
  const sensitive = m.has('children') || m.has('seniors') || m.has('asthma');
  const bl = windowLabel(best);
  const bestPm = best?.avg ?? pm;
  const peakPm = worst?.avg ?? pm;
  const indoorPm = pm * (s.has('purifier') ? 0.5 : 0.7);
  const out = [];

  if (best) {
    out.push({
      id: 'best-window-outing',
      icon: 'Sun',
      title: `Plan outdoor time for ${bl}`,
      detail: `That's when the air is clearest today. Errands, play and walks fit nicely in this window.`,
      impact: { cigs: avoidedCigarettes(peakPm, bestPm, 1), co2: 0 },
      score: 55 + (smoggy ? 15 : 0),
    });
  }

  if (level === 'clean') {
    out.push({
      id: 'ventilate-now',
      icon: 'Wind',
      title: 'Open the windows for 15 minutes now',
      detail: 'The outside air is fresh. A quick cross-breeze clears out stale indoor air and cooking smells.',
      impact: { cigs: cigarettesFromExposure(Math.max(0, indoorPm - pm), 2), co2: 0 },
      score: 70,
    });
  } else if (best && levelFor(best.avg, th) !== 'severe') {
    out.push({
      id: 'ventilate-window',
      icon: 'Wind',
      title: `Air the house out at ${formatHour(best.start.hour)}`,
      detail: 'Open opposite windows for 10–15 minutes when the air clears, then close them again.',
      impact: { cigs: cigarettesFromExposure(Math.max(0, indoorPm - bestPm), 2), co2: 0 },
      score: 45,
    });
  }

  if (smoggy) {
    out.push({
      id: 'windows-closed',
      icon: 'House',
      title: best ? `Keep windows shut until ${formatHour(best.start.hour)}` : 'Keep windows shut today',
      detail: 'Closed windows and a rolled towel under drafty doors keep most of the outdoor haze out.',
      impact: { cigs: cigarettesFromExposure(pm * 0.3, 6), co2: 0 },
      score: 55 + (severe ? 20 : 0),
    });
  }

  if (s.has('purifier')) {
    out.push({
      id: 'purifier-bedroom',
      icon: 'AirVent',
      title: 'Run the purifier in the bedroom before bed',
      detail: 'Close the door and run it on high for 30 minutes before sleep. The room you sleep in matters most.',
      impact: { cigs: cigarettesFromExposure(pm * 0.35, 8), co2: 0 },
      score: 45 + (smoggy ? 20 : 0) + (sensitive ? SENSITIVE_BONUS : 0),
    });
  } else {
    out.push({
      id: 'diy-box-fan',
      icon: 'Box',
      title: 'Make a box-fan air filter',
      detail:
        'Tape 4 MERV-13 filters to a box fan (Corsi-Rosenthal box). About ₹2,500 / $60, and it cleans a bedroom nearly as well as a purifier.',
      impact: { cigs: cigarettesFromExposure(pm * 0.35, 8), co2: 0 },
      score: 40 + (severe ? 25 : smoggy ? 10 : 0) + (sensitive ? SENSITIVE_BONUS : 0),
    });
  }

  out.push({
    id: 'wet-mop',
    icon: 'Droplets',
    title: 'Wet-mop instead of sweeping',
    detail: 'Sweeping lifts settled dust back into the air. A damp mop or cloth traps it for good.',
    impact: { cigs: cigarettesFromExposure(Math.max(10, pm * 0.15), 3), co2: 0 },
    score: 32 + (s.has('purifier') ? 0 : 15) + (smoggy ? 5 : 0),
  });

  if (s.has('gasStove')) {
    out.push({
      id: 'cooking-fan',
      icon: 'CookingPot',
      title: 'Run the exhaust fan while cooking',
      detail: 'Switch it on before lighting the stove and leave it 10 minutes after. Lids on pots help too.',
      impact: { cigs: cigarettesFromExposure(60, 1), co2: 0 },
      score: 45 + (m.has('children') || m.has('asthma') ? SENSITIVE_BONUS : 0),
    });
  }

  if (s.has('car')) {
    out.push({
      id: 'share-ride',
      icon: 'Bus',
      title: 'Share the ride or hop on the bus today',
      detail: 'One car fewer on the road means less traffic haze on your street. Check the carpool board.',
      impact: { cigs: cigarettesFromExposure(pm * 0.2, 1), co2: co2Saved(TYPICAL_COMMUTE_KM, 'car', 'bus') },
      score: 40 + (severe ? 10 : 0),
    });
  }

  if (s.has('transit') && smoggy) {
    out.push({
      id: 'n95-commute',
      icon: 'Shirt',
      title: 'Wear a snug N95 mask for the commute',
      detail: 'A well-fitted N95 filters most fine particles. Pinch the nose clip so no air leaks around it.',
      impact: { cigs: cigarettesFromExposure(pm * 0.8, 1), co2: 0 },
      score: 50 + (severe ? 15 : 0),
    });
  }

  if (m.has('seniors') && smoggy && best) {
    out.push({
      id: 'senior-walk',
      icon: 'Glasses',
      title: `Move the elders' walk to ${bl}`,
      detail: 'Mornings hold the heaviest haze in winter. Gentle indoor stretches are a cosy swap until then.',
      impact: { cigs: avoidedCigarettes(morningAvg, bestPm, 1), co2: 0 },
      score: 55 + SENSITIVE_BONUS,
    });
  }

  if (m.has('children') && smoggy) {
    out.push({
      id: 'kids-indoor-play',
      icon: 'Gamepad2',
      title: 'Plan an indoor play hour',
      detail: `Little lungs breathe faster. Board games, dancing or a blanket fort now, outdoor play at ${bl}.`,
      impact: { cigs: avoidedCigarettes(pm, indoorPm, 1) * 1.5, co2: 0 },
      score: 55 + SENSITIVE_BONUS,
    });
  }

  if (m.has('asthma') && smoggy) {
    out.push({
      id: 'asthma-ready',
      icon: 'HeartPulse',
      title: 'Keep the reliever inhaler close today',
      detail: "Follow your doctor's asthma plan, keep the inhaler in your bag, and rest if breathing feels tight.",
      impact: { cigs: 0, co2: 0 },
      score: 50 + (severe ? 20 : 0),
    });
  }

  if (m.has('runner') && best) {
    out.push({
      id: 'runner-shift',
      icon: 'Footprints',
      title: smoggy ? `Shift today's run to ${bl}` : 'Enjoy your run in the fresh air',
      detail: smoggy
        ? 'Running means breathing 2–3 times more air. The clearer window, or an easy indoor session, is kinder.'
        : 'Conditions are good. Main roads still carry more fumes, so choose a park route if you can.',
      impact: { cigs: avoidedCigarettes(pm, bestPm, 1) * 2.5, co2: 0 },
      score: 50 + (smoggy ? 15 : 0),
    });
  }

  if (smoggy) {
    out.push({
      id: 'no-incense',
      icon: 'Flame',
      title: 'Skip incense and candles today',
      detail: 'They add fine smoke indoors when the air outside is already heavy.',
      impact: { cigs: cigarettesFromExposure(30, 2), co2: 0 },
      score: 30,
    });
  }

  return out.sort((a, b) => b.score - a.score);
}

export function topThree(candidates) {
  return candidates.slice(0, 3);
}

/** Merge AI picks ({id,title,detail}) back onto candidate objects (icon, impact). */
export function applyAiPicks(candidates, picks) {
  if (!Array.isArray(picks)) return null;
  const byId = new Map(candidates.map((c) => [c.id, c]));
  const merged = picks
    .filter((p) => byId.has(p.id))
    .map((p) => ({
      ...byId.get(p.id),
      title: p.title?.trim() || byId.get(p.id).title,
      detail: p.detail?.trim() || byId.get(p.id).detail,
      ai: true,
    }));
  const unique = [...new Map(merged.map((x) => [x.id, x])).values()];
  return unique.length === 3 ? unique : null;
}
