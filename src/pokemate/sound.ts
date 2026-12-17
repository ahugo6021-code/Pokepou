let audioCtx: AudioContext | null = null;
let bgmAudio: HTMLAudioElement | null = null;
let bgmListenersAttached = false;
let bgmEnabled = false;
let sfxEnabled = true;

const BGM_URL = '/assets/aistudio/51383504-pallet-town-pokemon-red-amp-blue-lofi-410591_4006ef02.mp3';
const BGM_LOW_VOLUME = 0.13;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctor) {
      audioCtx = new Ctor();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(
  freq: number,
  duration: number,
  type: OscillatorType = 'triangle',
  volume = 0.08,
  delay = 0,
  endFreq?: number
) {
  if (!sfxEnabled) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq !== undefined) {
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
  }
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(volume, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function ensureBgmAudio(): HTMLAudioElement | null {
  if (typeof window === 'undefined' || typeof Audio === 'undefined') return null;
  if (!bgmAudio) {
    bgmAudio = new Audio(BGM_URL);
    bgmAudio.loop = true;
    bgmAudio.preload = 'auto';
    bgmAudio.volume = BGM_LOW_VOLUME;
  }
  if (!bgmListenersAttached) {
    bgmListenersAttached = true;

    const tryUnlock = () => {
      if (bgmEnabled && sfxEnabled && !document.hidden) {
        startGentleMusic();
      }
    };

    const handleVisibility = () => {
      if (document.hidden) {
        stopGentleMusic();
      } else if (bgmEnabled && sfxEnabled) {
        startGentleMusic();
      }
    };

    const handleExit = () => {
      stopGentleMusic();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handleExit);
    window.addEventListener('beforeunload', handleExit);
    window.addEventListener('pointerdown', tryUnlock, { passive: true });
    window.addEventListener('keydown', tryUnlock, { passive: true });
  }
  return bgmAudio;
}

export function setSoundPrefs(sound: boolean, music: boolean) {
  sfxEnabled = sound;
  bgmEnabled = music && sound;
  if (bgmEnabled) {
    startGentleMusic();
  } else {
    stopGentleMusic();
  }
}

export function startGentleMusic() {
  if (typeof window === 'undefined' || !bgmEnabled || !sfxEnabled) return;
  if (typeof document !== 'undefined' && document.hidden) return;
  const audio = ensureBgmAudio();
  if (!audio) return;
  audio.volume = BGM_LOW_VOLUME;
  if (audio.paused) {
    audio.play().catch(() => {
      // Browser autoplay blocked until first user tap; pointerdown listener unlocks it smoothly.
    });
  }
}

export function stopGentleMusic() {
  if (bgmAudio && !bgmAudio.paused) {
    bgmAudio.pause();
  }
}

export type SfxName =
  | 'tap'
  | 'pet'
  | 'eat'
  | 'drink'
  | 'poop'
  | 'clean'
  | 'bubble'
  | 'bath'
  | 'coin'
  | 'sleep'
  | 'chat'
  | 'combo'
  | 'win'
  | 'miss'
  | 'fail'
  | 'jump'
  | 'berry'
  | 'levelup'
  | 'heal'
  | 'evolve'
  | 'visitor';

export function playSfx(name: SfxName) {
  if (!sfxEnabled) return;
  switch (name) {
    case 'tap':
      tone(520, 0.07, 'triangle', 0.06, 0, 660);
      break;
    case 'pet':
      tone(587, 0.1, 'sine', 0.07, 0, 740);
      tone(880, 0.14, 'sine', 0.06, 0.07, 987);
      break;
    case 'eat':
      tone(320, 0.07, 'square', 0.04, 0, 220);
      tone(380, 0.07, 'square', 0.04, 0.09, 250);
      tone(520, 0.11, 'triangle', 0.06, 0.18, 660);
      break;
    case 'drink':
      tone(440, 0.09, 'sine', 0.06, 0, 680);
      tone(540, 0.09, 'sine', 0.06, 0.08, 820);
      tone(660, 0.12, 'sine', 0.05, 0.16, 940);
      break;
    case 'poop':
      tone(210, 0.15, 'sawtooth', 0.04, 0, 110);
      tone(150, 0.12, 'triangle', 0.05, 0.1, 95);
      break;
    case 'clean':
      tone(523, 0.08, 'triangle', 0.06, 0);
      tone(659, 0.08, 'triangle', 0.06, 0.06);
      tone(1046, 0.16, 'sine', 0.07, 0.12);
      break;
    case 'bubble':
      tone(480 + Math.random() * 240, 0.08, 'sine', 0.06, 0, 920);
      break;
    case 'bath':
      tone(420, 0.1, 'sine', 0.05, 0, 620);
      tone(620, 0.12, 'sine', 0.05, 0.08, 880);
      tone(880, 0.18, 'triangle', 0.06, 0.16, 1120);
      break;
    case 'coin':
      tone(987, 0.08, 'square', 0.045, 0);
      tone(1318, 0.16, 'square', 0.045, 0.06);
      break;
    case 'jump':
      tone(310, 0.11, 'triangle', 0.07, 0, 660);
      tone(540, 0.07, 'sine', 0.045, 0.05, 820);
      break;
    case 'berry':
      tone(660, 0.07, 'sine', 0.07, 0, 920);
      tone(990, 0.1, 'triangle', 0.06, 0.05, 1320);
      break;
    case 'sleep':
      tone(523, 0.2, 'sine', 0.05, 0, 440);
      tone(392, 0.26, 'sine', 0.05, 0.16, 330);
      break;
    case 'chat':
      tone(640, 0.08, 'sine', 0.05, 0, 780);
      tone(780, 0.09, 'sine', 0.045, 0.06, 860);
      break;
    case 'combo':
      tone(660, 0.07, 'triangle', 0.06, 0, 880);
      tone(880, 0.1, 'triangle', 0.06, 0.06, 1174);
      break;
    case 'win':
      tone(523, 0.1, 'triangle', 0.07, 0);
      tone(659, 0.1, 'triangle', 0.07, 0.09);
      tone(784, 0.1, 'triangle', 0.07, 0.18);
      tone(1046, 0.28, 'triangle', 0.08, 0.27);
      break;
    case 'levelup':
      [523, 659, 784, 1046, 1318].forEach((n, i) => {
        tone(n, 0.12, 'triangle', 0.075, i * 0.065);
      });
      tone(1568, 0.25, 'sine', 0.07, 0.34);
      break;
    case 'heal':
      tone(523, 0.11, 'sine', 0.07, 0, 659);
      tone(659, 0.12, 'sine', 0.07, 0.09, 880);
      tone(880, 0.2, 'triangle', 0.07, 0.18, 1174);
      break;
    case 'miss':
      tone(240, 0.14, 'sawtooth', 0.045, 0, 150);
      break;
    case 'fail':
      tone(290, 0.12, 'sawtooth', 0.05, 0, 200);
      tone(190, 0.2, 'sawtooth', 0.05, 0.11, 115);
      break;
    case 'evolve':
      [523, 587, 659, 784, 880, 1046, 1318].forEach((n, i) => {
        tone(n, 0.15, 'triangle', 0.07, i * 0.09);
      });
      break;
    case 'visitor':
      tone(587, 0.09, 'sine', 0.06, 0);
      tone(784, 0.09, 'sine', 0.06, 0.08);
      tone(987, 0.18, 'sine', 0.06, 0.16);
      break;
  }
}

export function speakSpanish(text: string, enabled: boolean, rate = 1.04) {
  if (!enabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text.replace(/[*_~`]/g, ''));
    utter.lang = 'es-ES';
    utter.rate = Math.max(0.75, Math.min(1.35, rate));
    utter.pitch = 1.12;
    const voices = window.speechSynthesis.getVoices();
    const esVoice = voices.find((v) => v.lang.toLowerCase().startsWith('es'));
    if (esVoice) utter.voice = esVoice;
    window.speechSynthesis.speak(utter);
  } catch {
    // Ignore browser TTS errors gracefully
  }
}
