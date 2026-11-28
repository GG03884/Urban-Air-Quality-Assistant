import { windowLabel } from './airQuality.js';
import { friendlyMember, mostVulnerable } from './household.js';

/** Calm, plain-English status copy tailored to the most vulnerable member. */
export function statusCopy(summary, household) {
  const { level, best, bestLevel } = summary;
  const who = mostVulnerable(household.members);
  const whoName = friendlyMember(who);
  const bl = windowLabel(best);

  if (level === 'clean') {
    return {
      label: 'Fresh air',
      headline: 'Fresh air right now. A lovely time to open the windows.',
      sub:
        who === 'adults'
          ? `Enjoy time outside. The clearest stretch today is ${bl}.`
          : `A good time for ${whoName} to step outside. Clearest stretch: ${bl}.`,
    };
  }

  if (level === 'moderate') {
    return {
      label: 'A little hazy',
      headline: `The air is a little hazy. Short outings are fine; save longer ones for ${bl}.`,
      sub:
        who === 'adults'
          ? 'Keep windows mostly closed and air the house out briefly when it clears.'
          : `Keep ${whoName} cosy indoors for long stretches and plan their time out for ${bl}.`,
    };
  }

  const clearing =
    bestLevel === 'severe'
      ? `The air stays heavy most of the day; ${bl} is the gentlest stretch.`
      : `It clears up around ${bl}.`;
  return {
    label: 'Stay-cosy day',
    headline: `A cosy indoor day. Keep windows closed for now. ${clearing}`,
    sub:
      who === 'adults'
        ? 'Plan errands for the clearer hours and keep indoor air fresh with the tips below.'
        : `Keep ${whoName} snug indoors and save any outdoor time for ${bl}.`,
  };
}
