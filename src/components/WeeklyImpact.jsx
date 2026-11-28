import { useState } from 'react';
import { Award, ChevronDown } from 'lucide-react';
import { lastNDays } from '../lib/storage.js';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function weeklyTotals(completions) {
  const days = lastNDays(7).map((key) => {
    const items = Object.values(completions[key] || {});
    return {
      key,
      label: DAY_NAMES[new Date(`${key}T12:00:00`).getDay()],
      count: items.length,
      cigs: items.reduce((s, x) => s + (x.cigs || 0), 0),
      co2: items.reduce((s, x) => s + (x.co2 || 0), 0),
    };
  });
  return {
    days,
    count: days.reduce((s, d) => s + d.count, 0),
    cigs: days.reduce((s, d) => s + d.cigs, 0),
    co2: days.reduce((s, d) => s + d.co2, 0),
  };
}

export default function WeeklyImpact({ completions }) {
  const [open, setOpen] = useState(false);
  const t = weeklyTotals(completions);
  const max = Math.max(3, ...t.days.map((d) => d.count));

  return (
    <div className="card">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="weekly-impact"
        className="tap flex w-full items-center gap-3 px-4 py-3 text-left"
      >
        <Award className="size-6 text-clean-fg" aria-hidden="true" />
        <span className="flex-1 font-bold">Your week: {t.count} healthy steps</span>
        <ChevronDown className={`size-6 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>

      {open && (
        <div id="weekly-impact" className="px-4 pb-5">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-2xl bg-clean-bg p-3 text-clean-fg">
              <div className="text-2xl font-bold tabular-nums">{t.count}</div>
              <div className="text-sm">steps done</div>
            </div>
            <div className="rounded-2xl bg-clean-bg p-3 text-clean-fg">
              <div className="text-2xl font-bold tabular-nums">{t.cigs.toFixed(1)}</div>
              <div className="text-sm">cigarettes' worth of smoke avoided</div>
            </div>
            <div className="rounded-2xl bg-clean-bg p-3 text-clean-fg">
              <div className="text-2xl font-bold tabular-nums">{t.co2.toFixed(1)}</div>
              <div className="text-sm">kg CO₂ saved</div>
            </div>
          </div>

          <ol className="mt-4 flex h-28 items-end gap-2" aria-label="Steps per day this week">
            {t.days.map((d) => (
              <li key={d.key} className="flex flex-1 flex-col items-center justify-end gap-1 self-stretch">
                <span
                  className="w-full rounded-t-lg bg-clean-mark"
                  style={{ height: `${(d.count / max) * 100}%`, minHeight: d.count ? 6 : 2 }}
                  aria-hidden="true"
                />
                <span className="text-xs text-ink-soft">{d.label}</span>
                <span className="sr-only">
                  {d.label}: {d.count} steps
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
