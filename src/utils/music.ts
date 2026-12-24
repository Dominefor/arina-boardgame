// Offline Web Audio API fairy-tale marimba / ukulele / music-box background engine.
// Zero external MP3s or network requests. Safe for iPhone Safari autoplay policies.

const STORAGE_MUSIC_KEY = 'malakucha_music_enabled_v1';

export type MusicMood = 'calm' | 'tense';

// Frequencies (Hz)
const N = {
  C4: 261.63,
  D4: 293.66,
  Eb4: 311.13,
  E4: 329.63,
  F4: 349.23,
  G4: 392.0,
  Gs4: 415.3,
  A4: 440.0,
  Bb4: 466.16,
  B4: 493.88,
  C5: 523.25,
  Cs5: 554.37,
  D5: 587.33,
  E5: 659.25,
  F5: 698.46,
  G5: 783.99,
  A5: 880.0,
  C3: 130.81,
  D3: 146.83,
  F3: 174.61,
  G3: 196.0,
  A3: 220.0,
  Bb3: 233.08,
};

// Warm sunny F-major adventure waltz/arpeggio (trouble < 7)
const CALM_MELODY: (number | null)[] = [
  N.F4, N.A4, N.C5, N.A4, N.D5, N.C5, N.A4, null,
  N.Bb4, N.D5, N.F5, N.D5, N.C5, N.A4, N.G4, null,
  N.F4, N.G4, N.A4, N.C5, N.D5, N.E5, N.F5, null,
  N.G4, N.Bb4, N.C5, N.E5, N.C5, N.Bb4, N.A4, null,
];
const CALM_BASS: (number | null)[] = [
  N.F3, null, null, null, N.C3, null, null, null,
  N.Bb3, null, null, null, N.F3, null, null, null,
  N.D3, null, null, null, N.A3, null, null, null,
  N.C3, null, null, null, N.C3, null, N.G3, null,
];

// Intriguing D-minor mysterious pulse (trouble >= 7)
const TENSE_MELODY: (number | null)[] = [
  N.D4, N.F4, N.A4, N.F4, N.Bb4, N.A4, N.G4, null,
  N.E4, N.G4, N.A4, N.Cs5, N.D5, N.A4, N.F4, null,
  N.D4, N.A4, N.D5, N.C5, N.Bb4, N.A4, N.Gs4, null,
  N.A4, N.G4, N.F4, N.E4, N.D4, null, N.A4, null,
];
const TENSE_BASS: (number | null)[] = [
  N.D3, null, N.A3, null, N.Bb3, null, N.A3, null,
  N.G3, null, N.A3, null, N.D3, null, null, null,
  N.D3, null, N.F3, null, N.G3, null, N.Gs4 / 2, null,
  N.A3, null, N.A3, null, N.D3, null, null, null,
];

class CozyMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private delayNode: DelayNode | null = null;
  private timerId: number | null = null;
  private step = 0;
  private mood: MusicMood = 'calm';
  private enabled = true;
  private started = false;

  constructor() {
    this.enabled = isMusicEnabled();
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtor) return null;
      this.ctx = new AudioCtor();

      const master = this.ctx.createGain();
      master.gain.value = 0.0;

      // Subtle warm delay echo like a wooden room / music box
      const delay = this.ctx.createDelay(0.6);
      delay.delayTime.value = 0.24;
      const delayFilter = this.ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.value = 1400;
      const delayFeedback = this.ctx.createGain();
      delayFeedback.gain.value = 0.22;

      master.connect(this.ctx.destination);
      master.connect(delay);
      delay.connect(delayFilter);
      delayFilter.connect(delayFeedback);
      delayFeedback.connect(delay);
      delayFilter.connect(this.ctx.destination);

      this.masterGain = master;
      this.delayNode = delay;
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private playMarimbaNote(freq: number, volume: number, duration: number, softTone = false) {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const overGain = this.ctx.createGain();

    // Warm sine fundamental + very soft triangle shimmer (no harsh square waves)
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * (softTone ? 2 : 2.002), now);

    // Gentle wooden attack & natural decay
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

    overGain.gain.setValueAtTime(0.0001, now);
    overGain.gain.linearRampToValueAtTime(volume * (softTone ? 0.14 : 0.22), now + 0.01);
    overGain.gain.exponentialRampToValueAtTime(0.0005, now + duration * 0.45);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.04);
    overtone.stop(now + duration + 0.04);
  }

  private scheduleLoop() {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    if (!this.enabled || !this.started) return;

    const isCalm = this.mood === 'calm';
    const melody = isCalm ? CALM_MELODY : TENSE_MELODY;
    const bass = isCalm ? CALM_BASS : TENSE_BASS;
    const idx = this.step % melody.length;

    const mNote = melody[idx];
    const bNote = bass[idx];

    if (mNote) {
      // Tiny human accent on downbeats
      const accent = idx % 4 === 0 ? 1.15 : 0.92;
      this.playMarimbaNote(mNote, (isCalm ? 0.28 : 0.25) * accent, isCalm ? 0.56 : 0.44);
    }
    if (bNote) {
      this.playMarimbaNote(bNote, isCalm ? 0.22 : 0.26, isCalm ? 0.95 : 0.65, true);
    }

    // Gentle chime sparkle every 8th beat in calm mood
    if (isCalm && idx % 8 === 0 && mNote) {
      this.playMarimbaNote(mNote * 2, 0.08, 0.72, true);
    }

    this.step += 1;
    // Slightly faster mysterious pulse when trouble >= 7
    const stepMs = isCalm ? 340 : 275;
    this.timerId = window.setTimeout(() => this.scheduleLoop(), stepMs);
  }

  public setMood(mood: MusicMood) {
    if (this.mood === mood) return;
    this.mood = mood;
    if (this.delayNode && this.ctx) {
      this.delayNode.delayTime.setTargetAtTime(mood === 'calm' ? 0.25 : 0.19, this.ctx.currentTime, 0.4);
    }
  }

  public startFromGesture() {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;
    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(0.18, now, 0.35);

    if (!this.started) {
      this.started = true;
      this.scheduleLoop();
    }
  }

  public setEnabled(on: boolean) {
    this.enabled = on;
    saveMusicEnabled(on);

    if (on) {
      this.startFromGesture();
    } else {
      if (this.masterGain && this.ctx) {
        const now = this.ctx.currentTime;
        this.masterGain.gain.cancelScheduledValues(now);
        this.masterGain.gain.setTargetAtTime(0.0001, now, 0.18);
      }
      if (this.timerId !== null) {
        window.clearTimeout(this.timerId);
        this.timerId = null;
      }
      this.started = false;
    }
  }

  public isActive(): boolean {
    return this.enabled;
  }

  public dispose() {
    if (this.timerId !== null) {
      window.clearTimeout(this.timerId);
      this.timerId = null;
    }
    this.started = false;
  }
}

export const musicEngine = new CozyMusicEngine();

export function isMusicEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const v = localStorage.getItem(STORAGE_MUSIC_KEY);
    return v === null ? true : v === '1';
  } catch {
    return true;
  }
}

export function saveMusicEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_MUSIC_KEY, enabled ? '1' : '0');
  } catch {
    // ignore storage errors
  }
}
