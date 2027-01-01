/** 화가의 물감: 닫은 고리 모양으로 남은 청록 얼룩. 적 아래에 깔고, 둥글게, 깜빡임 없이 마른다. */
import { centroid } from '../sim/index.ts';
import type { PaintPool, Point } from '../sim/types.ts';
import { grain } from './grain.ts';
import { COLOR } from './palette.ts';
import type { Scene } from './scene.ts';
import { TURN, polygonPath } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 마지막 이만큼(초) 동안 옅어진다. */
const DRY_TIME = 0.5;
/** 모서리를 두 번 깎으면 뾰족한 데가 남지 않는다. */
const ROUNDING = 2;
/** 짙게 고인 자리: [둘레의 어느 점(비율), 가운데에서 그 점 쪽으로, 크기(그 거리의 비율)] */
const BLOTS = [
  [0.08, 0.45, 0.36],
  [0.42, 0.5, 0.42],
  [0.72, 0.3, 0.26],
] as const;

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

function drawBlots(pen: Pen, ring: readonly Point[]): void {
  const middle = centroid(ring);
  for (const [at, toward, size] of BLOTS) {
    const edge = ring[Math.floor(at * ring.length)];
    const reach = Math.hypot(edge.x - middle.x, edge.y - middle.y);
    const x = middle.x + (edge.x - middle.x) * toward;
    const y = middle.y + (edge.y - middle.y) * toward;
    pen.beginPath();
    pen.ellipse(x, y, reach * size, reach * size * 0.7, at * TURN, 0, TURN);
    pen.fill();
  }
}

function drawPool(pen: Pen, { points, left }: PaintPool): void {
  const alpha = Math.min(1, left / DRY_TIME);
  const ring = rounded(points);
  pen.save();
  pen.fillStyle = grain(pen, COLOR.paint, 0.2);
  pen.globalAlpha = 0.26 * alpha;
  polygonPath(pen, ring);
  pen.fill();
  pen.save();
  pen.clip();
  pen.globalAlpha = 0.16 * alpha;
  drawBlots(pen, ring);
  pen.restore();
  pen.strokeStyle = COLOR.paint;
  pen.lineWidth = 3;
  pen.globalAlpha = 0.45 * alpha;
  polygonPath(pen, ring);
  pen.stroke();
  pen.restore();
}

export function drawPools(scene: Scene): void {
  for (const pool of scene.state.pools) drawPool(scene.pen, pool);
}
