/** 질감: 볼펜 선과 펜 낙서의 결. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_SETTINGS } from '../src/data/settings.ts';
import { advanceEffects, createEffects } from '../src/render/effects.ts';
import { consumeEvents } from '../src/render/effect-events.ts';
import { hatchLines } from '../src/render/loop-hatch.ts';
import { RESIDUE_LIMIT, RESIDUE_TIME } from '../src/render/loop-residue.ts';
import { isInside } from '../src/sim/geometry.ts';
import { foe, loopEvents } from '../tools/look/state.ts';
import { boilFrame } from '../src/render/boil.ts';
import type { Scene } from '../src/render/scene.ts';
import { drawHighlight } from '../src/render/highlighter.ts';
import { COLOR } from '../src/render/palette.ts';
import { inkPools } from '../src/render/pen-line.ts';
import { penSpots, pressureAt } from '../src/render/pen-stroke.ts';
import { bendOf, roughen } from '../src/render/pen-sprite.ts';
import { paintPuddle } from '../src/render/puddle.ts';
import { createRenderer } from '../src/render/index.ts';
import type { Pen } from '../src/render/sketch.ts';
import type { Point } from '../src/sim/types.ts';
import { installCanvas } from './canvas.ts';
import { emptyRun } from './helpers.ts';

/** 오른쪽으로 가다 아래로 꺾은 길 */
const PATH: Point[] = [
  ...Array.from({ length: 40 }, (_, index) => ({ x: index * 6, y: 0 })),
  ...Array.from({ length: 40 }, (_, index) => ({ x: 234, y: (index + 1) * 6 })),
];
const EVEN = { tail: 4, head: 4 };
const place = ({ x, y }: Point) => `${x},${y}`;

test('꼬리가 잘려도 남은 선의 자리와 굵기는 그대로다', () => {
  const before = new Map(penSpots(PATH, EVEN).map((spot) => [place(spot), spot]));
  const after = penSpots(PATH.slice(10), EVEN).slice(3);
  assert.ok(after.length > 50);
  for (const spot of after) assert.deepEqual(before.get(place(spot)), spot);
  const pools = (points: Point[]) => inkPools(points).map((index) => place(points[index]));
  assert.deepEqual(pools(PATH.slice(10)), pools(PATH));
});

test('필압은 눈에 띄게 달라지지만 선이 사라지거나 뭉치지 않는다', () => {
  const rates = Array.from({ length: 400 }, (_, index) => pressureAt(index * 7, index * 3));
  assert.ok(Math.min(...rates) >= 0.6 - 1e-9 && Math.max(...rates) <= 1.4 + 1e-9);
  assert.ok(Math.max(...rates) - Math.min(...rates) > 0.5);
});

test('잉크는 크게 꺾인 한 곳에만 고이고, 점이 몇 개뿐인 선도 그린다', () => {
  const [pool, ...rest] = inkPools(PATH).map((index) => PATH[index]);
  assert.equal(rest.length, 0);
  assert.ok(Math.hypot(pool.x - 234, pool.y) <= 6);
  assert.deepEqual(inkPools(PATH.slice(0, 40)), []);
  for (const count of [1, 2, 3]) {
    const spots = penSpots(PATH.slice(0, count), EVEN);
    assert.ok(spots.every((spot) => Object.values(spot).every(Number.isFinite)));
  }
});

test('쉬는 동안의 선에는 볼펜의 진한 색이 없다', () => {
  const colorsAt = (cooldown: number) => {
    const { canvas, painted } = installCanvas();
    const renderer = createRenderer(canvas);
    renderer.resize(1);
    const state = emptyRun();
    Object.assign(state.trail, { points: PATH.map((point) => ({ ...point })), length: 470 });
    state.trail.cooldown = cooldown;
    renderer.draw(state, 1, DEFAULT_SETTINGS);
    return [...painted.colors].filter((color) => color.startsWith('rgb('));
  };
  assert.ok(colorsAt(0).length > 3);
  assert.deepEqual(colorsAt(1), []);
});

