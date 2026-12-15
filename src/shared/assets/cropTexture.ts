import type Phaser from 'phaser';
import { createSmoothCanvas } from '@game/shared/assets/smoothTexture';

const RGBA_CHANNELS = 4;
const RGBA_INDEX = { red: 0, green: 1, blue: 2, alpha: 3 } as const;
const TRANSPARENT_ALPHA = 0;
const BACKGROUND_MIN_RGB = { red: 225, green: 210, blue: 195 } as const;

export interface Crop { x: number; y: number; width: number; height: number; }

interface CropMask {
  clear?: Crop;
  backgroundSeed?: { x: number; y: number };
  textureHeightPx?: number;
}

export function addTransparentCrop(
  scene: Phaser.Scene,
  sourceKey: string,
  key: string,
  crop: Crop,
  mask: CropMask = {},
): void {
  const source = scene.textures.get(sourceKey).getSourceImage() as HTMLImageElement;
  const canvas = document.createElement('canvas');
  canvas.width = crop.width;
  canvas.height = crop.height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas is not available');
  context.drawImage(source, crop.x, crop.y, crop.width, crop.height, 0, 0, crop.width, crop.height);
  if (mask.clear) {
    const { x, y, width, height } = mask.clear;
    context.clearRect(x, y, width, height);
  }
  const pixels = context.getImageData(0, 0, crop.width, crop.height);
  const seed = mask.backgroundSeed;
  removeConnectedBackground(pixels.data, crop.width, crop.height, seed && seed.y * crop.width + seed.x);
  context.putImageData(pixels, 0, 0);
  const textureHeightPx = mask.textureHeightPx ?? crop.height;
  if (textureHeightPx === crop.height) {
    scene.textures.addCanvas(key, canvas);
    return;
  }
  const textureWidthPx = Math.round(crop.width * textureHeightPx / crop.height);
  const scaled = createSmoothCanvas(textureWidthPx, textureHeightPx);
  scaled.drawImage(canvas, 0, 0, textureWidthPx, textureHeightPx);
  scene.textures.addCanvas(key, scaled.canvas);
}

function removeConnectedBackground(data: Uint8ClampedArray, width: number, height: number, seed?: number): void {
  const visited = new Uint8Array(width * height);
  const queue: number[] = seed === undefined ? [] : [seed];
  const rightColumn = width - 1;
  const bottomRow = (height - 1) * width;
  for (let x = 0; x < width; x += 1) queue.push(x, bottomRow + x);
  for (let rowStart = width; rowStart < bottomRow; rowStart += width) {
    queue.push(rowStart, rowStart + rightColumn);
  }
  while (queue.length > 0) {
    const pixel = queue.pop()!;
    if (visited[pixel]) continue;
    visited[pixel] = 1;
    const offset = pixel * RGBA_CHANNELS;
    if (!isBackground(data[offset + RGBA_INDEX.red], data[offset + RGBA_INDEX.green], data[offset + RGBA_INDEX.blue])) continue;
    data[offset + RGBA_INDEX.alpha] = TRANSPARENT_ALPHA;
    const x = pixel % width;
    if (x > 0) queue.push(pixel - 1);
    if (x < rightColumn) queue.push(pixel + 1);
    if (pixel >= width) queue.push(pixel - width);
    if (pixel < bottomRow) queue.push(pixel + width);
  }
}

function isBackground(red: number, green: number, blue: number): boolean {
  return red > BACKGROUND_MIN_RGB.red && green > BACKGROUND_MIN_RGB.green && blue > BACKGROUND_MIN_RGB.blue;
}
