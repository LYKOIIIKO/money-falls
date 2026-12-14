import Phaser from 'phaser';
import courtyardUrl from '../../assets/courtyard.png';
import characterSheetUrl from '../../assets/character-and-banknotes.png';
import { createBill, updateBill, type Bill } from '../../entities/banknote';
import { createPlayer, preloadPlayer, resetPlayer, updatePlayer, type PlayerActor, type PlayerKeys } from '../../entities/player';
import {
  FLOOR_Y_PX,
  GAME_HEIGHT_PX,
  GAME_WIDTH_PX,
} from '../../shared/config/game';
import { addTransparentCrop } from '../../shared/assets/cropTexture';
import { getGameAudio, type GameAudio } from '../audio/audio';
import { roundEvents } from './roundEvents';
import { advanceRound, collectBill, createRoundState, pauseRound, resumeRound, startRound, type RoundState } from './roundState';
import { ROUND_SPAWN_SCHEDULE, type BillSpawn } from './roundSchedule';

const SMALL_BILL_CROP = { x: 720, y: 635, width: 270, height: 180 };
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
  }

  create(): void {
    this.audio = getGameAudio();
    this.add.image(0, 0, 'courtyard').setOrigin(0, 0).setDisplaySize(GAME_WIDTH_PX, GAME_HEIGHT_PX);
    addTransparentCrop(this, 'character-sheet', 'player-idle', PLAYER_IDLE_CROP, {
      backgroundSeed: { x: 170, y: 800 },
    });
    addTransparentCrop(this, 'character-sheet', 'player-jump', PLAYER_JUMP_CROP, {
      clear: { x: 340, y: 630, width: 62, height: 178 },
    });
    addTransparentCrop(this, 'character-sheet', 'small-bill', SMALL_BILL_CROP);
    addTransparentCrop(this, 'character-sheet', 'medium-bill', MEDIUM_BILL_CROP);
    addTransparentCrop(this, 'character-sheet', 'large-bill', LARGE_BILL_CROP);
    this.physics.world.setBounds(0, 0, GAME_WIDTH_PX, FLOOR_Y_PX);
    this.player = createPlayer(this, FLOOR_Y_PX);
    this.keys = this.createKeys();
    this.bills = this.physics.add.group({ allowGravity: false });
    this.physics.add.overlap(this.player.hitbox, this.bills, this.collectBill, undefined, this);
    roundEvents.on('start', () => this.beginRound());
    roundEvents.on('retry', () => this.beginRound());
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

  private createKeys(): PlayerKeys {
    const keyboard = this.input.keyboard!;
    const cursorKeys = keyboard.createCursorKeys();
    const extraKeys = keyboard.addKeys('A,D,SPACE') as Record<string, Phaser.Input.Keyboard.Key>;
    return { left: cursorKeys.left, right: cursorKeys.right, leftAlt: extraKeys.A, rightAlt: extraKeys.D, jump: extraKeys.SPACE };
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
    this.player.body.setVelocity(0, 0);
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
      if (spawn.elapsedMs > previousElapsedMs) this.bills.add(this.createScheduledBill(spawn));
      this.spawnIndex += 1;
    }
  }

  private createScheduledBill(spawn: BillSpawn): Bill {
    return createBill(this, spawn.x, spawn.kind, spawn.elapsedMs);
  }

  private collectBill(...objects: unknown[]): void {
    const bill = objects[1] as Bill;
    if (!bill.active || !this.active) return;
    bill.destroy();
    this.audio.playCatch();
    this.state = collectBill(this.state, bill.billValue);
    roundEvents.emit('score', this.state);
  }

  private finishRound(): void {
    this.active = false;
    this.bills.clear(true, true);
    roundEvents.emit('finished', this.state);
  }
}
