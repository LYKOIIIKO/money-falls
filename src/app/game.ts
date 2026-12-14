import Phaser from 'phaser';
import { RoundScene } from '../features/round/RoundScene';
import { playerConfig } from '../entities/player';
import { GAME_HEIGHT_PX, GAME_WIDTH_PX } from '../shared/config/game';

export function createGame(): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: GAME_WIDTH_PX,
    height: GAME_HEIGHT_PX,
    backgroundColor: '#75c5f3',
    render: { antialias: true, pixelArt: false },
    physics: { default: 'arcade', arcade: { gravity: { x: 0, y: playerConfig.gravityPxPerSecondSquared } } },
    scene: [RoundScene],
  });
}
