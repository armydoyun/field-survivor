/** 화가의 물감: 밑칠 · 안을 오간 붓질 · 젖은 테두리 · 튄 방울(장마다 구워 옮겨 찍는다), 적 발치에 묻은 방울. */
import { centroid } from '../sim/index.ts';
import type { PaintPool, Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { grain } from './grain.ts';
import { COLOR } from './palette.ts';
import { tracePolygon, traceStroke, wobbled } from './pen-shapes.ts';
import type { Scene } from './scene.ts';
import { TURN, jitter, polygonPath, smoothPath } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit } from './sprites.ts';

/** 마지막 이만큼(초) 동안 마른다: 옅어지고 결의 빈틈이 는다. */
const DRY_TIME = 0.7;
const DRY_FADE = 0.6;
/** 결의 빈틈은 이만큼의 단계로만 바꾼다. 단계가 바뀔 때만 다시 굽는다. */
const DRY_STEPS = 2;
/** 구운 그림의 배율 상한과, 고리 밖의 방울 · 테두리까지 담는 둘레(px) */
const FINE_LIMIT = 1.5;
const MARGIN = 40;
/** 모서리를 두 번 깎으면 뾰족한 데가 남지 않는다. */
const ROUNDING = 2;
/** 붓을 떼지 않고 지그재그로 오간 길. 반지름 100인 고리의 것이다. */
const BRUSH: readonly (readonly [number, number])[] = [
  [-100, -78],
  [-20, -92],
  [-118, -34],
  [48, -72],
  [-120, 8],
  [104, -52],
  [-96, 44],
  [122, -14],
  [-66, 72],
  [120, 22],
  [-20, 88],
  [104, 58],
  [40, 92],
];
const BRUSH_RADIUS = 100;
const BRUSH_TILT = -0.42;
const BRUSH_WIDTH = 27;
/** 그 길을 함께 간 가는 붓털: [어긋남, 굵기] */
const HAIRS = [
  [-9, 2.4],
  [-3, 1.4],
  [6, 2],
  [11, 1.2],
] as const;
/** 길이 장마다 흔들리는 폭(px) */
const SHIVER = 1.6;
const EDGE_WIDTH = 7;
/** 튄 방울의 수, 윤곽의 점 수와 고르지 않은 정도 */
const SPLASHES = 6;
const BLOT_SIDES = 14;
const BLOT_ROUGH = 0.22;
/** 적 발치의 방울: [x, y, 반지름]. 반지름 12인 적의 것이다. */
const DABS = [
  [-13, 9, 4.6],
  [12, 12, 3.4],
  [15, -6, 2.4],
] as const;
const DAB_RADIUS = 12;
/** 방울을 굽는 네모의 한 변(px) */
const DAB_SIZE = 44;
/** 큰 적에게 묻은 방울이 커지는 한도 */
const DAB_GROW = 2.5;
/** 물감 방울이 피해 간격(PAINT.every)을 넘겨 남아, 밟는 동안 옅어지지 않게 하는 시간 */
export const DAB_HOLD = 0.4;

/** 모서리를 깎아 둥글게(Chaikin) */
function rounded(points: readonly Point[]): Point[] {
  let ring = [...points];
  for (let pass = 0; pass < ROUNDING; pass += 1) {
    ring = ring.flatMap((from, index) => {
      const to = ring[(index + 1) % ring.length];
      return [0.25, 0.75].map((t) => ({
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t,
      }));
    });
  }
  return ring;
}

/** 고르지 않은 둥근 방울 하나를 지금 경로에 더한다. */
function traceBlot(pen: Pen, x: number, y: number, radius: number, seed: number): void {
  const points = Array.from({ length: BLOT_SIDES }, (_, side) => {
    const angle = (side / BLOT_SIDES) * TURN;
    const reach = radius * (1 + BLOT_ROUGH * jitter(seed + side));
    return { x: x + Math.cos(angle) * reach, y: y + Math.sin(angle) * reach };
  });
  tracePolygon(pen, points);
}

