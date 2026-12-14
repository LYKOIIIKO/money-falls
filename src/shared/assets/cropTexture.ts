import type Phaser from 'phaser';

export interface Crop { x: number; y: number; width: number; height: number; }

interface CropMask {
  clear?: Crop;
  backgroundSeed?: { x: number; y: number };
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
  scene.textures.addCanvas(key, canvas);
}

function removeConnectedBackground(data: Uint8ClampedArray, width: number, height: number, seed?: number): void {
  const visited = new Uint8Array(width * height);
  const queue: number[] = seed === undefined ? [] : [seed];
  for (let x = 0; x < width; x += 1) queue.push(x, (height - 1) * width + x);
  for (let y = 1; y < height - 1; y += 1) queue.push(y * width, y * width + width - 1);
  while (queue.length > 0) {
    const pixel = queue.pop()!;
    if (visited[pixel]) continue;
    visited[pixel] = 1;
    const offset = pixel * 4;
    if (!isBackground(data[offset], data[offset + 1], data[offset + 2])) continue;
    data[offset + 3] = 0;
    const x = pixel % width;
    if (x > 0) queue.push(pixel - 1);
    if (x < width - 1) queue.push(pixel + 1);
    if (pixel >= width) queue.push(pixel - width);
    if (pixel < width * (height - 1)) queue.push(pixel + width);
  }
}

function isBackground(red: number, green: number, blue: number): boolean {
  return red > 225 && green > 210 && blue > 195;
}
