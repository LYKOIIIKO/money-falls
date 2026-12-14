import Phaser from 'phaser';
import {
  FLOOR_Y_PX,
  PLAYER_JUMP_VELOCITY_PX_PER_SECOND,
  PLAYER_SPEED_PX_PER_SECOND,
} from '../shared/config/game';

export interface PlayerKeys {
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  leftAlt: Phaser.Input.Keyboard.Key;
  rightAlt: Phaser.Input.Keyboard.Key;
  jump: Phaser.Input.Keyboard.Key;
}

export function createPlayer(scene: Phaser.Scene): Phaser.Physics.Arcade.Sprite {
  const player = scene.physics.add.sprite(170, FLOOR_Y_PX - 78, 'player-idle');
  player.setDisplaySize(95, 164);
  player.setCollideWorldBounds(true);
  player.setBounce(0);
  player.body.setSize(70, 150).setOffset(14, 8);
  return player;
}

export function updatePlayer(player: Phaser.Physics.Arcade.Sprite, keys: PlayerKeys): void {
  const movingLeft = keys.left.isDown || keys.leftAlt.isDown;
  const movingRight = keys.right.isDown || keys.rightAlt.isDown;
  if (movingLeft === movingRight) player.setVelocityX(0);
  else player.setVelocityX(movingLeft ? -PLAYER_SPEED_PX_PER_SECOND : PLAYER_SPEED_PX_PER_SECOND);

  const body = player.body as Phaser.Physics.Arcade.Body;
  const onFloor = body.blocked.down || body.touching.down;
  if (Phaser.Input.Keyboard.JustDown(keys.jump) && onFloor) {
    player.setVelocityY(PLAYER_JUMP_VELOCITY_PX_PER_SECOND);
    player.setTexture('player-jump');
  }
  if (onFloor && Math.abs(body.velocity.y) < 5) player.setTexture('player-idle');
  if (movingLeft) player.setFlipX(true);
  if (movingRight) player.setFlipX(false);
}
