export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatNumberFR(n: number): string {
  return Math.round(n)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

export function formatCompact(n: number): string {
  if (n >= 1000) {
    const val = (n / 1000).toFixed(1).replace('.', ',');
    return `${val.endsWith(',0') ? val.slice(0, -2) : val}k`;
  }
  return String(n);
}

export function makeWaveform(seed: string, length = 48): number[] {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const bars: number[] = [];
  for (let i = 0; i < length; i++) {
    hash = (hash * 1664525 + 1013904223) >>> 0;
    const raw = (hash % 100) / 100;
    // Slight envelope so beginning/end taper naturally like voice notes
    const edge = Math.sin((i / (length - 1)) * Math.PI);
    const val = Math.max(0.18, Math.min(1, raw * 0.72 + edge * 0.38));
    bars.push(Number(val.toFixed(2)));
  }
  return bars;
}

/**
 * Gentle Web Audio API ambient voice-cadence chime for starter vocal confessions
 * that don't have a real recorded microphone blob yet.
 */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private gainNode: GainNode | null = null;
  private oscillators: OscillatorNode[] = [];
  private isPlaying = false;
  private pulseTimer: number | null = null;

  start(seedIndex = 0) {
    try {
      this.stop();
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = new AudioCtx();
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const master = ctx.createGain();
      master.gain.value = 0.0001;
      master.connect(ctx.destination);

      const baseFreqs = [174.61, 196.0, 220.0, 164.81, 185.0];
      const base = baseFreqs[seedIndex % baseFreqs.length];

      const osc1 = ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.value = base;

      const osc2 = ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = base * 1.5;

      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 520;

      const oscGain1 = ctx.createGain();
      oscGain1.gain.value = 0.55;
      const oscGain2 = ctx.createGain();
      oscGain2.gain.value = 0.16;

      osc1.connect(oscGain1);
      osc2.connect(oscGain2);
      oscGain1.connect(filter);
      oscGain2.connect(filter);
      filter.connect(master);

      osc1.start();
      osc2.start();

      // Subtle warm fade-in
      master.gain.exponentialRampToValueAtTime(0.032, ctx.currentTime + 0.35);

      this.ctx = ctx;
      this.gainNode = master;
      this.oscillators = [osc1, osc2];
      this.isPlaying = true;

      // Subtle gentle harmonic shift mimicking speech cadence
      let step = 0;
      const ratios = [1, 1.06, 0.94, 1.12, 1];
      this.pulseTimer = window.setInterval(() => {
        if (!this.isPlaying || !this.ctx || !this.gainNode) return;
        const r = ratios[step % ratios.length];
        step++;
        try {
          osc1.frequency.setTargetAtTime(base * r, this.ctx.currentTime, 0.25);
          this.gainNode.gain.setTargetAtTime(step % 3 === 0 ? 0.018 : 0.034, this.ctx.currentTime, 0.22);
        } catch {
          // Ignore closed context errors
        }
      }, 650);
    } catch {
      // Fail silently if browser disallows Web Audio
    }
  }

  stop() {
    this.isPlaying = false;
    if (this.pulseTimer !== null) {
      window.clearInterval(this.pulseTimer);
      this.pulseTimer = null;
    }
    this.oscillators.forEach((osc) => {
      try {
        osc.stop();
        osc.disconnect();
      } catch {
        // Ignore already stopped oscillators
      }
    });
    this.oscillators = [];
    if (this.gainNode) {
      try {
        this.gainNode.disconnect();
      } catch {
        // Ignore
      }
      this.gainNode = null;
    }
    if (this.ctx) {
      try {
        void this.ctx.close();
      } catch {
        // Ignore
      }
      this.ctx = null;
    }
  }
}

export const ambientAudio = new AmbientAudioEngine();
