// Open-Meteo Air Quality, Weather and Geocoding APIs: free, no API key.
// Pure functions only (no browser APIs) so the server tools can reuse them.

const AQ_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const WX_URL = 'https://api.open-meteo.com/v1/forecast';
const GEO_URL = 'https://geocoding-api.open-meteo.com/v1/search';

const round = (v) => (v == null || Number.isNaN(v) ? null : Math.round(v * 10) / 10);

async function getJson(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Request failed (${res.status})`);
  return res.json();
}

export async function searchCity(query) {
  const q = query.trim();
  if (q.length < 2) return [];
  const data = await getJson(
    `${GEO_URL}?name=${encodeURIComponent(q)}&count=6&language=en&format=json`,
  );
  return (data.results || []).map((r) => ({
    id: r.id,
    name: r.name,
    region: [r.admin1, r.country].filter(Boolean).join(', '),
    lat: r.latitude,
    lon: r.longitude,
  }));
}

/**
 * Returns { current, hours[24], timezone } where every hour is
 * { time, hour, pm25, pm10, no2, o3, aqi, wind, temp } in local time.
 */
export async function fetchAirData(lat, lon) {
  const common = `latitude=${lat}&longitude=${lon}&timezone=auto&forecast_days=3`;
  const [aq, wx] = await Promise.all([
    getJson(
      `${AQ_URL}?${common}&hourly=pm2_5,pm10,nitrogen_dioxide,ozone,us_aqi&current=pm2_5,pm10,nitrogen_dioxide,ozone,us_aqi`,
    ),
    getJson(
      `${WX_URL}?${common}&hourly=wind_speed_10m,temperature_2m&current=wind_speed_10m,temperature_2m`,
    ).catch(() => null), // weather is a nice-to-have
  ]);

  const weather = new Map();
  if (wx?.hourly) {
    wx.hourly.time.forEach((t, i) =>
      weather.set(t, { wind: wx.hourly.wind_speed_10m[i], temp: wx.hourly.temperature_2m[i] }),
    );
  }

  const h = aq.hourly;
  const all = h.time.map((time, i) => ({
    time,
    hour: Number(time.slice(11, 13)),
    pm25: round(h.pm2_5[i]),
    pm10: round(h.pm10[i]),
    no2: round(h.nitrogen_dioxide[i]),
    o3: round(h.ozone[i]),
    aqi: h.us_aqi[i],
    wind: round(weather.get(time)?.wind),
    temp: round(weather.get(time)?.temp),
  }));

  const nowStr = aq.current?.time ?? all[0].time;
  const nowHour = nowStr.slice(0, 13);
  let idx = all.findIndex((x) => x.time.slice(0, 13) === nowHour);
  if (idx < 0) idx = 0;
  const hours = all.slice(idx, idx + 24).filter((x) => x.pm25 != null);
  if (!hours.length) throw new Error('No air quality forecast is available for this spot yet.');

  const c = aq.current || {};
  const current = {
    time: nowStr,
    hour: Number(nowStr.slice(11, 13)),
    pm25: round(c.pm2_5 ?? hours[0].pm25),
    pm10: round(c.pm10 ?? hours[0].pm10),
    no2: round(c.nitrogen_dioxide ?? hours[0].no2),
    o3: round(c.ozone ?? hours[0].o3),
    aqi: c.us_aqi ?? hours[0].aqi,
    wind: round(wx?.current?.wind_speed_10m ?? hours[0].wind),
    temp: round(wx?.current?.temperature_2m ?? hours[0].temp),
  };

  return { current, hours, timezone: aq.timezone, fetchedAt: Date.now() };
}

/* ---------- Status levels ---------- */

export const SENSITIVE_MEMBERS = ['children', 'seniors', 'asthma'];

/** PM2.5 thresholds (µg/m³). Households with sensitive members get earlier advisories. */
export function thresholdsFor(members = []) {
  return members.some((m) => SENSITIVE_MEMBERS.includes(m))
    ? { moderate: 25, severe: 55 }
    : { moderate: 35, severe: 75 };
}

export function levelFor(pm25, th) {
  if (pm25 == null) return 'moderate';
  if (pm25 >= th.severe) return 'severe';
  if (pm25 >= th.moderate) return 'moderate';
  return 'clean';
}

export function formatHour(h) {
  const s = h % 12 === 0 ? 12 : h % 12;
  return `${s} ${h < 12 ? 'AM' : 'PM'}`;
}

/**
 * Sliding window over waking hours. pick 'min' finds the clearest stretch,
 * 'max' the smoggiest.
 */
export function findWindow(hours, { length = 2, fromHour = 7, toHour = 20, pick = 'min' } = {}) {
  let found = null;
  for (let i = 0; i + length <= hours.length; i++) {
    const slice = hours.slice(i, i + length);
    if (slice.some((x) => x.hour < fromHour || x.hour >= toHour)) continue;
    const avg = slice.reduce((s, x) => s + x.pm25, 0) / length;
    const better = !found || (pick === 'min' ? avg < found.avg : avg > found.avg);
    if (better) {
      found = {
        startIdx: i,
        start: slice[0],
        end: slice[length - 1],
        avg: round(avg),
        tomorrow: slice[0].time.slice(0, 10) !== hours[0].time.slice(0, 10),
      };
    }
  }
  return found;
}

export function windowLabel(w) {
  if (!w) return 'later today';
  const range = `${formatHour(w.start.hour)}–${formatHour((w.end.hour + 1) % 24)}`;
  return w.tomorrow ? `tomorrow ${range}` : range;
}

/** One object with everything the UI, the actions engine and the assistant need. */
export function summarizeAir(air, members = []) {
  const th = thresholdsFor(members);
  const level = levelFor(air.current.pm25, th);
  const best = findWindow(air.hours, { pick: 'min' });
  const worst = findWindow(air.hours, { pick: 'max' });
  const morning = air.hours.filter((x) => x.hour >= 6 && x.hour < 10);
  const morningAvg = morning.length
    ? round(morning.reduce((s, x) => s + x.pm25, 0) / morning.length)
    : air.current.pm25;
  return {
    th,
    level,
    current: air.current,
    hours: air.hours,
    best,
    bestLevel: best ? levelFor(best.avg, th) : level,
    worst,
    morningAvg,
  };
}

export function hourAt(hours, hour) {
  return hours.find((x) => x.hour === hour) ?? null;
}
