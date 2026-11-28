import { statusCopy } from '../lib/copy.js';
import AirDetailsDrawer from './AirDetailsDrawer.jsx';
import HourlyTimeline from './HourlyTimeline.jsx';
import Icon from './Icon.jsx';
import ListenButton from './ListenButton.jsx';
import { LEVEL_UI } from './levelStyles.js';

export default function StatusBanner({ air, summary, household }) {
  const ui = LEVEL_UI[summary.level];
  const copy = statusCopy(summary, household);

  return (
    <section
      aria-labelledby="status-headline"
      className={`rounded-card border border-edge p-5 sm:p-6 ${ui.bg} ${ui.fg}`}
    >
      <div className="flex items-start gap-4">
        <span className="flex size-16 shrink-0 items-center justify-center rounded-3xl bg-white/80">
          <Icon name={ui.icon} className="size-9" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold uppercase tracking-wider">{copy.label}</p>
          <h2 id="status-headline" className="mt-1 text-2xl leading-snug font-bold sm:text-[1.7rem]">
            {copy.headline}
          </h2>
          <p className="mt-2 text-lg text-ink">{copy.sub}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-4">
        <ListenButton text={`${copy.headline} ${copy.sub}`} />
      </div>

      <div className="mt-4 flex flex-col gap-4 text-ink">
        <HourlyTimeline summary={summary} />
        <AirDetailsDrawer air={air} />
      </div>
    </section>
  );
}
