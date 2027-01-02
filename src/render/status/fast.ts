/** 빨라짐: 몸 뒤의 속도선 두 줄. 끝날 때는 깜빡이지 않고 짧아진다. */
import type { Point } from '../../sim/types.ts';
import { boilFrame } from '../boil.ts';
import { grain } from '../grain.ts';
import type { Ink } from '../ink.ts';
import { COLOR } from '../palette.ts';
import { wobbledLine } from '../pen-shapes.ts';
import { penSpots, traceRibbon } from '../pen-stroke.ts';
import type { Scene } from '../scene.ts';
import type { Pen } from '../sketch.ts';
import { blit } from '../sprites.ts';

/** 마지막 이만큼(초) 동안 길이가 0까지 줄어든다. */
const SHRINK = 0.3;
/** 줄어드는 길이를 이만큼의 단계로 나눠 굽는다. */
const STEPS = 10;
/** 몸 가운데에서 선의 몸 쪽 끝까지: 반지름 + 이만큼(흰 후광 바로 밖) */
const GAP = 11.5;
/** 두 줄: [옆으로 비킨 거리, 길이, 더 뒤로 물린 거리]. 반지름의 배 */
const LINES = [
  [-1.2, 1.9, 0],
  [1.2, 1.6, 0.2],
] as const;

/** 바라보는 쪽이 +x인 좌표에 두 줄을 긋는다. 먼 끝이 가늘고 몸 쪽이 굵다. */
function paintLines(
  pen: Pen,
  { radius, ratio, frame, ink }: { radius: number; ratio: number; frame: number; ink: Ink },
): void {
  const strokes = LINES.map(([side, length, back]) => {
    const near = -(radius + GAP + back * radius);
    const y = side * radius;
    return wobbledLine({ x: near - length * radius * ratio, y }, { x: near, y }, frame, 0.9, 4);
  });
  // 흰 가장자리를 먼저 다 깔고 그 위에 선 색을 칠한다.
  for (const [color, tail, head] of [
    [COLOR.paperBright, 2, 5.6],
    [grain(pen, ink.main, 0.24), 0.4, 3.4],
  ] as const) {
    pen.fillStyle = color;
    pen.beginPath();
    for (const points of strokes) traceRibbon(pen, penSpots(points, { tail, head }));
    pen.fill();
  }
}

/** facing: 바라보는 방향(단위 벡터) · left: 남은 시간(초) */
export function drawSpeedLines(
  scene: Scene,
  at: Point,
  { radius, facing, left }: { radius: number; facing: Point; left: number },
): void {
  const step = Math.ceil(Math.min(1, left / SHRINK) * STEPS);
  if (step <= 0) return;
  const frame = boilFrame(scene);
  const reach = radius * 3.5 + GAP;
  blit(scene.pen, scene.sprites, at, {
    key: `fast:${radius}:${frame}:${step}:${scene.ink.main}`,
    size: reach * 2 + 8,
    angle: Math.atan2(facing.y, facing.x),
    paint: (brush) => paintLines(brush, { radius, ratio: step / STEPS, frame, ink: scene.ink }),
  });
}