const SIZE = 40;
/** 가운데 20×20을 한 색으로 칠한 그림 */
function square(color: string): Uint8ClampedArray {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4);
  const rgb = [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16));
  for (let y = 10; y < 30; y += 1) {
    for (let x = 10; x < 30; x += 1) data.set([...rgb, 255], (y * SIZE + x) * 4);
  }
  return data;
}
const rough = { scale: 1, bend: bendOf(20) };
/** 가장자리에서 떨어진 안쪽의 불투명도 */
function inside(data: Uint8ClampedArray): number[] {
  const list: number[] = [];
  for (let y = 13; y < 27; y += 1) {
    for (let x = 13; x < 27; x += 1) list.push(data[(y * SIZE + x) * 4 + 3]);
  }
  return list;
}

test('낱알은 진한 선에서만 빠지고, 위험의 빨강과 옅은 면은 또렷하다', () => {
  for (const color of [COLOR.ink, COLOR.mine]) {
    const alphas = inside(roughen(square(color), SIZE, rough));
    assert.ok(
      alphas.some((alpha) => alpha < 240),
      color,
    );
    assert.ok(Math.min(...alphas) > 120, color);
  }
  for (const color of [COLOR.danger, COLOR.dangerDark, COLOR.paperBright, COLOR.flash]) {
    assert.ok(
      inside(roughen(square(color), SIZE, rough)).every((alpha) => alpha >= 254),
      color,
    );
  }
});

test('결은 윤곽을 1px 안에서만 휘고 색을 바꾸지 않는다', () => {
  const data = roughen(square(COLOR.ink), SIZE, rough);
  let edges = 0;
  for (let index = 0; index < SIZE * SIZE; index += 1) {
    const [x, y] = [index % SIZE, Math.floor(index / SIZE)];
    const alpha = data[index * 4 + 3];
    if (alpha === 0) continue;
    assert.ok(x >= 8 && x < 32 && y >= 8 && y < 32);
    if (x < 10 || x >= 30 || y < 10 || y >= 30) edges += 1;
    if (alpha > 200) assert.ok(Math.abs(data[index * 4] - 0x23) <= 1);
  }
  assert.ok(edges > 0);
});

test('라인 보일의 세 장은 윤곽만 다르고 크기와 중심은 같다', () => {
  const disc = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let y = 0; y < SIZE; y += 1) {
    for (let x = 0; x < SIZE; x += 1) {
      if (Math.hypot(x + 0.5 - SIZE / 2, y + 0.5 - SIZE / 2) <= 9) {
        disc.set([214, 69, 69, 255], (y * SIZE + x) * 4);
      }
    }
  }
  const measure = (data: Uint8ClampedArray) => {
    let [area, sumX, sumY] = [0, 0, 0];
    for (let index = 0; index < SIZE * SIZE; index += 1) {
      const alpha = data[index * 4 + 3] / 255;
      area += alpha;
      sumX += alpha * (index % SIZE);
      sumY += alpha * Math.floor(index / SIZE);
    }
    return { area, x: sumX / area, y: sumY / area };
  };
  const frames = [0, 1, 2].map((frame) =>
    roughen(disc, SIZE, { scale: 1, bend: 0.01, boil: { frame, reach: 9 } }),
  );
  const still = measure(disc);
  for (const [index, data] of frames.entries()) {
    assert.notDeepEqual(data, frames[(index + 1) % 3]);
    const now = measure(data);
    assert.ok(Math.abs(now.area / still.area - 1) < 0.03, `${now.area}`);
    assert.ok(Math.hypot(now.x - still.x, now.y - still.y) < 0.15, `${now.x} ${now.y}`);
  }
});

test('라인 보일은 개체마다 박자가 어긋나고, 이펙트 줄이기면 멈춘다', () => {
  const at = (clock: number, reducedEffects: boolean, seed: number) => {
    const settings = { ...DEFAULT_SETTINGS, reducedEffects };
    return boilFrame({ clock, settings } as Scene, seed);
  };
  assert.deepEqual(new Set([0, 0.2, 0.4].map((clock) => at(clock + 0.01, false, 0))).size, 3);
  assert.ok(new Set([0, 1, 2, 3, 4].map((seed) => at(0.1, false, seed))).size > 1);
  assert.deepEqual(new Set([0, 0.2, 0.4].map((clock) => at(clock, true, 5))), new Set([0]));
});

