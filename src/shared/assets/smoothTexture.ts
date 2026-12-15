import type Phaser from 'phaser';

export function createSmoothCanvas(widthPx: number, heightPx: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = widthPx;
  canvas.height = heightPx;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas is not available');
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  return context;
}

export function addSmoothSquareFrames(
  scene: Phaser.Scene,
  sourceKey: string,
  textureKey: string,
  sourceFrameSizePx: number,
  frameSizePx: number,
): void {
  const source = scene.textures.get(sourceKey).getSourceImage() as HTMLImageElement;
  const frameCount = Math.floor(source.width / sourceFrameSizePx);
  const context = createSmoothCanvas(frameCount * frameSizePx, frameSizePx);
  for (let frame = 0; frame < frameCount; frame += 1) {
    context.drawImage(
      source, frame * sourceFrameSizePx, 0, sourceFrameSizePx, sourceFrameSizePx,
      frame * frameSizePx, 0, frameSizePx, frameSizePx,
    );
  }
  const texture = scene.textures.addCanvas(textureKey, context.canvas);
  if (!texture) throw new Error(`Could not create texture ${textureKey}`);
  for (let frame = 0; frame < frameCount; frame += 1) {
    texture.add(frame, 0, frame * frameSizePx, 0, frameSizePx, frameSizePx);
  }
}
