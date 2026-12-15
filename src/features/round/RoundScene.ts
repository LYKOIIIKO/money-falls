import Phaser from 'phaser';
import courtyardUrl from '@game/assets/courtyard.png';
import characterSheetUrl from '@game/assets/character-and-banknotes.png';
import { createBill, updateBill, type Bill } from '@game/entities/banknote';
import { createPlayer, playerConfig, playerTextureHeightPx, preloadPlayer, resetPlayer, updatePlayer, type PlayerActor, type PlayerKeys } from '@game/entities/player';
import {
  FLOOR_Y_PX,
  GAME_HEIGHT_PX,
  GAME_WIDTH_PX,
} from '@game/shared/config/game';
import { addTransparentCrop } from '@game/shared/assets/cropTexture';
import { attachGameAudio, preloadGameAudio, type GameAudio } from '@game/shared/lib/audio/audio';
import { roundEvents } from '@game/features/round/roundEvents';
import { advanceRound, collectBill, createRoundState, pauseRound, resumeRound, startRound, type RoundState } from '@game/features/round/roundState';
import { ROUND_SPAWN_SCHEDULE } from '@game/features/round/roundSchedule';
import { createPlayerKeys } from '@game/features/round/input';

const SMALL_BILL_CROP = { x: 720, y: 635, width: 240, height: 180 };
const MEDIUM_BILL_CROP = { x: 965, y: 590, width: 350, height: 220 };
const LARGE_BILL_CROP = { x: 1_285, y: 535, width: 455, height: 300 };
const PLAYER_IDLE_CROP = { x: 0, y: 0, width: 360, height: 870 };
const PLAYER_JUMP_CROP = { x: 375, y: 0, width: 402, height: 808 };

export class RoundScene extends Phaser.Scene {
  private player!: PlayerActor;
  private keys!: PlayerKeys;
  private bills!: Phaser.Physics.Arcade.Group;
  private state: RoundState = createRoundState();
  private active = false;
  private elapsedMs = 0;
  private audio!: GameAudio;
  private spawnIndex = 0;

  constructor() { super('RoundScene'); }

  preload(): void {
    this.load.image('courtyard', courtyardUrl);
    this.load.image('character-sheet', characterSheetUrl);
    preloadPlayer(this);
    preloadGameAudio(this);
  }

  create(): void {
    this.audio = attachGameAudio(this);
    this.add.image(0, 0, 'courtyard').setOrigin(0, 0).setDisplaySize(GAME_WIDTH_PX, GAME_HEIGHT_PX);
    addTransparentCrop(this, 'character-sheet', 'player-idle', PLAYER_IDLE_CROP, {
      backgroundSeed: { x: 170, y: 800 },
      textureHeightPx: playerTextureHeightPx,
    });
    addTransparentCrop(this, 'character-sheet', 'player-jump', PLAYER_JUMP_CROP, {
      clear: { x: 340, y: 630, width: 62, height: 178 },
      textureHeightPx: playerTextureHeightPx,
    });
    addTransparentCrop(this, 'character-sheet', 'small-bill', SMALL_BILL_CROP);
    addTransparentCrop(this, 'character-sheet', 'medium-bill', MEDIUM_BILL_CROP);
    addTransparentCrop(this, 'character-sheet', 'large-bill', LARGE_BILL_CROP);
    this.physics.world.setBounds(playerConfig.worldInsetPx, 0, GAME_WIDTH_PX - playerConfig.worldInsetPx * 2, FLOOR_Y_PX);
    this.player = createPlayer(this, FLOOR_Y_PX);
    this.keys = createPlayerKeys(this);
    this.bills = this.physics.add.group({ allowGravity: false });
    this.physics.add.overlap(this.player.hitbox, this.bills, (_player, contactedBill) => {
      if (contactedBill instanceof Phaser.Physics.Arcade.Sprite && 'billValue' in contactedBill) {
        this.collectBill(contactedBill);
      }
    });
    roundEvents.on('start', () => this.beginRound());
    roundEvents.on('pause', () => this.pauseActiveRound());
    roundEvents.on('resume', () => this.resumePausedRound());
    roundEvents.emit('ready', undefined);
  }

  update(_time: number, delta: number): void {
    if (!this.active) return;
    const previousElapsedMs = this.state.elapsedMs;
    this.state = advanceRound(this.state, delta);
    this.elapsedMs = this.state.elapsedMs;
    this.spawnDueBills(previousElapsedMs);
    if (updatePlayer(this.player, this.keys)) this.audio.playJump();
    this.bills.getChildren().forEach((child) => updateBill(child as Bill, this.elapsedMs));
    roundEvents.emit('tick', this.state);
    if (this.state.status === 'finished') this.finishRound();
  }

  private beginRound(): void {
    this.active = true;
    this.elapsedMs = 0;
    this.state = startRound();
    this.spawnIndex = 0;
    this.physics.world.resume();
    this.player.sprite.anims.resume();
    resetPlayer(this.player, FLOOR_Y_PX);
    this.bills.clear(true, true);
    this.spawnDueBills(-1);
    roundEvents.emit('tick', this.state);
  }

  private pauseActiveRound(): void {
    if (!this.active || this.state.status !== 'playing') return;
    this.active = false;
    this.state = pauseRound(this.state);
    this.player.sprite.anims.pause();
    this.input.keyboard?.resetKeys();
    this.physics.world.pause();
    this.audio.pause();
    roundEvents.emit('paused', this.state);
  }

  private resumePausedRound(): void {
    if (this.state.status !== 'paused') return;
    this.state = resumeRound(this.state);
    this.active = true;
    this.physics.world.resume();
    this.player.sprite.anims.resume();
    this.audio.resume();
    roundEvents.emit('tick', this.state);
  }

  private spawnDueBills(previousElapsedMs: number): void {
    while (this.spawnIndex < ROUND_SPAWN_SCHEDULE.length) {
      const spawn = ROUND_SPAWN_SCHEDULE[this.spawnIndex];
      if (spawn.elapsedMs > this.state.elapsedMs) break;
      if (spawn.elapsedMs > previousElapsedMs) createBill(this.bills, spawn.x, spawn.kind, spawn.elapsedMs);
      this.spawnIndex += 1;
    }
  }

  private collectBill(bill: Phaser.Physics.Arcade.Sprite & Record<'billValue', unknown>): void {
    if (!bill.active || !this.active) return;
    const points = bill.billValue;
    if (typeof points !== 'number') return;
    bill.destroy();
    this.audio.playCatch();
    this.state = collectBill(this.state, points);
    roundEvents.emit('score', this.state);
  }

  private finishRound(): void {
    this.active = false;
    this.player.sprite.anims.pause();
    this.bills.clear(true, true);
    roundEvents.emit('finished', this.state);
  }
}
