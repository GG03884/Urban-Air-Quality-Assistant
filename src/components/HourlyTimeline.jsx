import { formatHour, levelFor } from '../lib/airQuality.js';
import { LEVEL_UI } from './levelStyles.js';

const HOURS_SHOWN = 12;

export default function HourlyTimeline({ summary }) {
  const { hours, th, best } = summary;
  const shown = hours.slice(0, HOURS_SHOWN);
  const bestIdx = best ? new Set([best.startIdx, best.startIdx + 1]) : new Set();

  return (
    <div className="rounded-2xl bg-white/85 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-bold">Next 12 hours</h3>
        <ul className="flex flex-wrap gap-3 text-sm" aria-label="Timeline legend">
          {['clean', 'moderate', 'severe'].map((l) => (
            <li key={l} className="flex items-center gap-1.5">
              <span className={`inline-block size-4 rounded ${LEVEL_UI[l].mark}`} aria-hidden="true" />
              {LEVEL_UI[l].word}
            </li>
          ))}
        </ul>
      </div>

      <ol className="flex gap-1" aria-label="Hourly air forecast">
        {shown.map((h, i) => {
          const l = levelFor(h.pm25, th);
          const isBest = bestIdx.has(i);
          return (
            <li key={h.time} className="flex flex-1 flex-col items-center gap-1">
              <span
                className={`block h-10 w-full rounded-lg ${LEVEL_UI[l].mark} ${
                  isBest ? 'ring-3 ring-clean-fg ring-offset-2' : ''
                }`}
                title={`${formatHour(h.hour)}: ${LEVEL_UI[l].word}`}
              />
              <span className="sr-only">
                {i === 0 ? 'Now' : formatHour(h.hour)}: {LEVEL_UI[l].word} air{isBest ? ', clearest window' : ''}
              </span>
              <span className="text-xs text-ink-soft" aria-hidden="true">
                {i === 0 ? 'Now' : i % 3 === 0 ? formatHour(h.hour).replace(' ', '') : ''}
              </span>
            </li>
          );
        })}
      </ol>
      {best && best.startIdx < HOURS_SHOWN && (
        <p className="mt-2 text-sm text-ink-soft">The outlined blocks are your clearest window.</p>
      )}
    </div>
  );
}
