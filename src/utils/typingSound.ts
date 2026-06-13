type SoundType = 'correct' | 'error' | 'backspace';

class TypingSoundManager {
  private enabled = true;
  private context: AudioContext | null = null;

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
  }

  play(type: SoundType): void {
    if (!this.enabled) return;

    try {
      const ctx = this.getContext();
      void ctx.resume();

      const now = ctx.currentTime;
      const duration = type === 'error' ? 0.08 : type === 'backspace' ? 0.04 : 0.03;

      const noise = ctx.createBufferSource();
      const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * duration), ctx.sampleRate);
      const samples = buffer.getChannelData(0);
      for (let i = 0; i < samples.length; i++) {
        samples[i] = Math.random() * 2 - 1;
      }
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = type === 'error' ? 400 : type === 'backspace' ? 1200 : 1800;
      filter.Q.value = 0.8;

      const gain = ctx.createGain();
      const volume = type === 'error' ? 0.12 : 0.06;
      gain.gain.setValueAtTime(volume, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      noise.start(now);
      noise.stop(now + duration);
    } catch {
      // Audio may be unavailable (autoplay restrictions, missing API, etc.)
    }
  }

  private getContext(): AudioContext {
    if (!this.context) {
      this.context = new AudioContext();
    }
    return this.context;
  }
}

export const typingSound = new TypingSoundManager();
