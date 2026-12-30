import type { MusicTrackId } from '../types/game';

// Frequency helper (MIDI note number -> Hz)
function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

interface TrackPattern {
  bpm: number;
  melody: number[]; // 0 = rest
  bass: number[];
  chords: number[][];
  waveform: OscillatorType;
  bassWave: OscillatorType;
  padVolume: number;
  hasShaker: boolean;
}

const TRACKS: Record<MusicTrackId, TrackPattern> = {
  // Upbeat RPG task adventure march (C major / pentatonic joyful bounce)
  quest: {
    bpm: 132,
    melody: [
      72, 0, 76, 79, 81, 0, 79, 76,
      74, 0, 77, 79, 81, 84, 79, 0,
      76, 0, 79, 84, 83, 0, 81, 79,
      77, 76, 74, 72, 74, 0, 72, 0,
    ],
    bass: [
      48, 0, 55, 0, 48, 0, 55, 0,
      53, 0, 60, 0, 55, 0, 62, 0,
      57, 0, 64, 0, 52, 0, 59, 0,
      53, 0, 55, 0, 48, 0, 55, 0,
    ],
    chords: [
      [60, 64, 67],
      [65, 69, 72],
      [57, 60, 64],
      [65, 69, 72],
    ],
    waveform: 'triangle',
    bassWave: 'sine',
    padVolume: 0.045,
    hasShaker: true,
  },
  // Cheerful sunny family music-box groove (G major)
  sunny: {
    bpm: 112,
    melody: [
      79, 0, 83, 0, 86, 84, 83, 79,
      81, 0, 79, 76, 74, 0, 0, 0,
      79, 0, 83, 86, 91, 0, 88, 86,
      84, 83, 81, 79, 81, 0, 79, 0,
    ],
    bass: [
      55, 0, 62, 0, 55, 0, 62, 0,
      52, 0, 59, 0, 50, 0, 57, 0,
      48, 0, 55, 0, 55, 0, 62, 0,
      50, 0, 57, 0, 55, 0, 62, 0,
    ],
    chords: [
      [67, 71, 74],
      [64, 67, 71],
      [60, 64, 67],
      [62, 66, 69],
    ],
    waveform: 'sine',
    bassWave: 'triangle',
    padVolume: 0.038,
    hasShaker: false,
  },
  // Dreamy starlight crystal workshop harp (F major / Lydian shimmer)
  starlight: {
    bpm: 92,
    melody: [
      77, 81, 84, 89, 88, 84, 81, 0,
      74, 77, 81, 86, 84, 81, 77, 0,
      76, 79, 83, 88, 86, 83, 79, 0,
      77, 81, 84, 88, 89, 0, 84, 0,
    ],
    bass: [
      53, 0, 0, 0, 60, 0, 0, 0,
      50, 0, 0, 0, 57, 0, 0, 0,
      52, 0, 0, 0, 59, 0, 0, 0,
      53, 0, 0, 0, 60, 0, 0, 0,
    ],
    chords: [
      [65, 69, 72, 76],
      [62, 65, 69, 72],
      [64, 67, 71, 74],
      [65, 69, 72, 76],
    ],
    waveform: 'sine',
    bassWave: 'sine',
    padVolume: 0.05,
    hasShaker: false,
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private bgmGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;

  private timerId: number | null = null;
  private step = 0;
  private isPlaying = false;
  private trackId: MusicTrackId = 'quest';
  private volume = 0.55;
  private sfxEnabled = true;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);

      this.bgmGain = this.ctx.createGain();
      this.bgmGain.gain.value = 0.48;
      this.bgmGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.9;
      this.sfxGain.connect(this.masterGain);

      // Build short white noise buffer for gentle percussive shaker
      const bufSize = Math.floor(this.ctx.sampleRate * 0.08);
      this.noiseBuffer = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / bufSize);
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlock(): void {
    this.ensureContext();
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setSfxEnabled(enabled: boolean): void {
    this.sfxEnabled = enabled;
  }

  public getTrack(): MusicTrackId {
    return this.trackId;
  }

  public getPlaying(): boolean {
    return this.isPlaying;
  }

  public startBgm(trackId?: MusicTrackId): void {
    if (trackId) this.trackId = trackId;
    const ctx = this.ensureContext();
    if (!ctx) return;

    this.stopTimer();
    this.isPlaying = true;
    this.step = 0;

    const scheduleStep = () => {
      if (!this.isPlaying || !this.ctx || !this.bgmGain) return;
      const pattern = TRACKS[this.trackId];
      const stepDur = 60 / pattern.bpm / 2; // eighth-note pulse
      const now = this.ctx.currentTime + 0.02;
      const i = this.step % pattern.melody.length;

      // Melody voice (marimba / music-box / harp bell)
      const note = pattern.melody[i];
      if (note > 0) {
        const osc = this.ctx.createOscillator();
        const overtone = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = pattern.waveform;
        osc.frequency.setValueAtTime(midiToHz(note), now);
        overtone.type = 'sine';
        overtone.frequency.setValueAtTime(midiToHz(note + 12), now);

        const overGain = this.ctx.createGain();
        overGain.gain.setValueAtTime(this.trackId === 'starlight' ? 0.25 : 0.14, now);
        overtone.connect(overGain);
        overGain.connect(gain);

        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.24, now + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + stepDur * (this.trackId === 'starlight' ? 2.8 : 1.7));

        osc.connect(gain);
        gain.connect(this.bgmGain);
        osc.start(now);
        overtone.start(now);
        osc.stop(now + stepDur * 3);
        overtone.stop(now + stepDur * 3);
      }

      // Bass voice
      const bassNote = pattern.bass[i];
      if (bassNote > 0) {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = pattern.bassWave;
        osc.frequency.setValueAtTime(midiToHz(bassNote), now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(0.22, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + stepDur * 2.2);
        osc.connect(gain);
        gain.connect(this.bgmGain);
        osc.start(now);
        osc.stop(now + stepDur * 2.4);
      }

      // Warm chord pad every 8 steps (1 bar)
      if (i % 8 === 0) {
        const chordIdx = Math.floor(i / 8) % pattern.chords.length;
        const chord = pattern.chords[chordIdx];
        for (const cNote of chord) {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(midiToHz(cNote), now);
          gain.gain.setValueAtTime(0.0001, now);
          gain.gain.linearRampToValueAtTime(pattern.padVolume, now + 0.16);
          gain.gain.exponentialRampToValueAtTime(0.0008, now + stepDur * 8.2);
          osc.connect(gain);
          gain.connect(this.bgmGain);
          osc.start(now);
          osc.stop(now + stepDur * 8.5);
        }
      }

      // Crisp gentle shaker on upbeat quest track
      if (pattern.hasShaker && this.noiseBuffer && i % 2 === 1) {
        const noise = this.ctx.createBufferSource();
        noise.buffer = this.noiseBuffer;
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'highpass';
        filter.frequency.value = 5200;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(i % 4 === 1 ? 0.045 : 0.028, now);
        gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.06);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(this.bgmGain);
        noise.start(now);
      }

      this.step += 1;
    };

    scheduleStep();
    const stepMs = (60 / TRACKS[this.trackId].bpm / 2) * 1000;
    this.timerId = window.setInterval(scheduleStep, stepMs);
  }

  public stopBgm(): void {
    this.isPlaying = false;
    this.stopTimer();
  }

  public toggleBgm(): boolean {
    if (this.isPlaying) {
      this.stopBgm();
      return false;
    }
    this.startBgm();
    return true;
  }

  public switchTrack(trackId: MusicTrackId): void {
    this.trackId = trackId;
    if (this.isPlaying) {
      this.startBgm(trackId);
    } else {
      this.startBgm(trackId);
    }
  }

  private stopTimer(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private playTone(
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.25
  ): void {
    if (!this.sfxEnabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.sfxGain) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  public playTaskComplete(): void {
    // Crisp celebratory ascending chime + sparkle
    this.playTone(midiToHz(72), 0.0, 0.22, 'triangle', 0.26);
    this.playTone(midiToHz(76), 0.06, 0.24, 'triangle', 0.26);
    this.playTone(midiToHz(79), 0.12, 0.3, 'triangle', 0.28);
    this.playTone(midiToHz(84), 0.18, 0.55, 'sine', 0.32);
    this.playTone(midiToHz(96), 0.22, 0.4, 'sine', 0.12);
  }

  public playLevelUpFanfare(): void {
    // Triumphant brassy RPG fanfare
    const notes: [number, number, number][] = [
      [60, 0.0, 0.14],
      [64, 0.12, 0.14],
      [67, 0.24, 0.14],
      [72, 0.38, 0.38],
      [76, 0.52, 0.38],
      [79, 0.66, 0.45],
      [84, 0.8, 0.9],
    ];
    for (const [n, t, d] of notes) {
      this.playTone(midiToHz(n), t, d, 'triangle', 0.28);
      this.playTone(midiToHz(n + 12), t, d * 0.85, 'sine', 0.11);
    }
  }

  public playBlockPlace(): void {
    this.playTone(midiToHz(67), 0.0, 0.09, 'sine', 0.22);
    this.playTone(midiToHz(74), 0.04, 0.14, 'triangle', 0.18);
  }

  public playUiClick(): void {
    this.playTone(midiToHz(79), 0.0, 0.06, 'sine', 0.1);
  }

  public playExportSuccess(): void {
    this.playTone(midiToHz(74), 0.0, 0.16, 'sine', 0.2);
    this.playTone(midiToHz(81), 0.08, 0.22, 'sine', 0.22);
    this.playTone(midiToHz(86), 0.16, 0.42, 'triangle', 0.22);
  }
}

export const soundEngine = new SoundEngine();
