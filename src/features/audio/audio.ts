import musicUrl from '../../assets/music/ELLA, ХОЛОД - SUPERFRESH.mp3';
import {
  CATCH_EFFECT_DURATION_SECONDS,
  EFFECT_VOLUME,
  JUMP_EFFECT_DURATION_SECONDS,
  MUSIC_DEFAULT_VOLUME,
} from '../../shared/config/audio';

export interface GameAudio {
  startMusic(): void;
  setMusicVolume(volume: number): void;
  getMusicVolume(): number;
  setMusicMuted(muted: boolean): void;
  isMusicMuted(): boolean;
  playJump(): void;
  playCatch(): void;
  pause(): void;
  resume(): void;
}

type EffectName = 'jump' | 'catch';
type AudioContextConstructor = new () => AudioContext;

interface AudioWindow {
  AudioContext?: AudioContextConstructor;
  webkitAudioContext?: AudioContextConstructor;
}

interface EffectSettings {
  startFrequencyHz: number;
  endFrequencyHz: number;
  durationSeconds: number;
}

const EFFECT_SETTINGS: Record<EffectName, EffectSettings> = {
  jump: {
    startFrequencyHz: 360,
    endFrequencyHz: 660,
    durationSeconds: JUMP_EFFECT_DURATION_SECONDS,
  },
  catch: {
    startFrequencyHz: 720,
    endFrequencyHz: 1_140,
    durationSeconds: CATCH_EFFECT_DURATION_SECONDS,
  },
};

function clampVolume(volume: number): number {
  return Math.min(1, Math.max(0, volume));
}

function createAudioContext(): AudioContext | undefined {
  const browserWindow = globalThis as unknown as AudioWindow;
  const Context = browserWindow.AudioContext ?? browserWindow.webkitAudioContext;
  return Context ? new Context() : undefined;
}

class BrowserAudio implements GameAudio {
  private readonly music: HTMLAudioElement;
  private musicVolume = MUSIC_DEFAULT_VOLUME;
  private musicMuted = false;
  private effectContext?: AudioContext;

  constructor() {
    this.music = new Audio(musicUrl);
    this.music.loop = true;
    this.music.preload = 'auto';
    this.music.volume = this.musicVolume;
  }

  startMusic(): void {
    if (!this.music.paused) return;
    void this.music.play().catch(() => undefined);
  }

  setMusicVolume(volume: number): void {
    this.musicVolume = clampVolume(volume);
    this.applyMusicVolume();
  }

  getMusicVolume(): number {
    return this.musicVolume;
  }

  setMusicMuted(muted: boolean): void {
    this.musicMuted = muted;
    this.applyMusicVolume();
  }

  isMusicMuted(): boolean {
    return this.musicMuted;
  }

  playJump(): void {
    this.playEffect('jump');
  }

  playCatch(): void {
    this.playEffect('catch');
  }

  pause(): void {
    this.music.pause();
    if (this.effectContext?.state === 'running') void this.effectContext.suspend();
  }

  resume(): void {
    this.startMusic();
    if (this.effectContext?.state === 'suspended') void this.effectContext.resume();
  }

  private applyMusicVolume(): void {
    this.music.volume = this.musicMuted ? 0 : this.musicVolume;
  }

  private playEffect(name: EffectName): void {
    const context = this.effectContext ??= createAudioContext();
    if (!context) return;
    if (context.state === 'suspended') void context.resume();

    const settings = EFFECT_SETTINGS[name];
    const now = context.currentTime;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = name === 'jump' ? 'triangle' : 'sine';
    oscillator.frequency.setValueAtTime(settings.startFrequencyHz, now);
    oscillator.frequency.exponentialRampToValueAtTime(settings.endFrequencyHz, now + settings.durationSeconds);
    gain.gain.setValueAtTime(EFFECT_VOLUME, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + settings.durationSeconds);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(now);
    oscillator.stop(now + settings.durationSeconds);
  }
}

let gameAudio: GameAudio | undefined;

export function getGameAudio(): GameAudio {
  gameAudio ??= new BrowserAudio();
  return gameAudio;
}
