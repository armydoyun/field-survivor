/** 버릇의 이벤트 → 연출: 제도사의 둘레와 '반듯!', 사서의 '쉿'과 범위 호, 개구쟁이의 '톡!', 교정자의 '×2'. */
import { HUSH } from '../data/habits.ts';
import { centroid, perimeter, resample } from '../sim/index.ts';
import type { GameEvent, Point } from '../sim/types.ts';
import type { Effects } from './effects.ts';
import type { Ink } from './ink.ts';
import { COLOR } from './palette.ts';
import { TURN } from './sketch.ts';

/** 바깥 둘레를 다시 긋는 점의 간격(px) */
const NEAT_STEP = 9;
/** 바깥 둘레가 남아 있는 시간 */
const NEAT_TIME = 1;
/** 둘레를 따라 세우는 자 눈금의 수 */
const TICKS = 48;
/** '반듯!'을 그은 고리의 위쪽 끝에서 내리는 거리 · 둘레에서 바깥으로 띄우는 거리(px) */
const WORD_DROP = 28;
const WORD_OUT = 44;
/** 범위 호가 보이는 시간 */
const REACH_TIME = 0.6;
/** 둘레를 이만큼씩 잘라 밖으로 밀어 범위의 둘레를 만든다(px). */
const REACH_STEP = 16;
/** 연필 호 세 겹: [가운데에서의 크기, 굵기, 첫 토막이 시작하는 각]. 가장 바깥이 실제 범위다. */
const LAYERS = [
  [0.64, 3.2, 0.4],
  [0.82, 2.5, 1.35],
  [1, 2, 2.3],
] as const;
/** 한 겹의 토막 수와 토막 사이의 틈(rad), 한 겹을 나누는 점의 수 */
const ARCS = 4;
const ARC_GAP = 0.34;
const ARC_KNOTS = 96;

/** 둘레의 한 점과 바깥을 보는 길이 1의 방향 */
export interface Rim extends Point {
  nx: number;
  ny: number;
}

export interface Arc {
  points: Point[];
  width: number;
}

/** 닫힐 때 한 번 셈해 두고 옅어지며 사라지는 것 */
export type HabitMark = { age: number; total: number } & (
  { kind: 'neat'; points: Point[]; ticks: Rim[]; center: Point } | { kind: 'hush'; arcs: Arc[] }
);

type EventOf<T extends GameEvent['type']> = Extract<GameEvent, { type: T }>;

/** 닫힌 둘레의 점마다 바깥 방향(어림) */
function rimOf(spots: readonly Point[]): Rim[] {
  const count = spots.length;
  let turn = 0;
  spots.forEach((spot, index) => {
    const next = spots[(index + 1) % count];
    turn += spot.x * next.y - next.x * spot.y;
  });
  const side = turn > 0 ? 1 : -1;
  return spots.map(({ x, y }, index) => {
    const before = spots[(index - 2 + count) % count];
    const after = spots[(index + 2) % count];
    const length = Math.hypot(after.x - before.x, after.y - before.y) || 1;
    return {
      x,
      y,
      nx: ((after.y - before.y) / length) * side,
      ny: (-(after.x - before.x) / length) * side,
    };
  });
}

/** 고리에서 reach만큼 바깥의 둘레. 눈에 잠깐 보이는 범위라 정확할 것은 없다. */
export function outline(points: readonly Point[], reach: number): Point[] {
  return rimOf(resample(points, REACH_STEP)).map(({ x, y, nx, ny }) => ({
    x: x + nx * reach,
    y: y + ny * reach,
  }));
}

/** 범위의 둘레를 가운데에서 줄인 세 겹의 토막들 */
function arcsOf(reach: readonly Point[]): Arc[] {
  const ring = resample(reach, perimeter(reach) / ARC_KNOTS);
  const middle = centroid(ring);
  const count = ring.length;
  const span = count / ARCS;
  const gap = (ARC_GAP / TURN) * count;
  return LAYERS.flatMap(([scale, width, start]) =>
    Array.from({ length: ARCS }, (_, arc) => {
      const from = Math.round((start / TURN) * count + arc * span);
      const points = Array.from({ length: Math.round(span - gap) + 1 }, (_, step) => {
        const spot = ring[(from + step) % count];
        return {
          x: middle.x + (spot.x - middle.x) * scale,
          y: middle.y + (spot.y - middle.y) * scale,
        };
      });
      return { points, width };
    }),
  );
}

/**
 * '반듯!'의 자리: 넓힌 둘레의 오른쪽 바깥, 그은 고리의 위쪽 끝보다 아래.
 * '몇 지움'은 그 끝보다 위에 쓰므로 고리 크기와 글 폭에 상관없이 겹치지 않는다.
 */
function wordSpot(wide: readonly Point[], drawn: readonly Point[]): Point {
  const y = Math.min(...drawn.map((point) => point.y)) + WORD_DROP;
  const level = wide.filter((point) => Math.abs(point.y - y) <= WORD_DROP);
  return {
    x: Math.max(...(level.length > 0 ? level : wide).map((point) => point.x)) + WORD_OUT,
    y,
  };
}

export function addNeat(fx: Effects, { points, drawn }: EventOf<'neat'>, ink: Ink): void {
  const knots = resample(points, NEAT_STEP);
  fx.habits.push({
    kind: 'neat',
    points: [...knots, knots[0]],
    ticks: rimOf(resample(points, perimeter(points) / TICKS).slice(0, TICKS)),
    center: centroid(drawn),
    age: 0,
    total: NEAT_TIME,
  });
  const word = { ...wordSpot(points, drawn), text: '반듯!', size: 26, color: ink.main };
  fx.labels.push({ ...word, age: 0, total: 1.1, badge: true });
}

export function addHush(fx: Effects, event: EventOf<'hush'>, ink: Ink): void {
  const arcs = arcsOf(outline(event.points, HUSH.reach));
  fx.habits.push({ kind: 'hush', arcs, age: 0, total: REACH_TIME });
  const word = { x: event.x, y: event.y, text: '쉿', size: 32, color: ink.main };
  fx.labels.push({ ...word, age: 0, total: 0.9, badge: true });
}

/** 지운 것이 없으면 고리 위에, 있으면 '몇 지움'을 비켜 오른쪽에 */
export function addPop(fx: Effects, { points, kills }: EventOf<'pop'>): void {
  const top = Math.min(...points.map((point) => point.y));
  const xs = points.map((point) => point.x);
  const above = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: top - 12 };
  const at = kills > 0 ? wordSpot(points, points) : above;
  fx.labels.push({ ...at, text: '톡!', size: 24, color: COLOR.ink, age: 0, total: 0.7 });
}

export function addProof(fx: Effects, { x, y }: EventOf<'proof'>): void {
  const word = { x: x - 16, y: y - 16, text: '×2', size: 20, color: COLOR.proof };
  fx.labels.push({ ...word, age: 0, total: 0.9 });
}

export function advanceHabits(marks: HabitMark[], dt: number): HabitMark[] {
  for (const mark of marks) mark.age += dt;
  return marks.filter((mark) => mark.age < mark.total);
}
