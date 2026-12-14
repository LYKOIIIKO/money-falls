import Phaser from 'phaser';
import { FLOOR_Y_PX } from '../shared/config/game';
import {
  BILL_CONFIG,
  BILL_SWAY_AMPLITUDE_PX,
  BILL_SWAY_PERIOD_MS,
  BILL_TILT_DEGREES,
  type BillKind,
} from '../shared/config/banknote';

export interface Bill extends Phaser.Physics.Arcade.Image {
  billKind: BillKind;
  billValue: number;
}

export function createBill(scene: Phaser.Scene, x: number, kind: BillKind, spawnedAtMs: number): Bill {
  const config = BILL_CONFIG[kind];
  const bill = scene.physics.add.image(x, -config.heightPx / 2, config.textureKey) as Bill;
  bill.setDisplaySize(config.widthPx, config.heightPx);
  (bill.body as Phaser.Physics.Arcade.Body).allowGravity = false;
  bill.setVelocityY(config.fallSpeedPxPerSecond);
  bill.setVelocityX(0);
  bill.setData('baseX', x);
  bill.setData('spawnedAtMs', spawnedAtMs);
  bill.billKind = kind;
  bill.billValue = config.value;
  return bill;
}

export function updateBill(bill: Bill, elapsedMs: number): void {
  const baseX = bill.getData('baseX') as number;
  const spawnedAtMs = bill.getData('spawnedAtMs') as number;
  const billAgeMs = elapsedMs - spawnedAtMs;
  bill.x = baseX + Math.sin((billAgeMs / BILL_SWAY_PERIOD_MS) * Math.PI * 2) * BILL_SWAY_AMPLITUDE_PX;
  bill.angle = Math.sin((billAgeMs / BILL_SWAY_PERIOD_MS) * Math.PI * 2) * BILL_TILT_DEGREES;
  if (bill.y > FLOOR_Y_PX - bill.displayHeight / 2) bill.destroy();
}
