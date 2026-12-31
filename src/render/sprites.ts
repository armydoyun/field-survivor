/** 미리 구운 그림 보관함. 같은 그림을 다시 그리지 않는다. */
import { TURN } from './sketch.ts';
import type { Pen } from './sketch.ts';

interface Sheet {
  image: HTMLCanvasElement;
  size: number;
}

/** 미리 그려 둔 그림. 화면 배율이 바뀌면 비우고 새 배율로 다시 그린다. */
export interface SpriteCache {
  scale: number;
  /** 이번 프레임의 세계 → 화면 이동(논리 px). blit이 픽셀에 맞춰 찍을 때 쓴다. */
  originX: number;
  originY: number;
  sheets: Map<string, Sheet>;
}

/** 돌린 그림을 이만큼의 방향으로 나눠 구워 둔다. */
const TURNS = 32;
/** 크기가 계속 바뀌는 것이 섞여도 메모리가 늘기만 하지 않게 한다. */
const SHEET_LIMIT = 3000;

export function createSprites(): SpriteCache {
  return { scale: 1, originX: 0, originY: 0, sheets: new Map() };
}

export function rescaleSprites(cache: SpriteCache, scale: number): void {
  cache.scale = scale;
  cache.sheets.clear();
}

function sheetFor(
  cache: SpriteCache,
  key: string,
  size: number,
  paint: (pen: Pen) => void,
): Sheet | undefined {
  let sheet = cache.sheets.get(key);
  if (sheet) return sheet;
  const image = document.createElement('canvas');
  image.width = Math.max(1, Math.ceil(size * cache.scale));
  image.height = image.width;
  const brush = image.getContext('2d');
  if (!brush) return undefined;
  brush.setTransform(cache.scale, 0, 0, cache.scale, image.width / 2, image.height / 2);
  brush.lineCap = 'round';
  brush.lineJoin = 'round';
  paint(brush);
  sheet = { image, size: image.width / cache.scale };
  if (cache.sheets.size >= SHEET_LIMIT) cache.sheets.clear();
  cache.sheets.set(key, sheet);
  return sheet;
}

/** key의 그림을 (0, 0) 가운데에 찍는다. 지금의 변환(이동 · 확대)을 따른다. */
export function stamp(
  pen: Pen,
  cache: SpriteCache,
  key: string,
  size: number,
  paint: (pen: Pen) => void,
): void {
  const sheet = sheetFor(cache, key, size, paint);
  if (sheet) pen.drawImage(sheet.image, -sheet.size / 2, -sheet.size / 2, sheet.size, sheet.size);
}

export interface Blit {
  key: string;
  size: number;
  paint(pen: Pen): void;
  angle?: number;
  /** 왼쪽을 볼 때 위아래를 뒤집는다. */
  flip?: boolean;
}

/**
 * 세계 좌표 at에 찍는다. 많이 찍는 것은 이것을 쓴다.
 * 돌린 모습을 미리 구워 화면 픽셀에 맞춰 옮기기만 하므로, 그릴 때 돌리는 것보다 열 배쯤 싸다.
 * 세계 변환(SpriteCache.origin)만 걸린 상태에서 부른다.
 */
export function blit(pen: Pen, cache: SpriteCache, at: { x: number; y: number }, spec: Blit): void {
  const { angle = 0, flip = false } = spec;
  const turn = ((Math.round((angle / TURN) * TURNS) % TURNS) + TURNS) % TURNS;
  const sheet = sheetFor(cache, `${spec.key}|${turn}|${flip ? 1 : 0}`, spec.size, (brush) => {
    brush.rotate((turn / TURNS) * TURN);
    if (flip) brush.scale(1, -1);
    spec.paint(brush);
  });
  if (!sheet) return;
  const { scale, originX, originY } = cache;
  const half = sheet.image.width / 2;
  pen.setTransform(1, 0, 0, 1, 0, 0);
  pen.drawImage(
    sheet.image,
    Math.round((at.x + originX) * scale - half),
    Math.round((at.y + originY) * scale - half),
  );
  pen.setTransform(scale, 0, 0, scale, originX * scale, originY * scale);
}
