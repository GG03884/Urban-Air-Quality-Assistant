import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { cigarettesFromExposure } from '../lib/impact.js';

function Row({ label, value, unit, hint }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-edge py-2 last:border-0">
      <dt>
        <span className="font-bold">{label}</span>
        {hint && <span className="block text-sm text-ink-soft">{hint}</span>}
      </dt>
      <dd className="text-right tabular-nums">
        {value ?? '—'} {value != null && <span className="text-sm text-ink-soft">{unit}</span>}
      </dd>
    </div>
  );
}

/** Progressive disclosure: raw numbers live here, out of the way. */
export default function AirDetailsDrawer({ air }) {
  const [open, setOpen] = useState(false);
  const c = air.current;
  const dayCigs = cigarettesFromExposure(c.pm25, 24);

  return (
    <div className="rounded-2xl bg-white/85">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-controls="air-details"
        className="tap flex w-full items-center justify-between px-4 py-3 font-bold"
      >
        View air details
        <ChevronDown className={`size-6 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
      </button>
      {open && (
        <div id="air-details" className="px-4 pb-4">
          <dl>
            <Row label="PM2.5" value={c.pm25} unit="µg/m³" hint="Fine particles. WHO daily guideline: 15" />
            <Row label="PM10" value={c.pm10} unit="µg/m³" hint="Dust and coarse particles" />
            <Row label="NO₂" value={c.no2} unit="µg/m³" hint="Mostly from traffic and gas stoves" />
            <Row label="Ozone" value={c.o3} unit="µg/m³" />
            <Row label="US AQI" value={c.aqi} unit="" />
            <Row label="Wind" value={c.wind} unit="km/h" hint="More wind usually means clearer air" />
            <Row label="Temperature" value={c.temp} unit="°C" />
          </dl>
          <p className="mt-3 text-sm text-ink-soft">
            Breathing today's air all day is roughly like {dayCigs.toFixed(1)} cigarettes' worth of smoke. Forecast
            data: Open-Meteo (Copernicus CAMS model), updated hourly.
          </p>
        </div>
      )}
    </div>
  );
}
