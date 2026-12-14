import Phaser from 'phaser';
import {
  FLOOR_Y_PX,
  SMALL_BILL_HEIGHT_PX,
  SMALL_BILL_VALUE,
  SMALL_BILL_WIDTH_PX,
} from '../shared/config/game';

export interface SmallBill extends Phaser.Physics.Arcade.Image {
  billValue: typeof SMALL_BILL_VALUE;
}

export function createSmallBill(scene: Phaser.Scene, x: number): SmallBill {
  const bill = scene.physics.add.image(x, -30, 'small-bill') as SmallBill;
  bill.setDisplaySize(SMALL_BILL_WIDTH_PX, SMALL_BILL_HEIGHT_PX);
  bill.setVelocityY(88 + Math.random() * 28);
  bill.setVelocityX(0);
  bill.setData('baseX', x);
  bill.billValue = SMALL_BILL_VALUE;
  return bill;
}

export function updateSmallBill(bill: SmallBill, elapsedMs: number): void {
  const baseX = bill.getData('baseX') as number;
  bill.x = baseX + Math.sin(elapsedMs / 260) * 24;
  bill.angle = Math.sin(elapsedMs / 230) * 7;
  if (bill.y > FLOOR_Y_PX - SMALL_BILL_HEIGHT_PX / 2) bill.destroy();
}
