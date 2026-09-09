// Web Audio API Sound Synthesizer (Zero external audio files required)

class SoundManager {
  private ctx: AudioContext | null = null;
  public isMuted: boolean = false;

  constructor() {
    // Check saved preference
    const savedMute = localStorage.getItem('stack_muted');
    if (savedMute === 'true') {
      this.isMuted = true;
    }
  }

  public init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      try {
        this.ctx = new AudioCtx();
      } catch {
        // Ignore audio failure
      }
    }
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    localStorage.setItem('stack_muted', String(this.isMuted));
    return this.isMuted;
  }

  public playTone(freq: number, type: OscillatorType = 'sine', duration = 0.2, volume = 0.25) {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
      gain.gain.setValueAtTime(volume, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + duration);
    } catch {
      // Audio context error recovery
    }
  }

  public playPlace(combo: number, isPerfect: boolean) {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    if (isPerfect) {
      // Harmonic pentatonic or semitone scale progression for combo
      // Pentatonic steps: [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24]
      const baseFreq = 340;
      const semitones = Math.min(combo, 24);
      const freq = baseFreq * Math.pow(2, semitones / 12);
      
      // Dual harmonic chime for rich crisp resonance
      this.playTone(freq, 'triangle', 0.28, 0.3);
      setTimeout(() => {
        this.playTone(freq * 1.5, 'sine', 0.22, 0.15);
      }, 35);
    } else {
      // Standard gentle tactile block placement sound
      const baseFreq = 280;
      this.playTone(baseFreq, 'triangle', 0.18, 0.2);
    }
  }

  public playGrowthReward() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    try {
      // Radiant crystal ascending arpeggio chord: C5 -> E5 -> G5 -> B5 -> C6
      const chord = [523.25, 659.25, 783.99, 987.77, 1046.5];
      const now = this.ctx.currentTime;

      chord.forEach((freq, i) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now + i * 0.05);

        gain.gain.setValueAtTime(0, now + i * 0.05);
        gain.gain.linearRampToValueAtTime(0.24, now + i * 0.05 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.55);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now + i * 0.05);
        osc.stop(now + i * 0.05 + 0.55);
      });

      // High crystal shimmer bell
      const bell = this.ctx.createOscillator();
      const bellGain = this.ctx.createGain();
      bell.type = 'sine';
      bell.frequency.setValueAtTime(2093, now + 0.22);
      bellGain.gain.setValueAtTime(0.18, now + 0.22);
      bellGain.gain.exponentialRampToValueAtTime(0.001, now + 0.75);
      bell.connect(bellGain);
      bellGain.connect(this.ctx.destination);
      bell.start(now + 0.22);
      bell.stop(now + 0.75);
    } catch {
      // Audio context error recovery
    }
  }

  public playMiss() {
    if (this.isMuted) return;
    this.init();
    if (!this.ctx) return;

    try {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, this.ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(80, this.ctx.currentTime + 0.45);
      gain.gain.setValueAtTime(0.3, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.45);
    } catch {
      // Ignore
    }
  }
}

export const sound = new SoundManager();
