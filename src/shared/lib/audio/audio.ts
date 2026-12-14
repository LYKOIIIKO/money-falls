import Phaser from 'phaser';
import musicUrl from '../../../assets/music/ELLA, ХОЛОД - SUPERFRESH.mp3';
import {
  CATCH_EFFECT_DURATION_SECONDS,
  CATCH_END_FREQUENCY_HZ,
  CATCH_START_FREQUENCY_HZ,
  EFFECT_VOLUME,
  JUMP_EFFECT_DURATION_SECONDS,
  JUMP_END_FREQUENCY_HZ,
  JUMP_START_FREQUENCY_HZ,
  MUSIC_DEFAULT_VOLUME,
} from '../../config/audio';

const MUSIC_KEY = 'superfresh-music';
const JUMP_KEY = 'jump-effect';
const CATCH_KEY = 'catch-effect';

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

interface EffectSettings {
  startFrequencyHz: number;
  endFrequencyHz: number;
  durationSeconds: number;
}

const EFFECT_SETTINGS: Record<'jump' | 'catch', EffectSettings> = {
  jump: { startFrequencyHz: JUMP_START_FREQUENCY_HZ, endFrequencyHz: JUMP_END_FREQUENCY_HZ, durationSeconds: JUMP_EFFECT_DURATION_SECONDS },
  catch: { startFrequencyHz: CATCH_START_FREQUENCY_HZ, endFrequencyHz: CATCH_END_FREQUENCY_HZ, durationSeconds: CATCH_EFFECT_DURATION_SECONDS },
};

function clampVolume(volume: number): number { return Math.min(1, Math.max(0, volume)); }

function createEffectWav(settings: EffectSettings, waveform: 'triangle' | 'sine'): string {
  const sampleRate = 22_050;
  const sampleCount = Math.ceil(settings.durationSeconds * sampleRate);
  const bytes = new Uint8Array(44 + sampleCount * 2);
  const view = new DataView(bytes.buffer);
  const writeText = (offset: number, value: string): void => {
    [...value].forEach((character, index) => view.setUint8(offset + index, character.charCodeAt(0)));
  };
  writeText(0, 'RIFF');
  view.setUint32(4, 36 + sampleCount * 2, true);
  writeText(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, 'data');
  view.setUint32(40, sampleCount * 2, true);
  let phase = 0;
  for (let index = 0; index < sampleCount; index += 1) {
    const progress = index / sampleCount;
    const frequency = settings.startFrequencyHz + (settings.endFrequencyHz - settings.startFrequencyHz) * progress;
    phase += (Math.PI * 2 * frequency) / sampleRate;
    const wave = waveform === 'triangle' ? 2 * Math.abs(2 * ((phase / (Math.PI * 2)) % 1) - 1) - 1 : Math.sin(phase);
    view.setInt16(44 + index * 2, wave * (1 - progress) * EFFECT_VOLUME * 0x7fff, true);
  }
  let binary = '';
  bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
  return `data:audio/wav;base64,${btoa(binary)}`;
}

export function preloadGameAudio(scene: Phaser.Scene): void {
  scene.load.audio(MUSIC_KEY, musicUrl);
  scene.load.audio(JUMP_KEY, createEffectWav(EFFECT_SETTINGS.jump, 'triangle'));
  scene.load.audio(CATCH_KEY, createEffectWav(EFFECT_SETTINGS.catch, 'sine'));
}

class PhaserGameAudio implements GameAudio {
  private manager?: Phaser.Sound.BaseSoundManager;
  private music?: Phaser.Sound.BaseSound;
  private musicVolume = MUSIC_DEFAULT_VOLUME;
  private musicMuted = false;

  private adjustableMusic(): Phaser.Sound.BaseSound & { setVolume(value: number): void; setMute(value: boolean): void } | undefined {
    return this.music as (Phaser.Sound.BaseSound & { setVolume(value: number): void; setMute(value: boolean): void }) | undefined;
  }

  attach(manager: Phaser.Sound.BaseSoundManager): void {
    this.manager = manager;
    manager.pauseOnBlur = false;
    this.music ??= manager.add(MUSIC_KEY, {
      loop: true,
      volume: this.musicVolume,
      mute: this.musicMuted,
    });
  }

  startMusic(): void {
    if (!this.music || this.music.isPlaying) return;
    if (this.music.isPaused) this.music.resume();
    else this.music.play({ loop: true, volume: this.musicVolume, mute: this.musicMuted });
  }

  setMusicVolume(volume: number): void {
    this.musicVolume = clampVolume(volume);
    this.adjustableMusic()?.setVolume(this.musicVolume);
  }

  getMusicVolume(): number { return this.musicVolume; }
  setMusicMuted(muted: boolean): void { this.musicMuted = muted; this.adjustableMusic()?.setMute(muted); }
  isMusicMuted(): boolean { return this.musicMuted; }
  playJump(): void { this.playEffect(JUMP_KEY); }
  playCatch(): void { this.playEffect(CATCH_KEY); }
  pause(): void { this.music?.pause(); }
  resume(): void { this.startMusic(); }
  private playEffect(key: string): void { this.manager?.play(key, { volume: EFFECT_VOLUME }); }
}

let gameAudio: PhaserGameAudio | undefined;

export function getGameAudio(): GameAudio {
  gameAudio ??= new PhaserGameAudio();
  return gameAudio;
}

export function attachGameAudio(scene: Phaser.Scene): GameAudio {
  gameAudio ??= new PhaserGameAudio();
  gameAudio.attach(scene.sound);
  return gameAudio;
}
