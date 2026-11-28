// Neighbourhood data store. Uses localStorage so the app runs with zero setup;
// swap these functions for Supabase calls to share data between neighbours
// (see README → "Going multi-user with Supabase").

import { load, save } from './storage.js';
import { co2Saved, TYPICAL_COMMUTE_KM } from './impact.js';

export const HAZARD_TYPES = {
  burning: { label: 'Garbage burning', icon: 'Flame' },
  construction: { label: 'Construction dust', icon: 'HardHat' },
  traffic: { label: 'Idling traffic', icon: 'Car' },
};

const DAY_MS = 24 * 60 * 60 * 1000;
export const RIDE_CO2_PER_SEAT = co2Saved(TYPICAL_COMMUTE_KM, 'car', 'carpool');

const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

/** Seed a few clearly-labelled sample entries around a new location. */
function seed(location) {
  const { lat, lon } = location;
  const now = Date.now();
  const data = {
    seedKey: `${lat},${lon}`,
    hazards: [
      { id: uid(), type: 'burning', lat: lat + 0.006, lon: lon - 0.004, at: now - 45 * 60000, note: 'Leaf pile near the park gate', sample: true },
      { id: uid(), type: 'construction', lat: lat - 0.004, lon: lon + 0.007, at: now - 3 * 3600000, note: 'Site uncovered, dusty on windy afternoons', sample: true },
      { id: uid(), type: 'traffic', lat: lat + 0.002, lon: lon + 0.003, at: now - 20 * 60000, note: 'School gate queue, 8–9 AM', sample: true },
    ],
    rides: [
      { id: uid(), kind: 'school', to: 'Greenfield Public School', time: '07:40', seats: 2, host: 'Neighbour (sample)', sample: true },
      { id: uid(), kind: 'office', to: 'Cyber City business park', time: '08:45', seats: 3, host: 'Neighbour (sample)', sample: true },
    ],
    // Sample savings from other neighbours, so the counter isn't empty on day one.
    neighbourKg: 42.5,
  };
  save('community', data);
  return data;
}

export function loadCommunity(location) {
  const data = load('community', null);
  if (!data || data.seedKey !== `${location.lat},${location.lon}`) return seed(location);
  const fresh = { ...data, hazards: data.hazards.filter((h) => h.sample || Date.now() - h.at < DAY_MS) };
  return fresh;
}

export function saveCommunity(data) {
  save('community', data);
}

export function newHazard({ type, lat, lon, note }) {
  return { id: uid(), type, lat, lon, note: note?.trim() || '', at: Date.now(), mine: true };
}

export function newRide({ kind, to, time, seats }) {
  return { id: uid(), kind, to: to.trim(), time, seats: Number(seats), host: 'You', mine: true };
}

export function timeAgo(ts) {
  const mins = Math.round((Date.now() - ts) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const h = Math.round(mins / 60);
  return `${h} hour${h > 1 ? 's' : ''} ago`;
}
