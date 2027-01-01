/** 닫힌 고리의 안을 비스듬히 그어 채운 펜 빗금. 선의 자리는 닫힐 때 한 번만 셈한다. */
import type { Point } from '../sim/types.ts';
import { grain } from './grain.ts';
import { traceRibbon } from './pen-stroke.ts';
import type { Spot } from './pen-stroke.ts';
import { jitter } from './sketch.ts';
import type { Pen } from './sketch.ts';

type Line = readonly [from: Point, to: Point];
/** 획의 자리 사이(px) */
const STEP = 7;

/** 선 사이의 간격(px). 큰 고리는 성기게 그어 줄 수가 이만큼을 크게 넘지 않는다. */
const GAP = 8;
const ROWS = 45;
/** 이보다 짧은 토막은 긋지 않는다. */
const SHORTEST = 5;
/** 이만큼마다 한 줄은 가늘다. */
const THIN_EVERY = 3;
const [WIDE, THIN] = [2.8, 1.4];

/** 고리 안에만 있는 빗금들. lean은 선이 기운 각도(rad) */
export function hatchLines(points: readonly Point[], lean: number): Line[] {
  const [cos, sin] = [Math.cos(lean), Math.sin(lean)];
  // 선이 가로로 눕게 돌려 놓고 한 줄씩 훑는다.
  const turned = points.map(({ x, y }) => ({ u: x * cos + y * sin, v: y * cos - x * sin }));
  const bottom = Math.max(...turned.map(({ v }) => v));
  const top = Math.min(...turned.map(({ v }) => v));
  const gap = Math.max(GAP, (bottom - top) / ROWS);
  const lines: Line[] = [];
  let v = top + gap / 2;
  for (let row = 0; v < bottom; row += 1) {
    const cuts: number[] = [];
    turned.forEach((from, index) => {
      const to = turned[(index + 1) % turned.length];
      if (from.v <= v === to.v <= v) return;
      cuts.push(from.u + ((v - from.v) / (to.v - from.v)) * (to.u - from.u));
    });
    cuts.sort((a, b) => a - b);
    for (let index = 0; index + 1 < cuts.length; index += 2) {
      // 손으로 그은 듯 끝이 들쭉날쭉하다. 고리 밖으로는 나가지 않는다.
      const start = cuts[index] + 2 + 2 * jitter(row * 3 + index);
      const end = cuts[index + 1] - 2 - 2 * jitter(row * 5 + index + 1);
      if (end - start < SHORTEST) continue;
      const place = (u: number): Point => ({ x: u * cos - v * sin, y: u * sin + v * cos });
      lines.push([place(start), place(end)]);
    }
    v += gap * (1 + 0.22 * jitter(row + 0.5));
  }
  return lines;
}

/** 눌러 긋고 떼는 획 하나: 살짝 휘고, 끝이 조금 지나치며 가늘어진다. */
function penStroke([from, to]: Line, index: number): Spot[] {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const length = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [dx / length, dy / length];
  const wide = index % THIN_EVERY === 1 ? THIN : WIDE * 1.15;
  const bow = jitter(index * 1.7) * 2.5;
  const reach = length + jitter(index * 2.9) * 2;
  const steps = Math.max(3, Math.round(length / STEP));
  return Array.from({ length: steps + 1 }, (_, step) => {
    const t = step / steps;
    const along = t * reach;
    const side = Math.sin(t * Math.PI) * bow + jitter(index * 13 + step) * 0.35;
    return {
      x: from.x + ux * along - uy * side,
      y: from.y + uy * along + ux * side,
      nx: -uy,
      ny: ux,
      width: wide * (t < 0.12 ? 0.6 + t * 3 : 1.15 - t * 0.85),
    };
  });
}

/** 빗금의 획들. 닫힐 때 한 번만 셈한다. */
export function hatchStrokes(points: readonly Point[], lean: number): Spot[][] {
  return hatchLines(points, lean).map(penStroke);
}

/** 앞에서부터 drawn(0 ~ 1)만큼의 줄을 긋는다. 진하기는 부르는 쪽이 정한다. */
export function strokeHatch(
  pen: Pen,
  strokes: readonly Spot[][],
  drawn: number,
  color: string,
): void {
  const count = Math.ceil(strokes.length * drawn);
  pen.fillStyle = grain(pen, color, 0.42);
  pen.beginPath();
  for (let index = 0; index < count; index += 1) traceRibbon(pen, strokes[index]);
  pen.fill();
}

export type Hatch = ReturnType<typeof hatchStrokes>;
