// Browser Web Speech API: speechSynthesis (read aloud) and SpeechRecognition (voice in).

export const canSpeak = typeof window !== 'undefined' && 'speechSynthesis' in window;

const Recognition =
  typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;

export const canListen = Boolean(Recognition);

export function speak(text, { onEnd } = {}) {
  if (!canSpeak || !text) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/µg\/m³/g, 'micrograms per cubic metre'));
  u.rate = 0.92; // a touch slower: calmer and easier for seniors and children
  u.pitch = 1;
  const voices = window.speechSynthesis.getVoices();
  const preferred =
    voices.find((v) => /en-(IN|GB)/i.test(v.lang) && /female|natural|google/i.test(v.name)) ||
    voices.find((v) => /^en/i.test(v.lang));
  if (preferred) u.voice = preferred;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  window.speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (canSpeak) window.speechSynthesis.cancel();
}

/** Starts one round of listening. Returns a stop() function. */
export function listenOnce({ onResult, onEnd, onError }) {
  if (!Recognition) {
    onError?.('Voice input is not supported in this browser. Try Chrome, Edge or Safari.');
    return () => {};
  }
  const rec = new Recognition();
  rec.lang = navigator.language || 'en-IN';
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  rec.onresult = (e) => {
    const res = e.results[e.results.length - 1];
    onResult?.(res[0].transcript, res.isFinal);
  };
  rec.onerror = (e) =>
    onError?.(
      e.error === 'not-allowed'
        ? 'Microphone permission was blocked. You can type your question instead.'
        : "Sorry, I didn't catch that. Please try again or type your question.",
    );
  rec.onend = () => onEnd?.();
  rec.start();
  return () => rec.stop();
}
