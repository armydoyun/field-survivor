/** 버릇이 종이에 남기는 둘레: 제도사의 바깥 둘레와 자 눈금 · 십자, 사서의 범위를 보이는 연필 호. */
import { boilFrame } from './boil.ts';
import { grain } from './grain.ts';
import type { HabitMark } from './habit-marks.ts';
import { COLOR } from './palette.ts';
import { traceStroke, wobbled, wobbledLine } from './pen-shapes.ts';
import type { Scene } from './scene.ts';

type MarkOf<K extends HabitMark['kind']> = Extract<HabitMark, { kind: K }>;

/** 바깥 둘레를 다시 긋는 데 걸리는 시간. 눈금과 십자는 그다음에 선다. */
const DRAW_TIME = 0.16;
/** 눈금: 둘레에서 떨어진 거리 · 끝 · 네 번째마다의 끝, 굵기(px) */
const TICK_FROM = 4;
const TICK_TO = 9;
const LONG_TO = 14;
const LONG_EVERY = 4;
const TICK_WIDTH = 1.6;
const LONG_WIDTH = 2.4;
/** 십자의 팔 길이(px) */
const CROSS = 11;
/** 눈금 · 십자 · 호가 장마다 흔들리는 폭(px) */
const SHIVER = 0.6;

/** 자 눈금: 둘레 모양을 따라 바깥으로 선다. */
function drawTicks(scene: Scene, { ticks, center }: MarkOf<'neat'>, frame: number): void {
  const { pen } = scene;
  pen.beginPath();
  ticks.forEach(({ x, y, nx, ny }, index) => {
    const long = index % LONG_EVERY === 0;
    const to = long ? LONG_TO : TICK_TO;
    const from = { x: x + nx * TICK_FROM, y: y + ny * TICK_FROM };
    const end = { x: x + nx * to, y: y + ny * to };
    traceStroke(pen, wobbledLine(from, end, frame, SHIVER, 3), long ? LONG_WIDTH : TICK_WIDTH);
  });
  for (const [dx, dy] of [
    [CROSS, 0],
    [0, CROSS],
  ]) {
    const from = { x: center.x - dx, y: center.y - dy };
    const end = { x: center.x + dx, y: center.y + dy };
    traceStroke(pen, wobbledLine(from, end, frame, SHIVER, 4), LONG_WIDTH);
  }
  pen.fill();
}

/** 바깥 둘레: 한 바퀴 휙 긋고 눈금을 세운 뒤 옅어진다. */
function drawNeat(scene: Scene, mark: MarkOf<'neat'>): void {
  const { points, age, total } = mark;
  const { pen, ink } = scene;
  const drawn = Math.max(2, Math.ceil(points.length * Math.min(1, age / DRAW_TIME)));
  const frame = boilFrame(scene);
  // 토막마다 이어 붙이면 이음새가 끊겨 보인다. 점을 촘촘히 두고 한 획으로 긋는다.
  const path = wobbled(points.slice(0, drawn), frame, 1.2);
  pen.globalAlpha = 0.55 * Math.min(1, (total - age) * 3);
  pen.fillStyle = grain(pen, ink.main, 0.34);
  pen.beginPath();
  traceStroke(pen, path, 3.5);
  pen.fill();
  if (age >= DRAW_TIME) drawTicks(scene, mark, frame);
  pen.globalAlpha = 1;
}

/** 범위의 연필 호: 잠깐 보였다 사라진다. 깜빡이지 않고 한 번에 옅어진다. */
function drawReach(scene: Scene, { arcs, age, total }: MarkOf<'hush'>): void {
  const { pen } = scene;
  const frame = boilFrame(scene);
  pen.globalAlpha = 0.6 * (1 - age / total);
  pen.fillStyle = grain(pen, COLOR.inkSoft, 0.34);
  pen.beginPath();
  for (const { points, width } of arcs) traceStroke(pen, wobbled(points, frame, SHIVER), width);
  pen.fill();
  pen.globalAlpha = 1;
}

export function drawHabits(scene: Scene, marks: readonly HabitMark[]): void {
  for (const mark of marks) {
    if (mark.kind === 'neat') drawNeat(scene, mark);
    else drawReach(scene, mark);
  }
}
