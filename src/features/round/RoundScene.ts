import Phaser from 'phaser';
import courtyardUrl from '../../assets/courtyard.png';
import characterSheetUrl from '../../assets/character-and-banknotes.png';
import { createBill, updateBill, type Bill } from '../../entities/banknote';
import { createPlayer, updatePlayer, type PlayerKeys } from '../../entities/player';
import {
  FLOOR_Y_PX,
  GAME_HEIGHT_PX,
  GAME_WIDTH_PX,
} from '../../shared/config/game';
import { addTransparentCrop } from '../../shared/assets/cropTexture';
import { roundEvents } from './roundEvents';
import { advanceRound, collectBill, createRoundState, startRound, type RoundState } from './roundState';
import { ROUND_SPAWN_SCHEDULE, type BillSpawn } from './roundSchedule';

const SMALL_BILL_CROP = { x: 720, y: 635, width: 270, height: 180 };
const MEDIUM_BILL_CROP = { x: 965, y: 590, width: 350, height: 220 };
const LARGE_BILL_CROP = { x: 1_285, y: 535, width: 455, height: 300 };
const PLAYER_IDLE_CROP = { x: 0, y: 0, width: 360, height: 870 };
const PLAYER_JUMP_CROP = { x: 360, y: 0, width: 430, height: 830 };

export class RoundScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private keys!: PlayerKeys;
  private bills!: Phaser.Physics.Arcade.Group;
  private state: RoundState = createRoundState();
  private active = false;
  private elapsedMs = 0;
  private spawnIndex = 0;

  constructor() { super('RoundScene'); }

  preload(): void {
    this.load.image('courtyard', courtyardUrl);
    this.load.image('character-sheet', characterSheetUrl);
  }

  create(): void {
    this.add.image(0, 0, 'courtyard').setOrigin(0, 0).setDisplaySize(GAME_WIDTH_PX, GAME_HEIGHT_PX);
    addTransparentCrop(this, 'character-sheet', 'player-idle', PLAYER_IDLE_CROP);
    addTransparentCrop(this, 'character-sheet', 'player-jump', PLAYER_JUMP_CROP);
    addTransparentCrop(this, 'character-sheet', 'small-bill', SMALL_BILL_CROP);
    addTransparentCrop(this, 'character-sheet', 'medium-bill', MEDIUM_BILL_CROP);
    addTransparentCrop(this, 'character-sheet', 'large-bill', LARGE_BILL_CROP);
    this.physics.world.setBounds(0, 0, GAME_WIDTH_PX, FLOOR_Y_PX);
    this.player = createPlayer(this);
    this.keys = this.createKeys();
    this.bills = this.physics.add.group();
    this.physics.add.overlap(this.player, this.bills, this.collectBill, undefined, this);
    roundEvents.on('start', () => this.beginRound());
    roundEvents.on('retry', () => this.beginRound());
  }

  update(_time: number, delta: number): void {
    if (!this.active) return;
    const previousElapsedMs = this.state.elapsedMs;
    this.state = advanceRound(this.state, delta);
    this.elapsedMs = this.state.elapsedMs;
    this.spawnDueBills(previousElapsedMs);
    updatePlayer(this.player, this.keys);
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
    this.player.setPosition(170, FLOOR_Y_PX - 78).setVelocity(0, 0).setTexture('player-idle');
    this.bills.clear(true, true);
    this.spawnDueBills(-1);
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
    this.state = collectBill(this.state, bill.billValue);
    roundEvents.emit('score', this.state);
  }

  private finishRound(): void {
    this.active = false;
    this.bills.clear(true, true);
    roundEvents.emit('finished', this.state);
  }
}
