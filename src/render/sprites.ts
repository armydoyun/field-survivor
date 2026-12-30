import type { Pen } from './sketch.ts';

/** 미리 그려 둔 그림. 화면 배율이 바뀌면 비우고 새 배율로 다시 그린다. */
export interface SpriteCache {
  scale: number;
  sheets: Map<string, { image: HTMLCanvasElement; size: number }>;
}

export function createSprites(): SpriteCache {
  return { scale: 1, sheets: new Map() };
}

export function rescaleSprites(cache: SpriteCache, scale: number): void {
  cache.scale = scale;
  cache.sheets.clear();
}

/** key의 그림을 (0, 0) 가운데에 찍는다. 처음이면 paint로 만들어 둔다. */
export function stamp(
  pen: Pen,
  cache: SpriteCache,
  key: string,
  size: number,
  paint: (pen: Pen) => void,
): void {
  let sheet = cache.sheets.get(key);
  if (!sheet) {
    const image = document.createElement('canvas');
    image.width = Math.ceil(size * cache.scale);
    image.height = image.width;
    const brush = image.getContext('2d');
    if (!brush) return;
    brush.setTransform(cache.scale, 0, 0, cache.scale, image.width / 2, image.height / 2);
    brush.lineCap = 'round';
    brush.lineJoin = 'round';
    paint(brush);
    sheet = { image, size: image.width / cache.scale };
    cache.sheets.set(key, sheet);
  }
  pen.drawImage(sheet.image, -sheet.size / 2, -sheet.size / 2, sheet.size, sheet.size);
}
