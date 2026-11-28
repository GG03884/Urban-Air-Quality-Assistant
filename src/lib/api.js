// Client for the local-AI endpoints. The local model's answer is always tried
// first; offline rules are only used if it is unavailable.

import { windowLabel } from './airQuality.js';
import { fallbackAnswer } from './fallbackAssistant.js';

// Local models on a laptop can be slow, especially the first call after loading.
async function postJson(path, body, timeoutMs = 95000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export function buildContext({ summary, household }) {
  return {
    lat: household.location.lat,
    lon: household.location.lon,
    locationName: household.location.name,
    localTime: summary.current.time,
    members: household.members,
    setup: household.setup,
    level: summary.level,
    thresholds: summary.th,
    pm25: summary.current.pm25,
    bestWindow: windowLabel(summary.best),
  };
}

export async function askAssistant(question, ctx) {
  try {
    const data = await postJson('/api/ask', { question, context: buildContext(ctx) });
    if (data.mode === 'ai' && data.answer) return { text: data.answer, source: 'ai' };
  } catch {
    /* fall through to offline mode */
  }
  return { text: fallbackAnswer(question, ctx), source: 'offline' };
}

export async function rankActionsWithAI(candidates, ctx) {
  try {
    const data = await postJson('/api/actions', {
      context: buildContext(ctx),
      candidates: candidates.map(({ id, title, detail, score }) => ({ id, title, detail, score })),
    });
    if (data.mode === 'ai') return data.actions;
  } catch {
    /* offline */
  }
  return null;
}
