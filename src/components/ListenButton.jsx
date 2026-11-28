import { useEffect, useState } from 'react';
import { Square, Volume2 } from 'lucide-react';
import { canSpeak, speak, stopSpeaking } from '../lib/speech.js';

export default function ListenButton({ text, label = 'Listen to advice', compact = false, className = '' }) {
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => speaking && stopSpeaking(), [speaking]);

  if (!canSpeak) return null;

  const toggle = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
    } else {
      setSpeaking(true);
      speak(text, { onEnd: () => setSpeaking(false) });
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={speaking}
      className={`tap inline-flex items-center justify-center gap-2 rounded-full border border-current/20 bg-white/80 px-4 font-bold hover:bg-white ${className}`}
    >
      {speaking ? <Square className="size-5" aria-hidden="true" /> : <Volume2 className="size-6" aria-hidden="true" />}
      <span className={compact ? 'sr-only sm:not-sr-only' : ''}>{speaking ? 'Stop' : label}</span>
    </button>
  );
}
