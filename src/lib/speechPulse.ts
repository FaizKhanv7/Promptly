type SpeakHandle = { cancel: () => void };

type SpeakCallbacks = {
  onStart?: () => void;
  onWord?: () => void;
  onEnd?: () => void;
  /** System voice to speak with. Omit for the browser's default. */
  voiceURI?: string | null;
};

const isSpeechSupported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

// Speaks `text` with the browser's built-in voice, cancelling anything
// already speaking. Returns a handle to stop it early (a no-op if the
// browser has no speech synthesis).
export function speak(text: string, callbacks: SpeakCallbacks = {}): SpeakHandle {
  if (!isSpeechSupported() || !text.trim()) {
    callbacks.onEnd?.();
    return { cancel: () => {} };
  }

  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.rate = 1.02;
  utterance.pitch = 1.0;

  if (callbacks.voiceURI) {
    const match = window.speechSynthesis.getVoices().find((v) => v.voiceURI === callbacks.voiceURI);
    if (match) utterance.voice = match;
  }

  utterance.onstart = () => callbacks.onStart?.();
  utterance.onboundary = (e) => {
    if (e.name === 'word' || e.name === undefined) callbacks.onWord?.();
  };
  utterance.onend = () => callbacks.onEnd?.();
  utterance.onerror = () => callbacks.onEnd?.();

  window.speechSynthesis.speak(utterance);

  return {
    cancel: () => window.speechSynthesis.cancel(),
  };
}

export function stopSpeaking() {
  if (isSpeechSupported()) window.speechSynthesis.cancel();
}
