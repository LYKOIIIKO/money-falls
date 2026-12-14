import Phaser from 'phaser';
import courtyardUrl from '../../assets/courtyard.png';
import characterSheetUrl from '../../assets/character-and-banknotes.png';
import { createSmallBill, updateSmallBill, type SmallBill } from '../../entities/banknote';
import { createPlayer, updatePlayer, type PlayerKeys } from '../../entities/player';
import {
  FLOOR_Y_PX,
  GAME_HEIGHT_PX,
  GAME_WIDTH_PX,
  ROUND_DURATION_MS,
  SPAWN_INTERVAL_MS,
  WORLD_GRAVITY_PX_PER_SECOND,
} from '../../shared/config/game';
import { addTransparentCrop } from '../../shared/assets/cropTexture';
import { getGameAudio, type GameAudio } from '../audio/audio';
import { roundEvents } from './roundEvents';
import { advanceRound, collectBill, createRoundState, startRound, type RoundState } from './roundState';

const SMALL_BILL_CROP = { x: 735, y: 645, width: 205, height: 145 };
const PLAYER_IDLE_CROP = { x: 0, y: 0, width: 360, height: 870 };
const PLAYER_JUMP_CROP = { x: 360, y: 0, width: 430, height: 830 };

export class RoundScene extends Phaser.Scene {
  private player!: Phaser.Physics.Arcade.Sprite;
  private keys!: PlayerKeys;
  private bills!: Phaser.Physics.Arcade.Group;
  private state: RoundState = createRoundState();
  private active = false;
  private elapsedMs = 0;
  private spawnTimer?: Phaser.Time.TimerEvent;
  private audio!: GameAudio;

  constructor() { super('RoundScene'); }

  preload(): void {
    this.load.image('courtyard', courtyardUrl);
    this.load.image('character-sheet', characterSheetUrl);
  }

  create(): void {
    this.audio = getGameAudio();
    this.add.image(0, 0, 'courtyard').setOrigin(0, 0).setDisplaySize(GAME_WIDTH_PX, GAME_HEIGHT_PX);
    addTransparentCrop(this, 'character-sheet', 'player-idle', PLAYER_IDLE_CROP);
    addTransparentCrop(this, 'character-sheet', 'player-jump', PLAYER_JUMP_CROP);
    addTransparentCrop(this, 'character-sheet', 'small-bill', SMALL_BILL_CROP);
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
    this.elapsedMs += delta;
    this.state = advanceRound(this.state, delta);
    if (updatePlayer(this.player, this.keys)) this.audio.playJump();
    this.bills.getChildren().forEach((child) => updateSmallBill(child as SmallBill, this.elapsedMs));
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
    this.player.setPosition(170, FLOOR_Y_PX - 78).setVelocity(0, 0).setTexture('player-idle');
    this.bills.clear(true, true);
    this.spawnTimer?.remove(false);
    this.spawnTimer = this.time.addEvent({ delay: SPAWN_INTERVAL_MS, loop: true, callback: this.spawnBill, callbackScope: this });
    this.spawnBill();
    roundEvents.emit('tick', this.state);
  }

  private spawnBill(): void {
    if (!this.active) return;
    const x = 90 + ((Math.floor(this.elapsedMs / SPAWN_INTERVAL_MS) * 173) % 900);
    this.bills.add(createSmallBill(this, x));
  }

  private collectBill(...objects: unknown[]): void {
    const bill = objects[1] as SmallBill;
    if (!bill.active || !this.active) return;
    bill.destroy();
    this.audio.playCatch();
    this.state = collectBill(this.state, bill.billValue);
    roundEvents.emit('score', this.state);
  }

  private finishRound(): void {
    this.active = false;
    this.spawnTimer?.remove(false);
    this.bills.clear(true, true);
    roundEvents.emit('finished', this.state);
  }
}
