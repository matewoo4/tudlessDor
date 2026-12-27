// client/src/services/soundEngine.js
const MUTE_KEY = 'territoria_audio_muted_v1';

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem(MUTE_KEY) === 'true';
  }

  isMuted() {
    return this.muted;
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem(MUTE_KEY, String(this.muted));
    return this.muted;
  }

  ensureContext() {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone({ freq = 440, endFreq = null, type = 'sine', duration = 0.12, volume = 0.08, delay = 0 }) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== null) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.playTone({ freq: 580, endFreq: 420, type: 'triangle', duration: 0.06, volume: 0.05 });
  }

  playTick(urgent = false) {
    this.playTone({
      freq: urgent ? 880 : 620,
      type: 'sine',
      duration: 0.055,
      volume: urgent ? 0.07 : 0.035
    });
  }

  playCorrect() {
    this.playTone({ freq: 523.25, type: 'triangle', duration: 0.12, volume: 0.08, delay: 0 });
    this.playTone({ freq: 659.25, type: 'triangle', duration: 0.14, volume: 0.08, delay: 0.09 });
    this.playTone({ freq: 783.99, type: 'triangle', duration: 0.2, volume: 0.09, delay: 0.18 });
  }

  playWrong() {
    this.playTone({ freq: 240, endFreq: 170, type: 'sawtooth', duration: 0.18, volume: 0.06, delay: 0 });
    this.playTone({ freq: 180, endFreq: 120, type: 'sawtooth', duration: 0.24, volume: 0.06, delay: 0.14 });
  }

  playBattleStart() {
    this.playTone({ freq: 330, type: 'triangle', duration: 0.1, volume: 0.07, delay: 0 });
    this.playTone({ freq: 440, type: 'triangle', duration: 0.12, volume: 0.08, delay: 0.09 });
    this.playTone({ freq: 587.33, type: 'triangle', duration: 0.22, volume: 0.09, delay: 0.18 });
  }

  playConquer() {
    this.playTone({ freq: 440, type: 'triangle', duration: 0.12, volume: 0.08, delay: 0 });
    this.playTone({ freq: 554.37, type: 'triangle', duration: 0.14, volume: 0.08, delay: 0.1 });
    this.playTone({ freq: 659.25, type: 'triangle', duration: 0.24, volume: 0.09, delay: 0.2 });
  }

  playTowerDown() {
    this.playTone({ freq: 190, endFreq: 65, type: 'sawtooth', duration: 0.32, volume: 0.1, delay: 0 });
    this.playTone({ freq: 130, endFreq: 50, type: 'square', duration: 0.28, volume: 0.07, delay: 0.12 });
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone({
        freq: n,
        type: 'triangle',
        duration: idx === notes.length - 1 ? 0.45 : 0.14,
        volume: 0.09,
        delay: idx * 0.11
      });
    });
  }
}

export const soundEngine = new SoundEngine();