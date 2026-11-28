// Local language model via Ollama (https://ollama.com). Nothing leaves the
// laptop: no API key, no cloud calls, no usage limits.
// Runs inside the Vite server (see vite.config.js), never in the browser.

import { fetchAirData, formatHour, levelFor } from '../src/lib/airQuality.js';
import { cigarettesFromExposure, co2Saved } from '../src/lib/impact.js';
import { describeHousehold } from '../src/lib/household.js';

const TIMEOUT_MS = 90_000; // small laptops can take a while on the first call

async function chat({ host, model, messages, tools, format, temperature = 0.4 }) {
  const res = await fetch(`${host}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages,
      tools,
      format,
      stream: false,
      keep_alive: '30m',
      options: { temperature, num_predict: 400 },
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Ollama ${res.status}: ${text.slice(0, 300)}`);
  }
  const data = await res.json();
  return data.message;
}

/** Some local models wrap their reasoning in <think> tags; drop it. */
const stripThinking = (text = '') => text.replace(/<think>[\s\S]*?<\/think>/g, '').trim();

/** Keep replies short and calm, cutting at a sentence boundary. */
export function clampWords(text, max = 60) {
  const clean = stripThinking(text).replace(/[*_#>`]/g, '').replace(/\s+/g, ' ').trim();
  const words = clean.split(' ');
  if (words.length <= max) return clean;
  const cut = words.slice(0, max).join(' ');
  const lastStop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  return lastStop > 40 ? cut.slice(0, lastStop + 1) : `${cut}…`;
}

/* ---------------- Tools the model can call ---------------- */

const TOOLS = [
  {
    type: 'function',
    function: {
      name: 'get_air_forecast',
      description:
        "Live hourly air-quality forecast for the family's location: PM2.5, NO2 (µg/m³), wind (km/h) and a status level (clean, moderate, severe) per hour. Use it for any question about timing, going outside, windows or exercise.",
      parameters: {
        type: 'object',
        properties: {
          hours_ahead: { type: 'integer', description: 'How many upcoming hours to return (1-24).' },
        },
        required: ['hours_ahead'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'calculate_exposure',
      description:
        'Converts PM2.5 exposure (or exposure avoided) into cigarette-equivalents, and optionally a car-to-bus trip into kg of CO2 saved.',
      parameters: {
        type: 'object',
        properties: {
          pm25: { type: 'number', description: 'PM2.5 concentration or difference in µg/m³.' },
          hours: { type: 'number', description: 'Duration of exposure in hours.' },
          trip_km: { type: 'number', description: 'Optional trip distance switched from car to bus.' },
        },
        required: ['pm25', 'hours'],
      },
    },
  },
];

async function runTool(name, args, ctx) {
  try {
    if (name === 'get_air_forecast') {
      const n = Math.min(24, Math.max(1, Number(args.hours_ahead) || 12));
      const air = await fetchAirData(ctx.lat, ctx.lon);
      return {
        location: ctx.locationName,
        now: { time: formatHour(air.current.hour), pm25: air.current.pm25, level: levelFor(air.current.pm25, ctx.thresholds) },
        hours: air.hours.slice(0, n).map((h) => ({
          time: formatHour(h.hour),
          pm25: h.pm25,
          no2: h.no2,
          wind_kmh: h.wind,
          level: levelFor(h.pm25, ctx.thresholds),
        })),
      };
    }
    if (name === 'calculate_exposure') {
      const result = {
        cigarette_equivalents: Number(cigarettesFromExposure(Number(args.pm25), Number(args.hours)).toFixed(2)),
      };
      if (args.trip_km) result.kg_co2_saved_car_to_bus = Number(co2Saved(Number(args.trip_km)).toFixed(2));
      return result;
    }
    return { error: `Unknown tool ${name}` };
  } catch (e) {
    return { error: e.message };
  }
}

function systemPrompt(ctx) {
  const h = describeHousehold({ members: ctx.members || [], setup: ctx.setup || [] });
  return `You are a calm, warm helper for families living with winter smog.

Family: ${h.members.join(', ') || 'not specified'}.
Home & commute: ${h.setup.join(', ') || 'not specified'}.
Location: ${ctx.locationName}. Local time now: ${ctx.localTime}.
Outdoor PM2.5 now: ${ctx.pm25} µg/m³ (status: ${ctx.level}). Clearest window today: ${ctx.bestWindow}.
For this family the air counts as hazy from ${ctx.thresholds.moderate} and heavy from ${ctx.thresholds.severe} µg/m³ PM2.5.

Trusted home tips (prefer these, matched to the family's setup):
- With a purifier: close the bedroom door and run it on high for 30 minutes before sleep.
- Without a purifier: a box-fan filter (four MERV-13 filters taped to a box fan, about ₹2,500) cleans a bedroom nearly as well.
- Wet-mop instead of sweeping; run the kitchen exhaust fan while cooking on gas; skip incense and candles on smoggy days.
- A snug N95 mask helps for trips outside; cloth masks do much less.
- Windows: open them only when the status is clean, or for 10-15 minutes during the clearest window. When the status is moderate or severe, keep them closed.

Rules:
- If the question is about a specific time later today, call get_air_forecast.
- Start gently: say what is a good idea, not what is forbidden.
- For any cigarette-equivalent or CO2 number, call calculate_exposure. Never make up numbers.
- Reply in ONE short paragraph under 60 words, in plain English a child or grandparent can follow. No lists, no markdown, no emojis.
- Be reassuring and practical. Never use words like danger, toxic, deadly, hazardous or emergency. Suggest cosy alternatives.
- Think of the most vulnerable person in the family first.
- You are not a doctor. If someone mentions chest pain or severe breathlessness, gently suggest calling their doctor.`;
}

export async function askAssistant({ host, model, question, ctx }) {
  const messages = [
    { role: 'system', content: systemPrompt(ctx) },
    { role: 'user', content: question },
  ];

  for (let round = 0; round < 4; round++) {
    const msg = await chat({ host, model, messages, tools: TOOLS });
    const calls = msg?.tool_calls || [];
    if (!calls.length) {
      const text = clampWords(msg?.content || '');
      if (!text) throw new Error('The local model returned an empty answer');
      return text;
    }
    messages.push(msg);
    for (const call of calls) {
      const { name, arguments: rawArgs } = call.function || {};
      let args = rawArgs || {};
      if (typeof args === 'string') {
        try {
          args = JSON.parse(args);
        } catch {
          args = {};
        }
      }
      const result = await runTool(name, args, ctx);
      messages.push({ role: 'tool', tool_name: name, content: JSON.stringify(result) });
    }
  }
  throw new Error('Too many tool rounds');
}

/* ---------------- Picking today's 3 actions (structured JSON) ---------------- */

const ACTIONS_SCHEMA = {
  type: 'object',
  properties: {
    actions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          id: { type: 'string' },
          title: { type: 'string' },
          detail: { type: 'string' },
        },
        required: ['id', 'title', 'detail'],
      },
    },
  },
  required: ['actions'],
};

export async function rankActions({ host, model, candidates, ctx }) {
  const h = describeHousehold({ members: ctx.members || [], setup: ctx.setup || [] });
  const prompt = `Pick the 3 most helpful actions for this family today and rewrite them warmly.

Family: ${h.members.join(', ') || 'not specified'}. Home & commute: ${h.setup.join(', ') || 'not specified'}.
Local time: ${ctx.localTime}. PM2.5 now: ${ctx.pm25} µg/m³ (status: ${ctx.level}). Clearest window: ${ctx.bestWindow}.

Candidate actions (id | title | detail | score):
${candidates.map((c) => `- ${c.id} | ${c.title} | ${c.detail} | ${c.score}`).join('\n')}

Rules: choose exactly 3 different ids from the list above, putting the most vulnerable family member first, and mix a timing routine with an indoor-air habit where it makes sense. Keep each title under 9 words and each detail under 28 words. Use calm, plain English and keep any times and prices from the original. Reply with JSON only.`;

  const msg = await chat({
    host,
    model,
    messages: [{ role: 'user', content: prompt }],
    format: ACTIONS_SCHEMA,
    temperature: 0.2,
  });

  const parsed = JSON.parse(stripThinking(msg?.content) || '{}');
  const valid = new Set(candidates.map((c) => c.id));
  const seen = new Set();
  const actions = (parsed.actions || [])
    .filter((a) => valid.has(a.id) && !seen.has(a.id) && seen.add(a.id))
    .slice(0, 3);
  if (actions.length !== 3) throw new Error('The local model did not return 3 valid actions');
  return actions;
}
