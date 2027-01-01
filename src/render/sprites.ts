/** 미리 구운 그림 보관함. 같은 그림을 다시 그리지 않는다. */
import { roughenCanvas } from './pen-sprite.ts';
import type { Boil } from './pen-sprite.ts';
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
/**
 * 크기가 계속 바뀌는 것이 섞여도 메모리가 늘기만 하지 않게 한다. 판 도중에 비워지면 다시 굽느라 끊긴다.
 * 붐비는 한 판은 2천 남짓, 두 지면 · 모든 무기 · 완성형이 한 창에 쌓여도 5천 남짓이다(라인 보일 3장 포함).
 */
const SHEET_LIMIT = 8000;
/** 결을 입힌 바탕은 이만큼 촘촘히 구워, 돌려 찍어도 흐려지지 않게 한다. */
const FINE = 2;
/** 바탕은 이 크기(픽셀)를 넘겨 가며 촘촘히 굽지 않는다. 큰 보스에서 굽는 시간이 튀지 않는다. */
const FINE_LIMIT = 260;

export function createSprites(): SpriteCache {
  return { scale: 1, originX: 0, originY: 0, sheets: new Map() };
}

export function rescaleSprites(cache: SpriteCache, scale: number): void {
  cache.scale = scale;
  cache.sheets.clear();
}

/** scale 배율의 네모 캔버스에 한 번 그린다. bend가 있으면 펜의 결을 입힌다. */
function bake({ size, paint, bend = 0, boil }: Drawn, scale: number): Sheet | undefined {
  const image = document.createElement('canvas');
  image.width = Math.max(1, Math.ceil(size * scale));
  image.height = image.width;
  const brush = image.getContext('2d', { willReadFrequently: bend > 0 });
  if (!brush) return undefined;
  brush.setTransform(scale, 0, 0, scale, image.width / 2, image.height / 2);
  brush.lineCap = 'round';
  brush.lineJoin = 'round';
  paint(brush);
  roughenCanvas(brush, { scale, bend, boil });
  return { image, size: image.width / scale };
}

function keep(cache: SpriteCache, key: string, make: () => Sheet | undefined): Sheet | undefined {
  const kept = cache.sheets.get(key);
  if (kept) return kept;
  const sheet = make();
  if (!sheet) return undefined;
  if (cache.sheets.size >= SHEET_LIMIT) cache.sheets.clear();
  cache.sheets.set(key, sheet);
  return sheet;
}

/**
 * 그 그림을 칠하는 함수. 결이 있는 그림은 결을 입힌 바탕 한 장을 옮겨 찍는다.
 * 픽셀을 읽고 쓰는 일이 방향마다가 아니라 그림마다 한 번이고, 몸을 돌려도 결이 몸을 따라간다.
 */
function painterOf(cache: SpriteCache, drawn: Drawn): (pen: Pen) => void {
  if (!drawn.bend && !drawn.finish) return (pen) => drawn.paint(pen);
  return (pen) => {
    const base = baseOf(cache, drawn);
    if (base) pen.drawImage(base.image, -base.size / 2, -base.size / 2, base.size, base.size);
  };
}

/** 결을 입힌 바탕. 덧손질(finish)이 있으면 그 바탕을 손질한 한 장을 따로 둔다. */
function baseOf(cache: SpriteCache, drawn: Drawn): Sheet | undefined {
  const { finish } = drawn;
  const fine = Math.min(FINE, Math.max(1, FINE_LIMIT / (drawn.size * cache.scale)));
  const scale = cache.scale * fine;
  const rough = () => keep(cache, `${roughName(drawn)}|rough`, () => bake(drawn, scale));
  if (!finish) return rough();
  return keep(cache, `${nameOf(drawn)}|done`, () => {
    const base = rough();
    const image = base && finish.apply(base.image, scale);
    return base && image ? { image, size: base.size } : undefined;
  });
}

function sheetFor(
  cache: SpriteCache,
  key: string,
  size: number,
  paint: (pen: Pen) => void,
): Sheet | undefined {
  return keep(cache, key, () => bake({ key, size, paint }, cache.scale));
}

/** 이어 붙이는 불투명한 바탕 한 장. (0, 0)이 왼쪽 위다. 픽셀이 모자라 틈이 생기지 않게 1px 넉넉하다. */
export function tileOf(
  cache: SpriteCache,
  key: string,
  size: number,
  paint: (pen: Pen) => void,
): HTMLCanvasElement | undefined {
  return keep(cache, key, () => {
    const image = document.createElement('canvas');
    image.width = Math.ceil(size * cache.scale) + 1;
    image.height = image.width;
    const brush = image.getContext('2d', { alpha: false });
    if (!brush) return undefined;
    brush.scale(cache.scale, cache.scale);
    paint(brush);
    return { image, size };
  })?.image;
}

