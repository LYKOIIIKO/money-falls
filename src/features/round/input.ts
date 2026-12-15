import Phaser from 'phaser';
import type { PlayerKeys } from '@game/entities/player';

export function createPlayerKeys(scene: Phaser.Scene): PlayerKeys {
  const keyboard = scene.input.keyboard;
  if (!keyboard) throw new Error('Keyboard input is unavailable');
  const cursorKeys = keyboard.createCursorKeys();
  const extraKeys = keyboard.addKeys('A,D,SPACE') as Record<string, Phaser.Input.Keyboard.Key>;
  return { left: cursorKeys.left, right: cursorKeys.right, leftAlt: extraKeys.A, rightAlt: extraKeys.D, jump: extraKeys.SPACE };
}
