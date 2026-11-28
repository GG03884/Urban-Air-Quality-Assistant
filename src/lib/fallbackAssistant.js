// Offline assistant: rule-based answers used when the local model is not
// running or its reply can't be used, so the app never leaves a question unanswered.

import { formatHour, hourAt, levelFor, windowLabel } from './airQuality.js';
import { friendlyMember, mostVulnerable } from './household.js';
import { cigarettesFromExposure } from './impact.js';

function parseHour(q) {
  const m = q.match(/\b(\d{1,2})(?::\d{2})?\s*(am|pm|a\.m\.|p\.m\.)/i);
  if (!m) return null;
  let h = Number(m[1]) % 12;
  if (m[2].toLowerCase().startsWith('p')) h += 12;
  return h;
}

export function fallbackAnswer(question, { summary, household }) {
  const q = question.toLowerCase();
  const { level, current, best, bestLevel, th, hours } = summary;
  const bl = windowLabel(best);
  const who = friendlyMember(mostVulnerable(household.members));
  const hasPurifier = household.setup.includes('purifier');

  if (/window|ventilat|air (the|out)|open/.test(q)) {
    if (level === 'clean') return 'Yes, now is a good time. Open opposite windows for 10 to 15 minutes to let fresh air flow through, then enjoy the cleaner rooms.';
    if (bestLevel !== 'severe')
      return `Not just yet. Keep them closed for now and open them for 10 to 15 minutes around ${bl}, when the air clears. A rolled towel under drafty doors helps meanwhile.`;
    return `Better to keep them closed today. The air stays heavy, so ${bl} is the gentlest time for a very short 5-minute airing, if you need one.`;
  }

  if (/clean|purif|bedroom|cheap|budget|filter|indoor|room|mop|dust|fan/.test(q)) {
    if (hasPurifier)
      return 'Close the bedroom door and run your purifier on high for 30 minutes before sleep. Wet-mop instead of sweeping, and run the kitchen fan while cooking.';
    return 'The cheapest big win is a box-fan filter: tape four MERV-13 filters to a box fan, about ₹2,500. Add wet-mopping instead of sweeping and keep the bedroom door closed.';
  }

  if (/mask|n95/.test(q)) {
    return level === 'clean'
      ? 'A mask is optional right now since the air is fresh. On hazy days, a snug N95 with the nose clip pinched works far better than a cloth mask.'
      : 'Yes, a snug N95 is a kind choice outdoors today. Pinch the nose clip so it seals well. Cloth and surgical masks filter much less.';
  }

  const askedHour = parseHour(q);
  if (askedHour != null) {
    const slot = hourAt(hours, askedHour);
    if (slot) {
      const l = levelFor(slot.pm25, th);
      const t = formatHour(askedHour);
      if (l === 'clean') return `${t} looks lovely, with fresh air expected. A good time to head out.`;
      if (l === 'moderate') return `${t} looks a little hazy. A short, gentle outing is fine; for longer time outside, ${bl} is better.`;
      return `${t} looks heavy with haze, so a cosy indoor plan is kinder then. ${bl} is the clearest stretch to aim for.`;
    }
  }

  if (/outside|go out|walk|run|jog|exercise|park|play|school|commute|cycle|garden/.test(q)) {
    if (level === 'clean') return `Yes, the air is fresh right now. It's a nice time for ${who} to get outside. The clearest stretch today is ${bl}.`;
    if (level === 'moderate')
      return `A short outing is fine now. For longer walks or play, especially for ${who}, aim for ${bl} when the air is clearest.`;
    return `Right now is a better time to stay cosy indoors. The air is clearest around ${bl}, so plan outdoor time for then. A snug N95 helps for any trips you can't move.`;
  }

  if (/cigarette|impact|how bad|pm|number|level|quality/.test(q)) {
    const cigs = cigarettesFromExposure(current.pm25, 24);
    return `PM2.5 is about ${Math.round(current.pm25)} µg/m³ now. Breathing that all day would be like ${cigs.toFixed(1)} cigarettes' worth of smoke, which is exactly why small habits like closed windows help so much.`;
  }

  const lines = {
    clean: `The air is fresh right now. Enjoy time outside, and air the house out. The clearest stretch today is ${bl}.`,
    moderate: `The air is a little hazy. Keep windows mostly closed, keep outings short, and plan longer ones for ${bl}.`,
    severe: `It's a cosy indoor day. Keep windows closed, run a purifier or box fan, and save outdoor time for ${bl}.`,
  };
  return lines[level];
}
