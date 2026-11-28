import { useCallback, useEffect, useMemo, useState } from 'react';
import { House, Loader2, MapPin, RefreshCw, Settings2, Users } from 'lucide-react';
import ActionCards from './components/ActionCards.jsx';
import AssistantBar from './components/AssistantBar.jsx';
import NeighborhoodHub from './components/NeighborhoodHub.jsx';
import Onboarding from './components/Onboarding.jsx';
import RewardToast from './components/RewardToast.jsx';
import StatusBanner from './components/StatusBanner.jsx';
import { applyAiPicks, buildCandidates, topThree } from './lib/actions.js';
import { fetchAirData, summarizeAir } from './lib/airQuality.js';
import { rankActionsWithAI } from './lib/api.js';
import { impactSentence } from './lib/impact.js';
import { dateKey, load, save } from './lib/storage.js';

const REFRESH_MS = 30 * 60 * 1000;

function useAirData(location) {
  const [state, setState] = useState({ status: 'loading' });

  const reload = useCallback(async () => {
    setState((s) => ({ ...s, status: s.data ? 'refreshing' : 'loading' }));
    try {
      const data = await fetchAirData(location.lat, location.lon);
      setState({ status: 'ready', data });
    } catch (e) {
      setState((s) => (s.data ? { ...s, status: 'ready', stale: true } : { status: 'error', error: e.message }));
    }
  }, [location.lat, location.lon]);

  useEffect(() => {
    reload();
    const id = setInterval(reload, REFRESH_MS);
    return () => clearInterval(id);
  }, [reload]);

  return { ...state, reload };
}

function useCompletions() {
  const [completions, setCompletions] = useState(() => load('completions', {}));
  const toggle = (action) => {
    const key = dateKey();
    const today = { ...(completions[key] || {}) };
    const added = !today[action.id];
    if (added) {
      today[action.id] = { title: action.title, cigs: action.impact.cigs, co2: action.impact.co2, at: Date.now() };
    } else {
      delete today[action.id];
    }
    const next = { ...completions, [key]: today };
    save('completions', next);
    setCompletions(next);
    return added;
  };
  return { completions, completedToday: completions[dateKey()] || {}, toggle };
}

function Home({ household, air, onToast, completionsApi }) {
  const summary = useMemo(() => summarizeAir(air, household.members), [air, household.members]);
  const candidates = useMemo(() => buildCandidates(summary, household), [summary, household]);
  const [aiActions, setAiActions] = useState(null);
  const candidateKey = candidates.map((c) => c.id).join('|');

  useEffect(() => {
    let alive = true;
    setAiActions(null);
    rankActionsWithAI(candidates, { summary, household }).then((picks) => {
      if (alive) setAiActions(applyAiPicks(candidates, picks));
    });
    return () => {
      alive = false;
    };
    // Re-rank only when the set of candidate actions actually changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidateKey]);

  const actions = aiActions ?? topThree(candidates);

  const onToggle = (action) => {
    const added = completionsApi.toggle(action);
    if (added) onToast(impactSentence(action.impact));
  };

  return (
    <div className="flex flex-col gap-6">
      <StatusBanner air={air} summary={summary} household={household} />
      <ActionCards
        actions={actions}
        aiPicked={Boolean(aiActions)}
        completedToday={completionsApi.completedToday}
        completions={completionsApi.completions}
        onToggle={onToggle}
      />
      <AssistantBar summary={summary} household={household} />
    </div>
  );
}

export default function App() {
  const [household, setHousehold] = useState(() => load('household', null));
  const [editing, setEditing] = useState(false);

  if (!household || editing) {
    return (
      <Onboarding
        initial={household}
        onCancel={household ? () => setEditing(false) : null}
        onDone={(h) => {
          save('household', h);
          setHousehold(h);
          setEditing(false);
        }}
      />
    );
  }

  return <Main household={household} onEdit={() => setEditing(true)} />;
}

function Main({ household, onEdit }) {
  const [tab, setTab] = useState('home');
  const [toast, setToast] = useState(null);
  const air = useAirData(household.location);
  const completionsApi = useCompletions();
  const showToast = useCallback((text) => setToast({ text, id: Date.now() }), []);
  const closeToast = useCallback(() => setToast(null), []);

  const tabs = [
    { id: 'home', label: 'My day', Icon: House },
    { id: 'hub', label: 'Neighbourhood', Icon: Users },
  ];

  return (
    <div className="mx-auto max-w-3xl px-4 pt-5 pb-28 sm:pt-8">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold">Urban Air Quality Assistant</h1>
          <p className="flex items-center gap-1 text-ink-soft">
            <MapPin className="size-4" aria-hidden="true" /> {household.location.name}
            {household.location.region ? `, ${household.location.region}` : ''}
          </p>
        </div>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={air.reload}
            className="card tap flex items-center justify-center"
            aria-label="Refresh air forecast"
          >
            <RefreshCw className={`size-5 ${air.status === 'refreshing' ? 'animate-spin' : ''}`} aria-hidden="true" />
          </button>
          <button type="button" onClick={onEdit} className="card tap flex items-center gap-2 px-4 font-bold">
            <Settings2 className="size-5" aria-hidden="true" /> My household
          </button>
        </div>
      </header>

      <nav className="card mb-6 grid grid-cols-2 gap-2 p-1.5" aria-label="Sections">
        {tabs.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            aria-current={tab === id ? 'page' : undefined}
            className={`tap flex items-center justify-center gap-2 rounded-2xl font-bold ${
              tab === id ? 'bg-ink text-white' : 'text-ink-soft hover:bg-linen'
            }`}
          >
            <Icon className="size-5" aria-hidden="true" /> {label}
          </button>
        ))}
      </nav>

      <main>
        {tab === 'home' &&
          (air.status === 'loading' ? (
            <div className="card flex items-center gap-3 p-6 text-lg" role="status">
              <Loader2 className="size-6 animate-spin text-clean-fg" aria-hidden="true" /> Checking today's air for your
              family…
            </div>
          ) : air.status === 'error' ? (
            <div className="card flex flex-col gap-4 p-6" role="alert">
              <p className="text-lg">
                We couldn't reach the air forecast just now. This is usually a brief connection hiccup.
              </p>
              <button type="button" onClick={air.reload} className="tap self-start rounded-2xl bg-ink px-5 font-bold text-white">
                Try again
              </button>
            </div>
          ) : (
            <>
              {air.stale && (
                <p className="mb-4 rounded-2xl bg-moderate-bg px-4 py-3 text-moderate-fg">
                  Showing the last forecast we saved. We'll refresh when the connection is back.
                </p>
              )}
              <Home household={household} air={air.data} onToast={showToast} completionsApi={completionsApi} />
            </>
          ))}

        {tab === 'hub' && (
          <NeighborhoodHub household={household} completions={completionsApi.completions} onToast={showToast} />
        )}
      </main>

      <footer className="mt-10 text-center text-sm text-ink-soft">
        Air data: Open-Meteo / Copernicus CAMS · Map © OpenStreetMap contributors · Guidance only, not medical advice.
      </footer>

      <RewardToast toast={toast} onClose={closeToast} />
    </div>
  );
}
