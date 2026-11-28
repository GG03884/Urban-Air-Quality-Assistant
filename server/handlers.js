// Request handlers for /api/ask and /api/actions: (body, env) => { status, data }.
// Mounted on the Vite dev/preview server by vite.config.js.
// If Ollama is not running or the model misbehaves, they answer
// { mode: 'fallback' } and the browser uses its built-in offline answers.

import { askAssistant, rankActions } from './llm.js';

const DEFAULT_HOST = 'http://127.0.0.1:11434';
const DEFAULT_MODEL = 'llama3.2';

function validContext(ctx) {
  return (
    ctx &&
    Number.isFinite(Number(ctx.lat)) &&
    Number.isFinite(Number(ctx.lon)) &&
    ctx.thresholds &&
    Array.isArray(ctx.members) &&
    Array.isArray(ctx.setup)
  );
}

function config(env) {
  return {
    host: (env.OLLAMA_HOST?.trim() || DEFAULT_HOST).replace(/\/$/, ''),
    model: env.OLLAMA_MODEL?.trim() || DEFAULT_MODEL,
  };
}

export async function handleAsk(body, env) {
  const { host, model } = config(env);
  const question = String(body?.question || '').trim().slice(0, 500);
  if (!question || !validContext(body.context)) {
    return { status: 400, data: { error: 'A question and household context are required.' } };
  }

  try {
    const answer = await askAssistant({ host, model, question, ctx: body.context });
    return { status: 200, data: { mode: 'ai', answer, model } };
  } catch (e) {
    console.error('[api/ask]', e.message);
    return { status: 200, data: { mode: 'fallback', reason: 'llm-error' } };
  }
}

export async function handleActions(body, env) {
  const { host, model } = config(env);
  const candidates = Array.isArray(body?.candidates) ? body.candidates.slice(0, 20) : [];
  if (candidates.length < 3 || !validContext(body.context)) {
    return { status: 400, data: { error: 'At least 3 candidates and household context are required.' } };
  }

  try {
    const actions = await rankActions({ host, model, candidates, ctx: body.context });
    return { status: 200, data: { mode: 'ai', actions, model } };
  } catch (e) {
    console.error('[api/actions]', e.message);
    return { status: 200, data: { mode: 'fallback', reason: 'llm-error' } };
  }
}

export const routes = {
  '/api/ask': handleAsk,
  '/api/actions': handleActions,
};
