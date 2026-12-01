import { storage } from './storage';

type SfxName =
  | 'ui'
  | 'select'
  | 'countdown'
  | 'go'
  | 'goal'
  | 'whistle'
  | 'collision'
  | 'kick'
  | 'boost'
  | 'checkpoint'
  | 'success'
  | 'fail';

/**
 * Procedural audio: every sound is synthesized at runtime, so the site ships no
 * audio files. Engine hum, brakes, collisions and UI blips all share one AudioContext.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private tyreGain: GainNode | null = null;
  private tyresOn = false;
  muted = storage.get<boolean>('muted', false);
  volume = storage.get<number>('volume', 0.7);

  /** Must be called from a user gesture (Play / Start). */
  resume(): void {
    try {
      if (!this.ctx) this.ctx = new AudioContext({ latencyHint: 'interactive' });
      if (this.ctx.state === 'suspended') void this.ctx.resume();
      if (!this.master && this.ctx) {
        this.master = this.ctx.createGain();
        this.master.connect(this.ctx.destination);
        this.applyGain();
      }
    } catch {
      /* audio unavailable — the game continues silently */
    }
  }

  private applyGain(): void {
    if (!this.master || !this.ctx) return;
    const target = this.muted ? 0 : this.volume;
    this.master.gain.setTargetAtTime(target, this.ctx.currentTime, 0.02);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    storage.set('muted', muted);
    this.applyGain();
  }

  setVolume(volume: number): void {
    this.volume = Math.max(0, Math.min(1, volume));
    storage.set('volume', this.volume);
    this.applyGain();
  }

  private noise(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.noiseBuffer) return this.noiseBuffer;
    const buffer = this.ctx.createBuffer(1, this.ctx.sampleRate * 1.2, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
    this.noiseBuffer = buffer;
    return buffer;
  }

  private tone(
    frequency: number,
    duration: number,
    type: OscillatorType = 'sine',
    gain = 0.18,
    slideTo?: number,
  ): void {
    if (!this.ctx || !this.master || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const env = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), now + duration);
    env.gain.setValueAtTime(0.0001, now);
    env.gain.exponentialRampToValueAtTime(gain, now + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(env).connect(this.master);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  private burst(duration: number, gain = 0.3, cutoff = 1200): void {
    if (!this.ctx || !this.master || this.muted) return;
    const buffer = this.noise();
    if (!buffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;
    const env = this.ctx.createGain();
    env.gain.setValueAtTime(gain, now);
    env.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter).connect(env).connect(this.master);
    src.start(now);
    src.stop(now + duration + 0.02);
  }

  sfx(name: SfxName): void {
    switch (name) {
      case 'ui':
        this.tone(660, 0.06, 'sine', 0.07);
        break;
      case 'select':
        this.tone(520, 0.08, 'triangle', 0.1, 880);
        break;
      case 'countdown':
        this.tone(440, 0.16, 'square', 0.08);
        break;
      case 'go':
        this.tone(880, 0.3, 'square', 0.1, 1320);
        break;
      case 'goal':
        this.tone(523, 0.16, 'triangle', 0.14);
        this.tone(659, 0.22, 'triangle', 0.13);
        window.setTimeout(() => this.tone(784, 0.34, 'triangle', 0.14), 130);
        break;
      case 'whistle':
        this.tone(1760, 0.28, 'sine', 0.1, 2100);
        break;
      case 'collision':
        this.burst(0.24, 0.4, 700);
        this.tone(90, 0.18, 'sawtooth', 0.09, 50);
        break;
      case 'kick':
        this.tone(150, 0.12, 'square', 0.16, 70);
        this.burst(0.09, 0.16, 2400);
        break;
      case 'boost':
        this.tone(300, 0.4, 'sawtooth', 0.08, 900);
        break;
      case 'checkpoint':
        this.tone(740, 0.1, 'sine', 0.12);
        this.tone(1100, 0.14, 'sine', 0.1);
        break;
      case 'success':
        this.tone(660, 0.14, 'triangle', 0.12);
        this.tone(990, 0.2, 'triangle', 0.12);
        break;
      case 'fail':
        this.tone(220, 0.3, 'sawtooth', 0.1, 110);
        break;
    }
  }

  /** Continuous engine note; rpm 0..1 scales pitch and filter. */
  startEngine(): void {
    if (!this.ctx || !this.master || this.engineOsc) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    osc.type = 'sawtooth';
    osc2.type = 'square';
    osc.frequency.value = 60;
    osc2.frequency.value = 60.7;
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    filter.Q.value = 3;
    gain.gain.value = 0.0001;
    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain).connect(this.master);
    osc.start(now);
    osc2.start(now);
    gain.gain.setTargetAtTime(0.07, now, 0.2);
    this.engineOsc = osc;
    this.engineGain = gain;
    this.engineFilter = filter;
    const tyreBuffer = this.noise();
    if (tyreBuffer) {
      const src = this.ctx.createBufferSource();
      src.buffer = tyreBuffer;
      src.loop = true;
      const tyreFilter = this.ctx.createBiquadFilter();
      tyreFilter.type = 'bandpass';
      tyreFilter.frequency.value = 2200;
      const tyreGain = this.ctx.createGain();
      tyreGain.gain.value = 0.0001;
      src.connect(tyreFilter).connect(tyreGain).connect(this.master);
      src.start(now);
      this.tyreGain = tyreGain;
    }
  }

  setEngine(rpm: number, load: number): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const clamped = Math.max(0, Math.min(1, rpm));
    if (this.engineOsc) this.engineOsc.frequency.setTargetAtTime(48 + clamped * 190, now, 0.08);
    if (this.engineFilter) this.engineFilter.frequency.setTargetAtTime(320 + clamped * 1500, now, 0.1);
    if (this.engineGain) this.engineGain.gain.setTargetAtTime(0.035 + load * 0.05, now, 0.15);
  }

  setTyres(amount: number): void {
    if (!this.ctx || !this.tyreGain) return;
    const level = Math.max(0, Math.min(1, amount));
    this.tyreGain.gain.setTargetAtTime(level * 0.09, this.ctx.currentTime, 0.06);
    this.tyresOn = level > 0.02;
  }

  get skidding(): boolean {
    return this.tyresOn;
  }

  stopEngine(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.engineGain) this.engineGain.gain.setTargetAtTime(0.0001, now, 0.08);
    if (this.tyreGain) this.tyreGain.gain.setTargetAtTime(0.0001, now, 0.05);
    const osc = this.engineOsc;
    window.setTimeout(() => {
      try {
        osc?.stop();
      } catch {
        /* already stopped */
      }
    }, 260);
    this.engineOsc = null;
    this.engineGain = null;
    this.engineFilter = null;
    this.tyreGain = null;
  }

  suspend(): void {
    void this.ctx?.suspend().catch(() => undefined);
  }

  resumeContext(): void {
    void this.ctx?.resume().catch(() => undefined);
  }

  dispose(): void {
    this.stopEngine();
    try {
      void this.ctx?.close();
    } catch {
      /* ignore */
    }
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
  }
}
