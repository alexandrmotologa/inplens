import { AudioSonificationOptions, INPScoreCategory } from '../core/types';

class AudioFeedbackEngine {
  private ctx: AudioContext | null = null;
  private options: AudioSonificationOptions = {
    enabled: false,
    volume: 0.3,
    muteGood: false,
  };

  constructor(options?: Partial<AudioSonificationOptions>) {
    if (options) {
      this.options = { ...this.options, ...options };
    }
  }

  public setOptions(options: Partial<AudioSonificationOptions>): void {
    this.options = { ...this.options, ...options };
  }

  public getOptions(): AudioSonificationOptions {
    return { ...this.options };
  }

  private initContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;

    if (!this.ctx) {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioContextClass) {
        this.ctx = new AudioContextClass();
      }
    }

    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    return this.ctx;
  }

  /**
   * Plays procedural audio cue corresponding to interaction performance.
   */
  public play(category: INPScoreCategory, hasReflow = false): void {
    if (!this.options.enabled) return;
    if (this.options.muteGood && category === 'good' && !hasReflow) return;

    const ctx = this.initContext();
    if (!ctx) return;

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(Math.max(0, Math.min(1, this.options.volume ?? 0.3)), ctx.currentTime);
    masterGain.connect(ctx.destination);

    if (hasReflow) {
      this.playReflowBuzz(ctx, masterGain);
      return;
    }

    switch (category) {
      case 'good':
        this.playGoodChime(ctx, masterGain);
        break;
      case 'needs-improvement':
        this.playWarningTone(ctx, masterGain);
        break;
      case 'poor':
        this.playPoorAlarm(ctx, masterGain);
        break;
    }
  }

  private playGoodChime(ctx: AudioContext, destination: GainNode): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(880, now); // A5
    osc.frequency.exponentialRampToValueAtTime(1320, now + 0.08); // E6

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(destination);

    osc.start(now);
    osc.stop(now + 0.12);
  }

  private playWarningTone(ctx: AudioContext, destination: GainNode): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(440, now);
    osc.frequency.exponentialRampToValueAtTime(330, now + 0.18);

    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(destination);

    osc.start(now);
    osc.stop(now + 0.2);
  }

  private playPoorAlarm(ctx: AudioContext, destination: GainNode): void {
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(400, ctx.currentTime);

    const now = ctx.currentTime;
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.25);

    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(destination);

    osc.start(now);
    osc.stop(now + 0.28);
  }

  private playReflowBuzz(ctx: AudioContext, destination: GainNode): void {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    const now = ctx.currentTime;

    osc.frequency.setValueAtTime(160, now);

    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);

    osc.connect(gain);
    gain.connect(destination);

    osc.start(now);
    osc.stop(now + 0.15);
  }
}

export const audioFeedback = new AudioFeedbackEngine();
export { AudioFeedbackEngine };
