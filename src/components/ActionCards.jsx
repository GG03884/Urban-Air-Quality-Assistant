import { Check, Sparkles } from 'lucide-react';
import { formatCigs, formatKg } from '../lib/impact.js';
import Icon from './Icon.jsx';
import WeeklyImpact from './WeeklyImpact.jsx';

function impactHint({ cigs, co2 }) {
  const parts = [];
  const c = formatCigs(cigs);
  const k = formatKg(co2);
  if (c) parts.push(`≈ ${c} worth of smoke avoided`);
  if (k) parts.push(`${k} CO₂ saved`);
  return parts.join(' · ');
}

export default function ActionCards({ actions, aiPicked, completedToday, onToggle, completions }) {
  return (
    <section aria-labelledby="actions-title" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="actions-title" className="text-2xl font-bold">
          Today's 3 small steps
        </h2>
        {aiPicked && (
          <span className="inline-flex items-center gap-1 text-sm text-ink-soft">
            <Sparkles className="size-4" aria-hidden="true" /> Picked for your family by local AI
          </span>
        )}
      </div>

      <ul className="flex flex-col gap-4">
        {actions.map((a) => {
          const done = Boolean(completedToday[a.id]);
          const hint = impactHint(a.impact);
          return (
            <li key={a.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={done}
                onClick={() => onToggle(a)}
                className={`card flex w-full items-start gap-4 p-4 text-left transition-colors sm:p-5 ${
                  done ? 'border-clean-fg/40 bg-clean-bg/60' : 'hover:bg-linen'
                }`}
              >
                <span
                  className={`mt-0.5 flex size-12 shrink-0 items-center justify-center rounded-2xl ${
                    done ? 'bg-clean-fg text-white' : 'bg-linen text-clean-fg'
                  }`}
                >
                  {done ? <Check className="size-7" aria-hidden="true" /> : <Icon name={a.icon} className="size-6" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-lg font-bold ${done ? 'line-through decoration-2 opacity-70' : ''}`}>
                    {a.title}
                  </span>
                  <span className="mt-1 block text-ink-soft">{a.detail}</span>
                  {hint && <span className="mt-2 block text-sm font-bold text-clean-fg">{hint}</span>}
                </span>
                <span className="sr-only">{done ? 'Done. Tap to undo.' : 'Tap when done.'}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <WeeklyImpact completions={completions} />
    </section>
  );
}
