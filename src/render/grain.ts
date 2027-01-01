/** 종이 결: 색에 덜 묻은 낱알을 뚫은 무늬. 화면에 바로 그리는 선과 면의 칠에 쓴다. */
import type { Pen } from './sketch.ts';

/** 무늬 한 장의 크기(논리 px)와 구울 때의 촘촘함 */
const SIZE = 64;
const FINE = 3;
/** 낱알이 덮는 정도를 색이 빠지는 수로 바꾸는 값 */
const DENSITY = 0.85;
/** 빈틈이 기운 각(rad)과 납작한 정도 */
const SLANT = -0.6;
const FLAT = 0.7;

/** 구운 바탕과 붓마다 만들어 둔 무늬. 매 프레임 새로 만들지 않는다. */
const tiles = new Map<string, HTMLCanvasElement>();
const patterns = new WeakMap<object, Map<string, CanvasPattern>>();

/** 고정 난수(0 ~ 1) */
function hash(a: number, b: number): number {
  let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 1, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** 색으로 덮고 작은 타원을 뚫는다. 가장자리를 넘는 것은 반대쪽에도 찍어 이음매가 없다. */
function bake(color: string, holes: number): HTMLCanvasElement | null {
  const tile = document.createElement('canvas');
  tile.width = tile.height = SIZE * FINE;
  const brush = tile.getContext('2d');
  if (!brush) return null;
  brush.fillStyle = color;
  brush.fillRect(0, 0, tile.width, tile.height);
  brush.globalCompositeOperation = 'destination-out';
  const count = Math.round(SIZE * SIZE * holes * DENSITY);
  for (let index = 0; index < count; index += 1) {
    const x = hash(index, 1) * tile.width;
    const y = hash(index, 2) * tile.height;
    const radius = (0.18 + 0.32 * hash(index, 3) ** 2) * FINE;
    brush.globalAlpha = 0.25 + 0.55 * hash(index, 4);
    for (const dx of [-tile.width, 0, tile.width]) {
      for (const dy of [-tile.height, 0, tile.height]) {
        const [cx, cy] = [x + dx, y + dy];
        if (cx < -FINE || cx > tile.width + FINE || cy < -FINE || cy > tile.height + FINE) continue;
        brush.beginPath();
        brush.ellipse(cx, cy, radius, radius * FLAT, SLANT, 0, Math.PI * 2);
        brush.fill();
      }
    }
  }
  return tile;
}

/**
 * color에 결을 입힌 칠. holes는 비어 보이는 정도(0 ~ 1)다.
 * 무늬를 만들 수 없는 곳(화면 없는 시험)에서는 색 그대로다.
 */
export function grain(pen: Pen, color: string, holes = 0.24): string | CanvasPattern {
  if (typeof DOMMatrix === 'undefined') return color;
  const key = `${color}:${holes}`;
  let made = patterns.get(pen);
  if (!made) patterns.set(pen, (made = new Map()));
  const known = made.get(key);
  if (known) return known;
  let tile = tiles.get(key);
  if (!tile) {
    const baked = bake(color, holes);
    if (!baked) return color;
    tiles.set(key, (tile = baked));
  }
  const pattern = pen.createPattern(tile, 'repeat');
  if (!pattern) return color;
  pattern.setTransform(new DOMMatrix().scale(1 / FINE));
  made.set(key, pattern);
  return pattern;
}
