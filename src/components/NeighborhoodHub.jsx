import { useEffect, useState } from 'react';
import { Briefcase, Check, MapPin, School, Trash2, UserPlus, Users } from 'lucide-react';
import {
  HAZARD_TYPES,
  RIDE_CO2_PER_SEAT,
  loadCommunity,
  newHazard,
  newRide,
  saveCommunity,
  timeAgo,
} from '../lib/community.js';
import HazardMap from './HazardMap.jsx';
import Icon from './Icon.jsx';
import { weeklyTotals } from './WeeklyImpact.jsx';

export default function NeighborhoodHub({ household, completions, onToast }) {
  const [data, setData] = useState(() => loadCommunity(household.location));
  const [hazardType, setHazardType] = useState(null);
  const [picked, setPicked] = useState(null);
  const [note, setNote] = useState('');
  const [ride, setRide] = useState({ kind: 'school', to: '', time: '08:00', seats: 2 });

  useEffect(() => setData(loadCommunity(household.location)), [household.location]);

  const update = (fn) =>
    setData((d) => {
      const next = fn(d);
      saveCommunity(next);
      return next;
    });

  const reportHazard = () => {
    const where = picked ?? household.location;
    update((d) => ({ ...d, hazards: [newHazard({ type: hazardType, lat: where.lat, lon: where.lon, note }), ...d.hazards] }));
    onToast(`Thank you. Your ${HAZARD_TYPES[hazardType].label.toLowerCase()} report helps neighbours plan their day.`);
    setHazardType(null);
    setPicked(null);
    setNote('');
  };

  const joinRide = (id) => {
    update((d) => ({
      ...d,
      rides: d.rides.map((r) => (r.id === id && r.seats > 0 ? { ...r, seats: r.seats - 1, joined: true } : r)),
    }));
    onToast(`Lovely! Sharing this ride saves about ${RIDE_CO2_PER_SEAT.toFixed(1)} kg of CO₂ and one car's worth of street fumes.`);
  };

  const offerRide = (e) => {
    e.preventDefault();
    if (!ride.to.trim()) return;
    update((d) => ({ ...d, rides: [newRide(ride), ...d.rides] }));
    setRide({ ...ride, to: '' });
    onToast('Your ride is on the board. Thank you for helping clear the street air.');
  };

  const myWeek = weeklyTotals(completions).co2;
  const rideKg = data.rides.reduce(
    (s, r) => s + (r.joined ? RIDE_CO2_PER_SEAT : 0) + (r.mine ? RIDE_CO2_PER_SEAT * Math.max(1, r.seats) : 0),
    0,
  );
  const totalKg = data.neighbourKg + myWeek + rideKg;

  return (
    <div className="flex flex-col gap-6">
      {/* Collective counter */}
      <section aria-labelledby="counter-title" className="rounded-card border border-edge bg-clean-bg p-5 text-clean-fg">
        <h2 id="counter-title" className="flex items-center gap-2 font-bold">
          <Users className="size-6" aria-hidden="true" /> Together this week
        </h2>
        <p className="mt-1 text-4xl font-bold tabular-nums">{totalKg.toFixed(1)} kg CO₂</p>
        <p className="mt-1 text-ink">
          saved by neighbours through shared rides and cleaner habits. Your part: {(myWeek + rideKg).toFixed(1)} kg.
        </p>
        <p className="mt-2 text-sm text-ink-soft">Includes sample neighbour data until your community joins.</p>
      </section>

      {/* Map + reporter */}
      <section aria-labelledby="map-title" className="card flex flex-col gap-4 p-4 sm:p-5">
        <div>
          <h2 id="map-title" className="text-2xl font-bold">
            Smoke & dust nearby
          </h2>
          <p className="text-ink-soft">Spotted something? Report it in one tap so neighbours can close windows in time.</p>
        </div>

        <HazardMap center={household.location} hazards={data.hazards} picked={picked} onPick={setPicked} />

        <div role="group" aria-label="Report a hazard" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {Object.entries(HAZARD_TYPES).map(([id, t]) => (
            <button
              key={id}
              type="button"
              aria-pressed={hazardType === id}
              onClick={() => setHazardType(hazardType === id ? null : id)}
              className={`card tap flex min-h-14 items-center gap-3 px-4 font-bold ${
                hazardType === id ? 'border-severe-fg bg-severe-bg text-severe-fg' : 'hover:bg-linen'
              }`}
            >
              <Icon name={t.icon} className="size-6" /> {t.label}
            </button>
          ))}
        </div>

        {hazardType && (
          <div className="animate-rise flex flex-col gap-3 rounded-2xl bg-linen p-4">
            <p className="flex items-center gap-2">
              <MapPin className="size-5 text-clean-fg" aria-hidden="true" />
              {picked ? 'Location picked on the map.' : 'Tap the map to mark the spot, or we’ll use your home area.'}
            </p>
            <label>
              <span className="mb-1 block font-bold">Short note (optional)</span>
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                maxLength={80}
                placeholder="e.g. Behind the market"
                className="min-h-14 w-full rounded-2xl border border-edge bg-white px-4 outline-none focus:border-clean-fg"
              />
            </label>
            <button
              type="button"
              onClick={reportHazard}
              className="tap min-h-14 rounded-2xl bg-ink px-5 text-lg font-bold text-white"
            >
              Report {HAZARD_TYPES[hazardType].label.toLowerCase()}
            </button>
          </div>
        )}

        <ul className="flex flex-col gap-3" aria-label="Recent reports">
          {data.hazards.map((h) => (
            <li key={h.id} className="flex items-center gap-3 rounded-2xl bg-linen px-4 py-3">
              <Icon name={HAZARD_TYPES[h.type].icon} className="size-6 shrink-0 text-severe-fg" />
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{HAZARD_TYPES[h.type].label}</span>
                <span className="block text-sm text-ink-soft">
                  {h.note ? `${h.note} · ` : ''}
                  {timeAgo(h.at)}
                  {h.sample ? ' · sample' : ''}
                </span>
              </span>
              {h.mine && (
                <button
                  type="button"
                  onClick={() => update((d) => ({ ...d, hazards: d.hazards.filter((x) => x.id !== h.id) }))}
                  className="tap flex items-center justify-center rounded-full hover:bg-white"
                  aria-label={`Mark ${HAZARD_TYPES[h.type].label} as cleared`}
                >
                  <Trash2 className="size-5" aria-hidden="true" />
                </button>
              )}
            </li>
          ))}
        </ul>
      </section>

      {/* Carpool board */}
      <section aria-labelledby="carpool-title" className="card flex flex-col gap-4 p-4 sm:p-5">
        <div>
          <h2 id="carpool-title" className="text-2xl font-bold">
            School & office carpool board
          </h2>
          <p className="text-ink-soft">Fewer cars at the gate means cleaner air for every child waiting there.</p>
        </div>

        <ul className="flex flex-col gap-3">
          {data.rides.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center gap-3 rounded-2xl bg-linen px-4 py-3">
              {r.kind === 'school' ? (
                <School className="size-6 text-clean-fg" aria-hidden="true" />
              ) : (
                <Briefcase className="size-6 text-clean-fg" aria-hidden="true" />
              )}
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{r.to}</span>
                <span className="block text-sm text-ink-soft">
                  Leaves {r.time} · {r.seats} seat{r.seats === 1 ? '' : 's'} free · {r.host}
                </span>
              </span>
              {r.mine ? (
                <span className="text-sm font-bold text-clean-fg">Your ride</span>
              ) : r.joined ? (
                <span className="inline-flex items-center gap-1 font-bold text-clean-fg">
                  <Check className="size-5" aria-hidden="true" /> Joined
                </span>
              ) : (
                <button
                  type="button"
                  disabled={r.seats < 1}
                  onClick={() => joinRide(r.id)}
                  className="tap inline-flex items-center gap-2 rounded-2xl bg-clean-fg px-4 font-bold text-white disabled:opacity-40"
                >
                  <UserPlus className="size-5" aria-hidden="true" /> Join
                </button>
              )}
            </li>
          ))}
        </ul>

        <form onSubmit={offerRide} className="flex flex-col gap-4 rounded-2xl border border-edge p-4">
          <h3 className="text-lg font-bold">Offer a ride</h3>
          <div className="grid grid-cols-2 gap-4" role="group" aria-label="Ride type">
            {[
              ['school', 'School', School],
              ['office', 'Office', Briefcase],
            ].map(([id, label, Cmp]) => (
              <button
                key={id}
                type="button"
                aria-pressed={ride.kind === id}
                onClick={() => setRide({ ...ride, kind: id })}
                className={`card tap flex items-center justify-center gap-2 font-bold ${
                  ride.kind === id ? 'border-clean-fg bg-clean-bg text-clean-fg' : ''
                }`}
              >
                <Cmp className="size-5" aria-hidden="true" /> {label}
              </button>
            ))}
          </div>
          <label>
            <span className="mb-1 block font-bold">Going to</span>
            <input
              value={ride.to}
              onChange={(e) => setRide({ ...ride, to: e.target.value })}
              required
              maxLength={60}
              placeholder="School or office name"
              className="min-h-14 w-full rounded-2xl border border-edge bg-linen px-4 outline-none focus:border-clean-fg"
            />
          </label>
          <div className="grid grid-cols-2 gap-4">
            <label>
              <span className="mb-1 block font-bold">Leaving at</span>
              <input
                type="time"
                value={ride.time}
                onChange={(e) => setRide({ ...ride, time: e.target.value })}
                className="min-h-14 w-full rounded-2xl border border-edge bg-linen px-4"
              />
            </label>
            <label>
              <span className="mb-1 block font-bold">Free seats</span>
              <select
                value={ride.seats}
                onChange={(e) => setRide({ ...ride, seats: Number(e.target.value) })}
                className="min-h-14 w-full rounded-2xl border border-edge bg-linen px-4"
              >
                {[1, 2, 3, 4].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          </div>
          <button type="submit" className="tap min-h-14 rounded-2xl bg-ink px-5 text-lg font-bold text-white">
            Post my ride
          </button>
        </form>
      </section>
    </div>
  );
}
