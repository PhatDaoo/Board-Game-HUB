class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    return this.muted;
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.08,
    delay = 0,
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }

  playDice(): void {
    this.playTone(320, 0.05, 'square', 0.04, 0);
    this.playTone(460, 0.05, 'square', 0.04, 0.06);
    this.playTone(280, 0.06, 'square', 0.05, 0.12);
    this.playTone(540, 0.07, 'triangle', 0.06, 0.18);
  }

  playHop(stepIndex = 0): void {
    const pitch = 290 + Math.min(stepIndex, 12) * 18;
    this.playTone(pitch, 0.065, 'triangle', 0.055, 0);
  }

  playBuy(): void {
    this.playTone(523.25, 0.1, 'triangle', 0.08, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.08, 0.09);
    this.playTone(783.99, 0.18, 'triangle', 0.09, 0.18);
  }

  playCash(): void {
    this.playTone(880, 0.08, 'sine', 0.07, 0);
    this.playTone(1174.66, 0.15, 'sine', 0.07, 0.07);
  }

  playJail(): void {
    this.playTone(220, 0.14, 'sawtooth', 0.06, 0);
    this.playTone(165, 0.25, 'sawtooth', 0.06, 0.14);
  }

  playCard(): void {
    this.playTone(440, 0.07, 'sine', 0.06, 0);
    this.playTone(587.33, 0.12, 'sine', 0.06, 0.06);
  }

  playAuction(): void {
    this.playTone(392, 0.09, 'triangle', 0.07, 0);
    this.playTone(523.25, 0.12, 'triangle', 0.07, 0.08);
  }

  playWin(): void {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
      this.playTone(f, 0.22, 'triangle', 0.09, idx * 0.11);
    });
  }
}

export const sound = new SoundEngine();
