// Gentle low-volume Pallet Town Lo-Fi background music + Web Audio UI/action SFX.

const BGM_SRC = '/assets/aistudio/51383504-pallet-town-pokemon-red-amp-blue-lofi-410591_4006ef02.mp3';
const BGM_VOLUME = 0.075; // Very low & relaxing so it never gets intrusive

class SanctuaryAudio {
  private ctx: AudioContext | null = null;
  private bgm: HTMLAudioElement | null = null;
  muted = false;
  sfxVolume = 0.58;
  private unlocked = false;

  unlock() {
    this.ensureCtx();
    this.ensureBgm();
    if (!this.unlocked) {
      this.unlocked = true;
    }
    if (!this.muted && this.bgm && this.bgm.paused) {
      this.bgm.play().catch(() => {});
    }
  }

  private ensureBgm() {
    if (this.bgm || typeof window === 'undefined') return;
    const audio = new Audio(BGM_SRC);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = BGM_VOLUME;
    audio.muted = this.muted;
    this.bgm = audio;
  }

  private ensureCtx() {
    if (!this.ctx && typeof window !== 'undefined') {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setMuted(next: boolean) {
    this.muted = next;
    this.ensureBgm();
    if (this.bgm) {
      this.bgm.muted = next;
      if (next) {
        this.bgm.pause();
      } else if (this.unlocked) {
        this.bgm.volume = BGM_VOLUME;
        this.bgm.play().catch(() => {});
      }
    }
  }

  private tone(freq1: number, freq2: number, dur: number, type: OscillatorType = 'sine', vol = 0.11) {
    if (this.muted) return;
    this.ensureCtx();
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq1, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq2), now + dur);
    gain.gain.setValueAtTime(vol * this.sfxVolume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  tap() {
    this.tone(520, 660, 0.05, 'sine', 0.08);
  }

  pet() {
    this.tone(587, 880, 0.11, 'triangle', 0.11);
    setTimeout(() => this.tone(784, 1175, 0.12, 'sine', 0.1), 70);
  }

  feed(isFavorite: boolean) {
    this.tone(360, 520, 0.07, 'triangle', 0.11);
    setTimeout(() => this.tone(440, 620, 0.08, 'triangle', 0.11), 85);
    if (isFavorite) {
      setTimeout(() => this.tone(659, 987, 0.16, 'sine', 0.12), 165);
    }
  }

  dislike() {
    this.tone(240, 150, 0.18, 'sawtooth', 0.09);
  }

  play() {
    [523, 659, 784].forEach((f, i) => {
      setTimeout(() => this.tone(f, f * 1.1, 0.09, 'triangle', 0.1), i * 65);
    });
  }

  water() {
    this.tone(680, 420, 0.1, 'sine', 0.1);
  }

  harvest() {
    this.tone(494, 740, 0.1, 'triangle', 0.12);
    setTimeout(() => this.tone(740, 987, 0.14, 'sine', 0.12), 80);
  }

  visitorArrived() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => this.tone(f, f * 1.01, 0.16, 'sine', 0.1), i * 95);
    });
  }

  upgrade() {
    [440, 554, 659, 880, 1046].forEach((f, i) => {
      setTimeout(() => this.tone(f, f * 1.02, 0.16, 'triangle', 0.11), i * 80);
    });
  }

  shake() {
    this.tone(320, 260, 0.09, 'triangle', 0.1);
  }
}

export const sanctuaryAudio = new SanctuaryAudio();