/** 한 장의 모습: 라인 보일의 장과 마른 정도(0 ~ 1) */
interface Coat {
  frame: number;
  dry: number;
}

/** 고리 안을 오간 붓. 고리의 가로 · 세로에 맞춰 길을 늘인다. */
function brushFill(pen: Pen, ring: readonly Point[], { frame, dry }: Coat): void {
  const middle = centroid(ring);
  const [cos, sin] = [Math.cos(BRUSH_TILT), Math.sin(BRUSH_TILT)];
  const half = { x: 0, y: 0 };
  for (const { x, y } of ring) {
    const [dx, dy] = [x - middle.x, y - middle.y];
    half.x = Math.max(half.x, Math.abs(dx * cos + dy * sin));
    half.y = Math.max(half.y, Math.abs(dy * cos - dx * sin));
  }
  const grow = { x: half.x / BRUSH_RADIUS, y: half.y / BRUSH_RADIUS };
  const thick = (grow.x + grow.y) / 2;
  const path = (dx: number, dy: number) =>
    BRUSH.map(([x, y], index) => ({
      x: (x + dx) * grow.x + jitter(index + frame * 17) * SHIVER,
      y: (y + dy) * grow.y + jitter(index * 3 + frame * 29) * SHIVER,
    }));
  const pull = (points: Point[], width: number, alpha: number, holes: number) => {
    pen.strokeStyle = grain(pen, COLOR.teal, holes);
    pen.lineWidth = width;
    pen.globalAlpha = alpha;
    pen.beginPath();
    smoothPath(pen, points);
    pen.stroke();
  };
  pen.translate(middle.x, middle.y);
  pen.rotate(BRUSH_TILT);
  pen.lineCap = 'round';
  pen.lineJoin = 'round';
  pull(path(0, 0), BRUSH_WIDTH * thick, 0.22, 0.38 + dry * 0.25);
  for (const [off, width] of HAIRS) {
    pull(path(off * 0.25, off), width * thick, 0.34, 0.5 + dry * 0.2);
  }
}

/** 둘레를 끊김 없이 한 획으로 */
function wetEdge(pen: Pen, ring: readonly Point[], { frame, dry }: Coat): void {
  const path = wobbled(ring, frame, SHIVER);
  pen.fillStyle = grain(pen, COLOR.teal, 0.24 + dry * 0.2);
  pen.globalAlpha = 0.62;
  pen.beginPath();
  // 처음 두 점을 덧붙여야 이음매 없이 닫힌다.
  traceStroke(pen, [...path, path[0], path[1]], EDGE_WIDTH);
  pen.fill();
}

/** 테두리 밖으로 튄 방울. 자리는 장이 바뀌어도 그대로고 윤곽만 흔들린다. */
function splashes(pen: Pen, ring: readonly Point[], { frame, dry }: Coat): void {
  const middle = centroid(ring);
  const seed = ring[0].x * 0.13 + ring[0].y * 0.31;
  pen.fillStyle = grain(pen, COLOR.teal, 0.3 + dry * 0.2);
  pen.globalAlpha = 0.6;
  pen.beginPath();
  for (let drop = 0; drop < SPLASHES; drop += 1) {
    const roll = seed + drop * 7;
    const at = (drop + 0.5 + 0.35 * jitter(roll)) / SPLASHES;
    const edge = ring[Math.floor(at * ring.length)];
    const length = Math.hypot(edge.x - middle.x, edge.y - middle.y) || 1;
    // 13 ~ 30px 밖, 반지름 3 ~ 6
    const far = 21.5 + 8.5 * jitter(roll + 1);
    const x = edge.x + ((edge.x - middle.x) / length) * far;
    const y = edge.y + ((edge.y - middle.y) / length) * far;
    traceBlot(pen, x, y, 4.5 + 1.5 * jitter(roll + 2), roll + frame * 31);
  }
  pen.fill();
}

