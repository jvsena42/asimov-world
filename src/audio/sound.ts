/**
 * Optional sound, off by default: a low instrument hum and a relay click when the
 * chronometer jumps. Synthesised with the Web Audio API, so there are no audio files and
 * no third-party requests.
 */
export class Sound {
  private ctx: AudioContext | null = null;
  private hum: GainNode | null = null;
  private oscillators: OscillatorNode[] = [];

  /** Must be called from a user gesture (browsers block audio otherwise). */
  start(): void {
    if (this.ctx) return;
    const ctx = new AudioContext();
    const hum = ctx.createGain();
    hum.gain.value = 0;
    hum.gain.linearRampToValueAtTime(0.025, ctx.currentTime + 1.5);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    filter.connect(hum).connect(ctx.destination);
    for (const f of [55, 55.4, 110.3]) {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.value = f;
      o.connect(filter);
      o.start();
      this.oscillators.push(o);
    }
    this.ctx = ctx;
    this.hum = hum;
  }

  stop(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    this.hum?.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.3);
    const oscillators = this.oscillators;
    window.setTimeout(() => {
      for (const o of oscillators) o.stop();
      void ctx.close();
    }, 400);
    this.ctx = null;
    this.hum = null;
    this.oscillators = [];
  }

  /** A short mechanical click. */
  click(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.value = 1400;
    g.gain.setValueAtTime(0.05, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.04);
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.05);
  }
}

export const sound = new Sound();
