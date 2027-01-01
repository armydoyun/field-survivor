/** 캐릭터의 버릇의 연출: 제도사의 바깥 둘레와 '반듯!', 사서의 '쉿'과 범위 점선, 멈춘 적의 '…'. */
import { HUSH } from '../data/habits.ts';
import type { GameEvent, Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import type { Effects } from './effects.ts';
import type { Ink } from './ink.ts';
import { grain } from './grain.ts';
import { COLOR } from './palette.ts';
import { traceDashes, traceStroke, wobbledLine } from './pen-shapes.ts';
import type { Scene } from './scene.ts';
import { disc } from './sketch.ts';

/** 바깥 둘레를 다시 긋는 마디의 길이(px). 성글어야 흔들림이 얹힌다. */
const NEAT_STEP = 24;
/** 바깥 둘레를 다시 긋는 데 걸리는 시간 · 남아 있는 시간 */
const DRAW_TIME = 0.16;
const NEAT_TIME = 1;
/** '반듯!'을 그은 고리의 위쪽 끝에서 내리는 거리 · 둘레에서 바깥으로 띄우는 거리(px) */
const WORD_DROP = 28;
const WORD_OUT = 44;
/** 범위 점선이 보이는 시간 */
const REACH_TIME = 0.6;
/** 둘레를 이만큼씩 잘라 밖으로 밀어 점선을 만든다(px). */
const REACH_STEP = 16;

/** 닫힐 때 한 번 셈해 두고 옅어지며 사라지는 둘레 */
export interface HabitMark {
  kind: 'neat' | 'hush';
  points: Point[];
  age: number;
  total: number;
}

type EventOf<T extends GameEvent['type']> = Extract<GameEvent, { type: T }>;

/** 닫힌 둘레를 고른 간격의 점으로 */
function resample(points: readonly Point[], step: number): Point[] {
  const spots: Point[] = [];
  // 다음 점까지 남은 길이
  let due = 0;
  let from = points[points.length - 1];
  for (const to of points) {
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    for (; due < length; due += step) {
      const ratio = due / length;
      spots.push({ x: from.x + (to.x - from.x) * ratio, y: from.y + (to.y - from.y) * ratio });
    }
    due -= length;
    from = to;
  }
  return spots;
}

/** 고리에서 reach만큼 바깥의 둘레(어림). 눈에 잠깐 보이는 범위라 정확할 것은 없다. */
export function outline(points: readonly Point[], reach: number): Point[] {
  const spots = resample(points, REACH_STEP);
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
      x: x + ((after.y - before.y) / length) * side * reach,
      y: y - ((after.x - before.x) / length) * side * reach,
    };
  });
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
  fx.habits.push({ kind: 'neat', points: [...knots, knots[0]], age: 0, total: NEAT_TIME });
  const word = { ...wordSpot(points, drawn), text: '반듯!', size: 26, color: ink.main };
  fx.labels.push({ ...word, age: 0, total: 1.1, badge: true });
}

export function addHush(fx: Effects, event: EventOf<'hush'>, ink: Ink): void {
  const points = outline(event.points, HUSH.reach);
  fx.habits.push({ kind: 'hush', points, age: 0, total: REACH_TIME });
  const word = { x: event.x, y: event.y, text: '쉿', size: 32, color: ink.main };
  fx.labels.push({ ...word, age: 0, total: 0.9, badge: true });
}

export function advanceHabits(marks: HabitMark[], dt: number): HabitMark[] {
  for (const mark of marks) mark.age += dt;
  return marks.filter((mark) => mark.age < mark.total);
}

/** 바깥 둘레: 한 바퀴 휙 긋고 옅어진다. */
function drawNeat(scene: Scene, { points, age, total }: HabitMark): void {
  const { pen, ink } = scene;
  const drawn = Math.max(2, Math.ceil(points.length * Math.min(1, age / DRAW_TIME)));
  const frame = boilFrame(scene);
  const path = points
    .slice(1, drawn)
    .flatMap((knot, index) => wobbledLine(points[index], knot, frame, 1.2));
  pen.globalAlpha = 0.55 * Math.min(1, (total - age) * 3);
  pen.fillStyle = grain(pen, ink.main, 0.34);
  pen.beginPath();
  traceStroke(pen, path, 3.5);
  pen.fill();
  pen.globalAlpha = 1;
}

/** 범위 점선: 잠깐 보였다 사라진다. 깜빡이지 않고 한 번에 옅어진다. */
function drawReach(scene: Scene, { points, age, total }: HabitMark): void {
  const { pen } = scene;
  const path = [...points, points[0]];
  pen.globalAlpha = 0.6 * (1 - age / total);
  pen.fillStyle = COLOR.inkSoft;
  pen.beginPath();
  traceDashes(pen, path, { dash: 12, gap: 10, width: 2 });
  pen.fill();
  pen.globalAlpha = 1;
}

export function drawHabits(scene: Scene, marks: readonly HabitMark[]): void {
  for (const mark of marks) {
    if (mark.kind === 'neat') drawNeat(scene, mark);
    else drawReach(scene, mark);
  }
}

/** 멈춘 적 머리 위의 '…' */
export function drawEllipsis(scene: Scene, at: Point, radius: number): void {
  const { pen } = scene;
  const y = at.y - radius - 8;
  pen.fillStyle = COLOR.ink;
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = 2;
  for (const step of [-1, 0, 1]) {
    disc(pen, at.x + step * 7, y, 2.2);
    pen.stroke();
    pen.fill();
  }
}