test('작은 낙서는 덜 휜다', () => {
  assert.ok(bendOf(9) < bendOf(14));
  assert.equal(bendOf(14), bendOf(64));
});

/** 그은 점의 자리만 모으는 붓. 옮기거나 돌리지 않는 그림에만 쓴다. */
function tracingPen() {
  const points: [number, number][] = [];
  const note = (x: number, y: number) => points.push([x, y]);
  const curve = (_cx: number, _cy: number, x: number, y: number) => note(x, y);
  const known: Record<string, unknown> = {
    globalAlpha: 1,
    moveTo: note,
    lineTo: note,
    quadraticCurveTo: curve,
  };
  const pen = new Proxy(known, { get: (target, key: string) => target[key] ?? (() => {}) });
  return { points, pen: pen as unknown as Pen };
}

test('형광펜은 판정 너비를 넘지 않고, 기운 양 끝의 한가운데가 판정의 끝이다', () => {
  for (const drawn of [0.1, 0.5, 1]) {
    const { points, pen } = tracingPen();
    drawHighlight(pen, { length: 220, width: 52, drawn, alpha: 1, seed: 7 });
    for (const [, y] of points) assert.ok(Math.abs(y) <= 26.001, `${y}`);
    const xs = points.map(([x]) => x);
    const reach = 220 * drawn;
    assert.ok(Math.abs(Math.min(...xs) + Math.max(...xs) - reach) < 0.001, `${drawn}`);
    assert.ok(Math.max(...xs) - reach < 26 * 0.3);
  }
});

test('웅덩이의 번진 자국은 피해 범위 안에 있다', () => {
  for (const radius of [30, 65, 120]) {
    for (const frame of [0, 1, 2]) {
      const { points, pen } = tracingPen();
      paintPuddle(pen, radius, frame);
      assert.ok(points.length > 0);
      for (const [x, y] of points) assert.ok(Math.hypot(x, y) <= radius, `${radius}: ${x} ${y}`);
    }
  }
});

test('올가미의 빗금은 오목한 고리에서도 안에만 있다', () => {
  const loop = [
    { x: 0, y: 0 },
    { x: 200, y: 0 },
    { x: 200, y: 160 },
    { x: 100, y: 50 },
    { x: 0, y: 160 },
  ];
  for (const lean of [-0.8, 0.8]) {
    const lines = hatchLines(loop, lean);
    assert.ok(lines.length > 15);
    for (const [from, to] of lines) {
      for (const part of [0.001, 0.25, 0.5, 0.75, 0.999]) {
        const x = from.x + (to.x - from.x) * part;
        const y = from.y + (to.y - from.y) * part;
        assert.ok(isInside({ x, y }, loop), `${x} ${y}`);
      }
    }
  }
});

test('지운 자국은 셋까지 2.5초쯤 남는다. 헛친 고리와 이펙트 줄이기에는 없다', () => {
  const state = emptyRun();
  const caught = loopEvents([foe('dust', 0, 0)], 100);
  const after = (events: typeof caught, times: number, settings = DEFAULT_SETTINGS) => {
    const fx = createEffects();
    for (let time = 0; time < times; time += 1) consumeEvents(fx, events, state, settings);
    for (let time = 0; time < 1; time += 0.02) advanceEffects(fx, 0.02);
    return fx;
  };
  const fx = after(caught, 5);
  assert.equal(fx.residues.length, RESIDUE_LIMIT);
  assert.equal(RESIDUE_TIME, 2.5);
  for (let time = 0; time < RESIDUE_TIME; time += 0.02) advanceEffects(fx, 0.02);
  assert.equal(fx.residues.length, 0);
  assert.equal(after(caught, 1, { ...DEFAULT_SETTINGS, reducedEffects: true }).residues.length, 0);
  assert.equal(after(loopEvents([], 100), 1).residues.length, 0);
});