/** 구울 그림 하나 */
export interface Drawn {
  key: string;
  size: number;
  paint(pen: Pen): void;
  /** 펜의 결이 선을 휘는 폭(px). 없으면 결 없이 또렷하게 굽는다. */
  bend?: number;
  /** 라인 보일의 한 장. bend가 있는 그림에만 통한다. 장마다 따로 굽는다. */
  boil?: Boil;
  /** 구운 바탕에 한 번 더 하는 손질(형광펜 칠). 손질한 그림은 따로 둔다. */
  finish?: Finish;
}

/** 구운 그림 한 장을 받아 새 그림을 만든다. scale: 논리 1px이 그 그림의 몇 픽셀인지 */
export interface Finish {
  key: string;
  apply(base: HTMLCanvasElement, scale: number): HTMLCanvasElement | null;
}

/** 그림의 세로 토막: 가운데에서 from부터 to까지(논리 px). 없는 쪽은 끝까지다. */
export interface Slice {
  from?: number;
  to?: number;
}

/** 장마다 다른 그림이라 이름에 장 번호를 붙인다. */
function roughName({ key, boil }: Drawn): string {
  return boil ? `${key}~${boil.frame}` : key;
}

function nameOf(drawn: Drawn): string {
  return drawn.finish ? `${roughName(drawn)}+${drawn.finish.key}` : roughName(drawn);
}

/** 토막이 그림의 몇째 픽셀 줄부터 몇 줄인지. scale: 논리 1px이 그림의 몇 픽셀인지 */
function columns(width: number, scale: number, { from, to }: Slice): [number, number] {
  const at = (x: number) => Math.min(width, Math.max(0, Math.round(width / 2 + x * scale)));
  const left = from === undefined ? 0 : at(from);
  return [left, (to === undefined ? width : at(to)) - left];
}

/** 그림을 (0, 0) 가운데에 찍는다. 지금의 변환(이동 · 확대)을 따른다. */
export function stamp(pen: Pen, cache: SpriteCache, drawn: Drawn, slice?: Slice): void {
  const sheet = sheetFor(cache, nameOf(drawn), drawn.size, painterOf(cache, drawn));
  if (!sheet) return;
  const { image, size } = sheet;
  const half = size / 2;
  if (!slice) {
    pen.drawImage(image, -half, -half, size, size);
    return;
  }
  const scale = image.width / size;
  const [left, wide] = columns(image.width, scale, slice);
  if (wide <= 0) return;
  const [x, width] = [left / scale - half, wide / scale];
  pen.drawImage(image, left, 0, wide, image.height, x, -half, width, size);
}

export interface Blit extends Drawn {
  angle?: number;
  /** 왼쪽을 볼 때 위아래를 뒤집는다. */
  flip?: boolean;
}

/**
 * 세계 좌표 at에 찍는다. 많이 찍는 것은 이것을 쓴다.
 * 돌린 모습을 미리 구워 화면 픽셀에 맞춰 옮기기만 하므로, 그릴 때 돌리는 것보다 열 배쯤 싸다.
 * 세계 변환(SpriteCache.origin)만 걸린 상태에서 부른다.
 */
export function blit(
  pen: Pen,
  cache: SpriteCache,
  at: { x: number; y: number },
  spec: Blit,
  slice?: Slice,
): void {
  const { angle = 0, flip = false } = spec;
  const turn = ((Math.round((angle / TURN) * TURNS) % TURNS) + TURNS) % TURNS;
  const sheet = sheetFor(cache, `${nameOf(spec)}|${turn}|${flip ? 1 : 0}`, spec.size, (brush) => {
    brush.rotate((turn / TURNS) * TURN);
    if (flip) brush.scale(1, -1);
    painterOf(cache, spec)(brush);
  });
  if (!sheet) return;
  const { scale, originX, originY } = cache;
  const half = sheet.image.width / 2;
  const x = Math.round((at.x + originX) * scale - half);
  const y = Math.round((at.y + originY) * scale - half);
  pen.setTransform(1, 0, 0, 1, 0, 0);
  if (!slice) pen.drawImage(sheet.image, x, y);
  else {
    const [left, wide] = columns(sheet.image.width, scale, slice);
    const high = sheet.image.height;
    if (wide > 0) pen.drawImage(sheet.image, left, 0, wide, high, x + left, y, wide, high);
  }
  pen.setTransform(scale, 0, 0, scale, originX * scale, originY * scale);
}
