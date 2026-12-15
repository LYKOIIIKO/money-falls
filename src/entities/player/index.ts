import Phaser from 'phaser';
import runSheetUrl from '@game/assets/player-run.png';
import { playerConfig } from '@game/entities/player/config';
import { addSmoothSquareFrames } from '@game/shared/assets/smoothTexture';

export { playerConfig } from '@game/entities/player/config';

const runTexture = 'player-run-frames';
const runSheet = 'player-run-sheet';
const runAnimation = 'player-run';

export interface PlayerKeys {
  left: Phaser.Input.Keyboard.Key;
  right: Phaser.Input.Keyboard.Key;
  leftAlt: Phaser.Input.Keyboard.Key;
  rightAlt: Phaser.Input.Keyboard.Key;
  jump: Phaser.Input.Keyboard.Key;
}

export interface PlayerActor {
  hitbox: Phaser.GameObjects.Zone;
  body: Phaser.Physics.Arcade.Body;
  sprite: Phaser.GameObjects.Sprite;
}

export function preloadPlayer(scene: Phaser.Scene): void {
  scene.load.image(runSheet, runSheetUrl);
}

export function createPlayer(scene: Phaser.Scene, floorYPx: number): PlayerActor {
  const { startXPx, bodyWidthPx, bodyHeightPx } = playerConfig;
  const hitbox = scene.add.zone(startXPx, floorYPx - bodyHeightPx / 2, bodyWidthPx, bodyHeightPx);
  scene.physics.add.existing(hitbox);
  const body = hitbox.body as Phaser.Physics.Arcade.Body;
  body.setCollideWorldBounds(true);
  body.setAllowGravity(true);
  addSmoothSquareFrames(scene, runSheet, runTexture, playerConfig.runFrameSizePx, playerTextureHeightPx);
  scene.anims.create({
    key: runAnimation,
    frames: scene.anims.generateFrameNumbers(runTexture),
    frameRate: playerConfig.runFramesPerSecond,
    repeat: -1,
  });
  const sprite = scene.add.sprite(startXPx, floorYPx, 'player-idle').setOrigin(0.5, 1).setDepth(2);
  fitPose(sprite);
  return { hitbox, body, sprite };
}

export const playerTextureHeightPx = playerConfig.poseHeightPx * playerConfig.textureScale;

export function resetPlayer(player: PlayerActor, floorYPx: number): void {
  const { startXPx, bodyHeightPx } = playerConfig;
  player.body.reset(startXPx, floorYPx - bodyHeightPx / 2);
  player.sprite.stop().setTexture('player-idle').setFlipX(false).setPosition(startXPx, floorYPx);
  fitPose(player.sprite);
}

export function updatePlayer(player: PlayerActor, keys: PlayerKeys): boolean {
  const { body, sprite } = player;
  const left = keys.left.isDown || keys.leftAlt.isDown;
  const right = keys.right.isDown || keys.rightAlt.isDown;
  const direction = Number(right) - Number(left);
  body.setVelocityX(direction * playerConfig.speedPxPerSecond);
  if (direction) sprite.setFlipX(direction < 0);

  const grounded = body.onFloor();
  const jumped = Phaser.Input.Keyboard.JustDown(keys.jump) && grounded;
  if (jumped) {
    const { jumpHeightPx, gravityPxPerSecondSquared } = playerConfig;
    body.setVelocityY(-Math.sqrt(2 * gravityPxPerSecondSquared * jumpHeightPx));
  }
  if (grounded && !jumped && direction) {
    sprite.play(runAnimation, true);
  } else {
    const texture = grounded && !jumped ? 'player-idle' : 'player-jump';
    if (sprite.texture.key !== texture) sprite.stop().setTexture(texture);
  }
  fitPose(sprite);
  sprite.setPosition(body.center.x, body.bottom);
  return jumped;
}

function fitPose(sprite: Phaser.GameObjects.Sprite): void {
  sprite.setScale(playerConfig.poseHeightPx / sprite.frame.realHeight);
}
