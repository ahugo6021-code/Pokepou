import type { TypeKey } from './types';

export const MENU_BGM_URL = '/assets/aistudio/03_-_Postwick_f64e84e1.mp3';
export const BATTLE_BGM_URL = '/assets/aistudio/60_-_Battle___Gym_Leader__f5443af5.mp3';

class SoundEngine {
  ctx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  muted = false;
  masterVolume = 0.85;
  musicVolume = 0.75;
  sfxVolume = 0.85;

  private menuAudio: HTMLAudioElement | null = null;
  private battleAudio: HTMLAudioElement | null = null;
  private desiredTrack: 'menu' | 'battle' | null = 'menu';
  private battleActive = false;
  private lifecycleBound = false;

  constructor() {
    this.bindLifecycleListeners();
  }

  private bindLifecycleListeners() {
    if (this.lifecycleBound || typeof window === 'undefined' || typeof document === 'undefined') return;
    this.lifecycleBound = true;

    const pauseAll = () => {
      this.pauseBackgroundAudio();
    };
    const resumeIfVisible = () => {
      if (!document.hidden) {
        this.resumeForegroundAudio();
      }
    };

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) pauseAll();
      else resumeIfVisible();
    });
    window.addEventListener('pagehide', pauseAll);
    window.addEventListener('beforeunload', pauseAll);
    window.addEventListener('pageshow', resumeIfVisible);
  }

  pauseBackgroundAudio() {
    if (this.menuAudio && !this.menuAudio.paused) this.menuAudio.pause();
    if (this.battleAudio && !this.battleAudio.paused) this.battleAudio.pause();
    if (this.ctx && this.ctx.state === 'running') {
      this.ctx.suspend().catch(() => {});
    }
  }

  resumeForegroundAudio() {
    if (this.muted) return;
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.desiredTrack) {
      this.syncBgmPlayback(false);
    }
  }

  private ensureSfxBus() {
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
        const compressor = this.ctx.createDynamicsCompressor();
        compressor.threshold.setValueAtTime(-12, this.ctx.currentTime);
        compressor.knee.setValueAtTime(16, this.ctx.currentTime);
        compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
        compressor.attack.setValueAtTime(0.003, this.ctx.currentTime);
        compressor.release.setValueAtTime(0.15, this.ctx.currentTime);

        const master = this.ctx.createGain();
        master.gain.setValueAtTime(1.15 * this.masterVolume * this.sfxVolume, this.ctx.currentTime);
        master.connect(compressor);
        compressor.connect(this.ctx.destination);
        this.masterGain = master;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended' && (typeof document === 'undefined' || !document.hidden)) {
      this.ctx.resume().catch(() => {});
    }
  }

  private ensureBgmElements() {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') return;
    if (!this.menuAudio) {
      const m = new Audio(MENU_BGM_URL);
      m.loop = true;
      m.preload = 'auto';
      m.volume = Math.max(0, Math.min(1, 0.34 * this.masterVolume * this.musicVolume));
      this.menuAudio = m;
    }
    if (!this.battleAudio) {
      const b = new Audio(BATTLE_BGM_URL);
      b.loop = false;
      b.preload = 'auto';
      b.volume = Math.max(0, Math.min(1, 0.36 * this.masterVolume * this.musicVolume));
      b.addEventListener('ended', () => {
        if (this.battleActive && this.desiredTrack === 'battle' && !this.muted && !document.hidden) {
          b.currentTime = 0;
          b.play().catch(() => {});
        }
      });
      this.battleAudio = b;
    }
  }

  unlock() {
    if (typeof document !== 'undefined' && document.hidden) return;
    this.ensureSfxBus();
    this.ensureBgmElements();
    if (!this.muted && this.desiredTrack) {
      this.syncBgmPlayback(false);
    }
  }

  private syncBgmPlayback(restartBattle: boolean) {
    if (typeof document !== 'undefined' && document.hidden) return;
    this.ensureBgmElements();
    const menu = this.menuAudio;
    const battle = this.battleAudio;
    if (!menu || !battle) return;

    const bgmEff = Math.max(0, Math.min(1, this.masterVolume * this.musicVolume));
    menu.volume = Math.max(0, Math.min(1, 0.34 * bgmEff));
    battle.volume = Math.max(0, Math.min(1, 0.36 * bgmEff));
    menu.muted = this.muted || bgmEff <= 0.001;
    battle.muted = this.muted || bgmEff <= 0.001;

    if (this.muted || bgmEff <= 0.001) {
      if (!menu.paused) menu.pause();
      if (!battle.paused) battle.pause();
      return;
    }

    if (this.desiredTrack === 'menu') {
      if (!battle.paused) {
        battle.pause();
        battle.currentTime = 0;
      }
      if (menu.paused) {
        menu.play().catch(() => {});
      }
    } else if (this.desiredTrack === 'battle') {
      if (!menu.paused) menu.pause();
      if (restartBattle) {
        battle.currentTime = 0;
      }
      if (battle.paused || restartBattle) {
        battle.play().catch(() => {});
      }
    }
  }

  playMenuMusic() {
    this.battleActive = false;
    this.desiredTrack = 'menu';
    this.syncBgmPlayback(false);
  }

  playBattleMusic() {
    this.battleActive = true;
    this.desiredTrack = 'battle';
    this.syncBgmPlayback(true);
  }

  markBattleEnded() {
    this.battleActive = false;
  }

  setMuted(nextMuted: boolean) {
    this.muted = nextMuted;
    this.syncBgmPlayback(false);
  }

  setAudioLevels(master: number, music: number, sfxVol: number, muted: boolean) {
    this.masterVolume = Math.max(0, Math.min(1, master));
    this.musicVolume = Math.max(0, Math.min(1, music));
    this.sfxVolume = Math.max(0, Math.min(1, sfxVol));
    this.muted = muted;
    if (this.ctx && this.masterGain) {
      const target = this.muted ? 0 : 1.15 * this.masterVolume * this.sfxVolume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.02);
    }
    this.syncBgmPlayback(false);
  }

  tone(
    f1: number,
    f2: number,
    dur: number,
    type: OscillatorType = 'triangle',
    gainVal = 0.22
  ) {
    if (this.muted || this.masterVolume * this.sfxVolume <= 0.001) return;
    this.ensureSfxBus();
    if (!this.ctx || !this.masterGain) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f1, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, f2), t + dur);
    gain.gain.setValueAtTime(gainVal, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + dur);
  }

  private ensureNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (this.noiseBuffer) return this.noiseBuffer;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * 0.45));
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    this.noiseBuffer = buf;
    return buf;
  }

  private noiseBurst(dur: number, gainVal: number, filterHz = 1200) {
    if (this.muted || this.masterVolume * this.sfxVolume <= 0.001) return;
    this.ensureSfxBus();
    if (!this.ctx || !this.masterGain) return;
    const buf = this.ensureNoiseBuffer();
    if (!buf) return;

    const t = this.ctx.currentTime;
    const clampedDur = Math.max(0.03, Math.min(0.42, dur));
    const src = this.ctx.createBufferSource();
    src.buffer = buf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(filterHz, t);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(gainVal, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + clampedDur);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(t, 0, clampedDur);
  }

  uiClick() {
    this.tone(540, 790, 0.05, 'sine', 0.14);
  }

  aimLock() {
    this.tone(680, 900, 0.035, 'sine', 0.1);
  }

  dash() {
    this.tone(260, 680, 0.13, 'triangle', 0.24);
    this.noiseBurst(0.11, 0.16, 1800);
  }

  cast(tp: TypeKey) {
    if (tp === 'electrico') {
      this.tone(1120, 260, 0.16, 'sawtooth', 0.28);
      this.tone(520, 180, 0.14, 'square', 0.18);
      this.noiseBurst(0.1, 0.18, 2800);
    } else if (tp === 'fuego') {
      this.tone(240, 72, 0.22, 'sawtooth', 0.30);
      this.noiseBurst(0.20, 0.24, 950);
    } else if (tp === 'agua' || tp === 'hielo') {
      this.tone(560, 200, 0.18, 'sine', 0.28);
      this.noiseBurst(0.15, 0.20, 1500);
    } else if (tp === 'lucha' || tp === 'roca' || tp === 'tierra' || tp === 'acero') {
      this.tone(310, 95, 0.17, 'sawtooth', 0.29);
      this.noiseBurst(0.12, 0.22, 1100);
    } else {
      this.tone(460, 145, 0.17, 'triangle', 0.27);
      this.tone(680, 290, 0.13, 'sine', 0.16);
    }
  }

  impact(heavy = false) {
    this.tone(heavy ? 120 : 195, 34, heavy ? 0.26 : 0.14, 'sawtooth', heavy ? 0.42 : 0.30);
    this.tone(heavy ? 85 : 140, 28, heavy ? 0.24 : 0.12, 'triangle', heavy ? 0.34 : 0.24);
    this.noiseBurst(heavy ? 0.16 : 0.09, heavy ? 0.28 : 0.18, heavy ? 1200 : 1600);
  }

  obstacleHit() {
    this.tone(160, 52, 0.14, 'square', 0.22);
    this.noiseBurst(0.08, 0.16, 800);
  }

  obstacleBreak() {
    this.tone(140, 38, 0.24, 'sawtooth', 0.34);
    this.tone(240, 65, 0.18, 'square', 0.24);
    this.noiseBurst(0.20, 0.28, 1200);
  }

  clash() {
    this.tone(920, 150, 0.21, 'square', 0.32);
    this.noiseBurst(0.12, 0.20, 2400);
  }

  ultimate() {
    this.tone(210, 920, 0.34, 'sawtooth', 0.36);
    this.noiseBurst(0.28, 0.24, 2000);
    setTimeout(() => this.tone(440, 1240, 0.26, 'triangle', 0.30), 80);
  }

  coinPurchase() {
    this.tone(784, 1046, 0.10, 'sine', 0.22);
    setTimeout(() => this.tone(1046, 1568, 0.15, 'triangle', 0.24), 75);
  }

  gachaSpin() {
    [440, 554, 659, 784].forEach((f, idx) => {
      setTimeout(() => this.tone(f, f * 1.05, 0.09, 'triangle', 0.18), idx * 90);
    });
  }

  gachaCharge() {
    this.tone(220, 540, 0.55, 'sawtooth', 0.16);
    [330, 415, 494, 587].forEach((f, idx) => {
      setTimeout(() => this.tone(f, f * 1.08, 0.08, 'sine', 0.18), idx * 125);
    });
  }

  gachaTease(hasPokemon: boolean) {
    if (hasPokemon) {
      this.tone(523, 1046, 0.28, 'triangle', 0.26);
      [659, 784, 987, 1318].forEach((f, idx) => {
        setTimeout(() => this.tone(f, f * 1.04, 0.16, 'sine', 0.24), 100 + idx * 120);
      });
    } else {
      [587, 698, 880].forEach((f, idx) => {
        setTimeout(() => this.tone(f, f * 1.02, 0.14, 'triangle', 0.20), idx * 120);
      });
    }
  }

  gachaPopOpen(hasPokemon: boolean) {
    this.tone(320, 960, 0.14, 'sine', 0.32);
    this.noiseBurst(0.16, 0.24, 2400);
    setTimeout(() => {
      this.tone(hasPokemon ? 1046 : 784, hasPokemon ? 1568 : 1175, 0.24, 'triangle', 0.28);
    }, 65);
  }

  gachaReveal(isPokemon: boolean) {
    const notes = isPokemon ? [523, 659, 784, 1046, 1318] : [587, 740, 880, 1175];
    notes.forEach((f, idx) => {
      setTimeout(() => this.tone(f, f * 1.03, 0.18, 'triangle', 0.24), idx * 80);
    });
  }

  victory() {
    [523, 659, 784, 1046].forEach((f, idx) => {
      setTimeout(() => this.tone(f, f * 1.02, 0.19, 'triangle', 0.25), idx * 100);
    });
  }
}

export const sfx = new SoundEngine();
