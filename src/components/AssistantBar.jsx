import { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Send, Sparkles } from 'lucide-react';
import { askAssistant } from '../lib/api.js';
import { canListen, listenOnce, speak } from '../lib/speech.js';
import ListenButton from './ListenButton.jsx';

const PILLS = ['Can I go outside right now?', 'Should I open the windows?', 'Cheapest way to clean bedroom air?'];

export default function AssistantBar({ summary, household }) {
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState('');
  const [chat, setChat] = useState([]); // [{ q, a, source }]
  const stopRef = useRef(null);
  const spokenRef = useRef(false);

  useEffect(() => () => stopRef.current?.(), []);

  const ask = async (question, { voice = false } = {}) => {
    const q = question.trim();
    if (!q || thinking) return;
    setError('');
    setThinking(true);
    setInput('');
    const { text, source } = await askAssistant(q, { summary, household });
    setChat((c) => [{ q, a: text, source, id: Date.now() }, ...c].slice(0, 4));
    setThinking(false);
    if (voice) speak(text); // voice in, voice out
  };

  const toggleMic = () => {
    if (listening) {
      stopRef.current?.();
      return;
    }
    setError('');
    setListening(true);
    spokenRef.current = false;
    let finalText = '';
    stopRef.current = listenOnce({
      onResult: (text, isFinal) => {
        setInput(text);
        if (isFinal) finalText = text;
      },
      onError: (msg) => setError(msg),
      onEnd: () => {
        setListening(false);
        if (finalText && !spokenRef.current) {
          spokenRef.current = true;
          ask(finalText, { voice: true });
        }
      },
    });
  };

  return (
    <section aria-labelledby="assistant-title" className="card flex flex-col gap-4 p-4 sm:p-5">
      <h2 id="assistant-title" className="flex items-center gap-2 text-2xl font-bold">
        <Sparkles className="size-6 text-clean-fg" aria-hidden="true" /> Ask about your air
      </h2>

      <div className="flex flex-wrap gap-3" role="group" aria-label="Quick questions">
        {PILLS.map((p) => (
          <button
            key={p}
            type="button"
            onClick={() => ask(p)}
            disabled={thinking}
            className="tap rounded-full border border-edge bg-linen px-4 py-2 text-left font-bold hover:border-clean-fg disabled:opacity-60"
          >
            {p}
          </button>
        ))}
      </div>

      <form
        className="flex items-center gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          ask(input);
        }}
      >
        {canListen && (
          <button
            type="button"
            onClick={toggleMic}
            aria-pressed={listening}
            aria-label={listening ? 'Stop listening' : 'Ask with your voice'}
            className={`flex size-16 shrink-0 items-center justify-center rounded-full text-white ${
              listening ? 'animate-pulse bg-severe-fg' : 'bg-clean-fg hover:opacity-95'
            }`}
          >
            {listening ? <MicOff className="size-8" aria-hidden="true" /> : <Mic className="size-8" aria-hidden="true" />}
          </button>
        )}
        <label className="flex-1">
          <span className="sr-only">Type your question</span>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={listening ? 'Listening…' : 'e.g. Can Grandpa walk at 4 PM?'}
            className="min-h-14 w-full rounded-2xl border border-edge bg-linen px-4 text-lg outline-none focus:border-clean-fg"
            maxLength={300}
          />
        </label>
        <button
          type="submit"
          disabled={!input.trim() || thinking}
          aria-label="Send question"
          className="tap flex size-14 shrink-0 items-center justify-center rounded-2xl bg-ink text-white disabled:opacity-40"
        >
          <Send className="size-6" aria-hidden="true" />
        </button>
      </form>

      {error && (
        <p className="rounded-2xl bg-moderate-bg px-4 py-3 text-moderate-fg" role="alert">
          {error}
        </p>
      )}

      <div aria-live="polite" className="flex flex-col gap-3">
        {thinking && (
          <p className="flex items-center gap-2 text-ink-soft">
            <Loader2 className="size-5 animate-spin" aria-hidden="true" /> Checking the forecast for you…
          </p>
        )}
        {chat.map((m, i) => (
          <article key={m.id} className={`rounded-2xl p-4 ${i === 0 ? 'bg-clean-bg' : 'bg-linen opacity-80'}`}>
            <p className="text-sm font-bold text-ink-soft">You asked: {m.q}</p>
            <p className="mt-1 text-lg">{m.a}</p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <ListenButton text={m.a} label="Read aloud" />
              <span className="text-xs text-ink-soft">{m.source === 'ai' ? 'Answered by local AI' : 'Quick offline answer'}</span>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
