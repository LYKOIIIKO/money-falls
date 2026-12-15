import Phaser from 'phaser';
import { RoundScene } from '@game/features/round';
import { playerConfig } from '@game/entities/player';
import { GAME_BACKGROUND_COLOR, GAME_HEIGHT_PX, GAME_WIDTH_PX } from '@game/shared/config/game';

export function createGame(): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: GAME_WIDTH_PX,
    height: GAME_HEIGHT_PX,
    backgroundColor: GAME_BACKGROUND_COLOR,
    render: { antialias: true, pixelArt: false },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: playerConfig.gravityPxPerSecondSquared } } },
    scene: [RoundScene],
  });
}
