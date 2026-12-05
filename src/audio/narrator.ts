import { chunks } from './narrationScript';

/**
 * Reads text aloud with the browser's own speech synthesis (Web Speech API): no server and no
 * audio files. Each new text replaces whatever is being read.
 */

export const narrationSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

/** A level, slightly slow voice suits an encyclopedia read out by a ship's computer. */
const RATE = 0.95;
const PITCH = 0.9;

/** English voices that sound good, best first; otherwise any English voice. */
const PREFERRED = [
  /Google UK English Male/i,
  /Daniel/i,
  /Google US English/i,
  /Samantha/i,
  /Microsoft (Guy|Ryan|David)/i,
];

function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith('en'));
  for (const re of PREFERRED) {
    const v = voices.find((x) => re.test(x.name));
    if (v) return v;
  }
  return voices.find((v) => v.localService) ?? voices[0];
}

type Listener = (speaking: boolean) => void;
const listeners = new Set<Listener>();
let generation = 0;

function notify(speaking: boolean) {
  for (const l of listeners) l(speaking);
}

export const narrator = {
  /** Read `text`, cancelling anything already being read. */
  speak(text: string): void {
    if (!narrationSupported || !text.trim()) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const run = ++generation;
    const voice = pickVoice();
    const parts = chunks(text);
    notify(true);
    parts.forEach((part, i) => {
      const u = new SpeechSynthesisUtterance(part);
      if (voice) u.voice = voice;
      u.lang = voice?.lang ?? 'en-GB';
      u.rate = RATE;
      u.pitch = PITCH;
      if (i === parts.length - 1) {
        const done = () => {
          if (run === generation) notify(false);
        };
        u.onend = done;
        u.onerror = done;
      }
      synth.speak(u);
    });
  },

  stop(): void {
    if (!narrationSupported) return;
    generation++;
    window.speechSynthesis.cancel();
    notify(false);
  },

  /** Called with `true` when reading starts and `false` when it ends or stops. */
  subscribe(l: Listener): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
};