function paintPool(pen: Pen, ring: readonly Point[], coat: Coat): void {
  pen.save();
  pen.fillStyle = grain(pen, COLOR.teal, 0.35);
  pen.globalAlpha = 0.13;
  polygonPath(pen, ring);
  pen.fill();
  pen.save();
  pen.clip();
  brushFill(pen, ring, coat);
  pen.restore();
  wetEdge(pen, ring, coat);
  splashes(pen, ring, coat);
  pen.restore();
}

/** 구운 물감 한 장과 세계에서의 자리 */
interface Sheet {
  image: HTMLCanvasElement;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 물감마다의 구운 장들. 마른 물감의 것은 저절로 버려진다. */
const baked = new WeakMap<PaintPool, Map<string, Sheet>>();

function bake(points: readonly Point[], coat: Coat, scale: number): Sheet | undefined {
  const ring = rounded(points);
  const x = Math.min(...ring.map((point) => point.x)) - MARGIN;
  const y = Math.min(...ring.map((point) => point.y)) - MARGIN;
  const image = document.createElement('canvas');
  image.width = Math.ceil((Math.max(...ring.map((point) => point.x)) + MARGIN - x) * scale);
  image.height = Math.ceil((Math.max(...ring.map((point) => point.y)) + MARGIN - y) * scale);
  const brush = image.getContext('2d');
  if (!brush) return undefined;
  brush.setTransform(scale, 0, 0, scale, -x * scale, -y * scale);
  paintPool(brush, ring, coat);
  return { image, x, y, width: image.width / scale, height: image.height / scale };
}

function sheetOf(pool: PaintPool, coat: Coat, scale: number): Sheet | undefined {
  let sheets = baked.get(pool);
  if (!sheets) baked.set(pool, (sheets = new Map()));
  const key = `${coat.frame}:${coat.dry}:${scale}`;
  let sheet = sheets.get(key);
  if (!sheet) {
    sheet = bake(pool.points, coat, scale);
    if (sheet) sheets.set(key, sheet);
  }
  return sheet;
}

export function drawPools(scene: Scene): void {
  const { pen, sprites, state } = scene;
  const frame = boilFrame(scene);
  const scale = Math.min(FINE_LIMIT, sprites.scale);
  for (const pool of state.pools) {
    const dry = Math.min(1, Math.max(0, (DRY_TIME - pool.left) / DRY_TIME));
    const sheet = sheetOf(pool, { frame, dry: Math.round(dry * DRY_STEPS) / DRY_STEPS }, scale);
    if (!sheet) continue;
    pen.globalAlpha = 1 - DRY_FADE * dry;
    pen.drawImage(sheet.image, sheet.x, sheet.y, sheet.width, sheet.height);
    pen.globalAlpha = 1;
  }
}

/** 물감을 밟은 적의 발치에 묻은 방울 세 개. seed는 적의 번호 */
export function drawDabs(
  scene: Scene,
  at: Point,
  { radius, seed, alpha }: { radius: number; seed: number; alpha: number },
): void {
  const { pen, sprites } = scene;
  const frame = boilFrame(scene, seed);
  const grow = Math.min(DAB_GROW, Math.max(1, radius / DAB_RADIUS));
  const paint = (brush: Pen) => {
    brush.fillStyle = grain(brush, COLOR.teal, 0.2);
    brush.beginPath();
    DABS.forEach(([x, y, size], drop) => {
      traceBlot(brush, x * grow, y * grow, size * grow, drop * 5 + frame * 31);
    });
    brush.fill();
  };
  const before = pen.globalAlpha;
  pen.globalAlpha = 0.9 * alpha;
  const size = Math.ceil(DAB_SIZE * grow);
  blit(pen, sprites, at, { key: `dabs:${grow.toFixed(2)}:${frame}`, size, paint });
  pen.globalAlpha = before;
}
