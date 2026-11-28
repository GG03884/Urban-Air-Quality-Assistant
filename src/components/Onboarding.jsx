import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Loader2, LocateFixed, MapPin, Search } from 'lucide-react';
import { searchCity } from '../lib/airQuality.js';
import { MEMBER_OPTIONS, SETUP_OPTIONS } from '../lib/household.js';
import Icon from './Icon.jsx';

const STEPS = ['Where do you live?', 'Who lives at home?', 'Your home & commute'];

function OptionTile({ option, selected, onToggle }) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={selected}
      onClick={onToggle}
      className={`card tap flex min-h-16 w-full items-center gap-4 px-4 py-3 text-left text-lg transition-colors ${
        selected ? 'border-clean-fg bg-clean-bg text-clean-fg' : 'hover:bg-linen'
      }`}
    >
      <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-white/80">
        <Icon name={option.icon} className="size-6" />
      </span>
      <span className="flex-1 font-bold">{option.label}</span>
      <span
        className={`flex size-8 items-center justify-center rounded-full border-2 ${
          selected ? 'border-clean-fg bg-clean-fg text-white' : 'border-edge'
        }`}
      >
        {selected && <Check className="size-5" aria-hidden="true" />}
      </span>
    </button>
  );
}

export default function Onboarding({ initial, onDone, onCancel }) {
  const [step, setStep] = useState(0);
  const [location, setLocation] = useState(initial?.location ?? null);
  const [members, setMembers] = useState(initial?.members ?? []);
  const [setup, setSetup] = useState(initial?.setup ?? []);
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      return;
    }
    const t = setTimeout(async () => {
      try {
        setResults(await searchCity(query));
        setMessage('');
      } catch {
        setMessage('City search is unavailable right now. Please try again.');
      }
    }, 350);
    return () => clearTimeout(t);
  }, [query]);

  const useMyLocation = () => {
    if (!navigator.geolocation) {
      setMessage('Location is not available in this browser. Please search for your city.');
      return;
    }
    setBusy(true);
    setMessage('');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocation({
          name: 'My neighbourhood',
          region: 'Current location',
          lat: Number(pos.coords.latitude.toFixed(4)),
          lon: Number(pos.coords.longitude.toFixed(4)),
        });
        setBusy(false);
      },
      () => {
        setBusy(false);
        setMessage("We couldn't get your location. Please search for your city instead.");
      },
      { timeout: 10000, maximumAge: 600000 },
    );
  };

  const toggleMember = (id) =>
    setMembers((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));

  const toggleSetup = (opt) =>
    setSetup((s) => {
      if (s.includes(opt.id)) return s.filter((x) => x !== opt.id);
      // purifier vs budget hacks are mutually exclusive
      const cleared = opt.group === 'air' ? s.filter((x) => !['purifier', 'budget'].includes(x)) : s;
      return [...cleared, opt.id];
    });

  const canNext = [Boolean(location), members.length > 0, true][step];

  const finish = () =>
    onDone({ location, members, setup: setup.length ? setup : ['budget'], createdAt: Date.now() });

  return (
    <main className="mx-auto flex min-h-dvh max-w-xl flex-col px-4 py-8 sm:py-12">
      <header className="mb-6">
        <p className="font-bold text-clean-fg">Urban Air Quality Assistant</p>
        <h1 className="mt-1 text-3xl font-bold">Let's set up your home</h1>
        <p className="mt-1 text-ink-soft">Three quick taps. Everything stays on this device.</p>
      </header>

      <ol className="mb-6 flex gap-3" aria-label="Setup progress">
        {STEPS.map((label, i) => (
          <li key={label} className="flex-1">
            <span
              className={`block h-2 rounded-full ${i <= step ? 'bg-clean-fg' : 'bg-edge'}`}
              aria-hidden="true"
            />
            <span className="sr-only">
              Step {i + 1}: {label} {i < step ? '(done)' : i === step ? '(current)' : ''}
            </span>
          </li>
        ))}
      </ol>

      <section aria-labelledby="step-title" className="flex-1">
        <h2 id="step-title" className="mb-4 text-2xl font-bold">
          {step + 1}. {STEPS[step]}
        </h2>

        {step === 0 && (
          <div className="flex flex-col gap-4">
            <button
              type="button"
              onClick={useMyLocation}
              disabled={busy}
              className="tap flex min-h-14 items-center justify-center gap-3 rounded-2xl bg-clean-fg px-5 text-lg font-bold text-white hover:opacity-95 disabled:opacity-70"
            >
              {busy ? <Loader2 className="size-6 animate-spin" aria-hidden="true" /> : <LocateFixed className="size-6" aria-hidden="true" />}
              Use my location
            </button>

            <label className="block">
              <span className="mb-2 block font-bold">Or search for your city</span>
              <span className="card tap flex items-center gap-3 px-4">
                <Search className="size-6 text-ink-soft" aria-hidden="true" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. Delhi, Lahore, Hyderabad"
                  className="min-h-14 w-full bg-transparent text-lg outline-none"
                  autoComplete="off"
                />
              </span>
            </label>

            {results.length > 0 && (
              <ul className="flex flex-col gap-3" aria-label="City results">
                {results.map((r) => {
                  const selected = location?.lat === r.lat && location?.lon === r.lon;
                  return (
                    <li key={r.id}>
                      <button
                        type="button"
                        onClick={() => setLocation(r)}
                        aria-pressed={selected}
                        className={`card tap flex w-full items-center gap-3 px-4 py-3 text-left ${
                          selected ? 'border-clean-fg bg-clean-bg' : 'hover:bg-linen'
                        }`}
                      >
                        <MapPin className="size-6 shrink-0 text-clean-fg" aria-hidden="true" />
                        <span>
                          <span className="block font-bold">{r.name}</span>
                          <span className="block text-ink-soft">{r.region}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {location && (
              <p className="rounded-2xl bg-clean-bg px-4 py-3 text-clean-fg" role="status">
                <Check className="mr-2 inline size-5" aria-hidden="true" />
                Selected: <strong>{location.name}</strong>
                {location.region ? `, ${location.region}` : ''}
              </p>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-4" role="group" aria-label="Household members">
            <p className="text-ink-soft">Tap everyone who applies. We'll gently look after the most sensitive person.</p>
            {MEMBER_OPTIONS.map((o) => (
              <OptionTile key={o.id} option={o} selected={members.includes(o.id)} onToggle={() => toggleMember(o.id)} />
            ))}
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-4" role="group" aria-label="Home and commute">
            <p className="text-ink-soft">This helps us suggest tips that fit your budget and routine.</p>
            {SETUP_OPTIONS.map((o) => (
              <OptionTile key={o.id} option={o} selected={setup.includes(o.id)} onToggle={() => toggleSetup(o)} />
            ))}
          </div>
        )}

        {message && (
          <p className="mt-4 rounded-2xl bg-moderate-bg px-4 py-3 text-moderate-fg" role="alert">
            {message}
          </p>
        )}
      </section>

      <nav className="mt-8 flex gap-4" aria-label="Setup navigation">
        {step > 0 ? (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className="card tap flex min-h-14 items-center justify-center gap-2 px-5 font-bold"
          >
            <ArrowLeft className="size-5" aria-hidden="true" /> Back
          </button>
        ) : (
          onCancel && (
            <button type="button" onClick={onCancel} className="card tap min-h-14 px-5 font-bold">
              Cancel
            </button>
          )
        )}
        <button
          type="button"
          disabled={!canNext}
          onClick={() => (step < 2 ? setStep(step + 1) : finish())}
          className="tap flex min-h-14 flex-1 items-center justify-center gap-2 rounded-2xl bg-ink px-5 text-lg font-bold text-white disabled:opacity-40"
        >
          {step < 2 ? 'Next' : 'Show my day'} <ArrowRight className="size-5" aria-hidden="true" />
        </button>
      </nav>
    </main>
  );
}
