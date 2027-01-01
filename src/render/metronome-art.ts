/** 오선지의 최종 보스 '메트로놈'의 그림. 몸은 구워 두고, 추는 기울기대로 돌려 찍는다. */
import type { Enemy, Point } from '../sim/types.ts';
import type { FoePainter } from './enemy-art.ts';
import { COLOR } from './palette.ts';
import { bendOf } from './pen-sprite.ts';
import type { Scene } from './scene.ts';
import { disc, jitter, line } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';
import { putWorn } from './worn-layers.ts';
import type { Worn } from './worn-layers.ts';

/** 추가 도는 축의 높이와, 끝까지 기울었을 때의 각(라디안) */
const PIVOT = 0.25;
const FULL_TILT = 0.72;
const ROD = 1.45;

/** 위가 좁은 사다리꼴. corner는 윗모서리를 굴리는 반지름 */
function trapezoid(
  pen: Pen,
  [topHalf, top]: readonly [number, number],
  [baseHalf, base]: readonly [number, number],
  corner: number,
): void {
  pen.beginPath();
  pen.moveTo(-baseHalf, base);
  pen.arcTo(-topHalf, top, topHalf, top, corner);
  pen.arcTo(topHalf, top, baseHalf, base, corner);
  pen.lineTo(baseHalf, base);
  pen.closePath();
}

export const metronome: FoePainter = (pen, radius, frame, ink) => {
  const at = (x: number, y: number) =>
    [x * radius + jitter(frame * 5 + x * 9) * 0.8, y * radius] as const;
  pen.strokeStyle = ink;
  pen.fillStyle = COLOR.wood;
  pen.lineWidth = 3.4;
  trapezoid(pen, at(0.3, -0.95), at(0.72, 0.95), radius * 0.2);
  pen.fill();
  pen.stroke();
  pen.fillStyle = COLOR.paperBright;
  pen.lineWidth = 1.8;
  trapezoid(pen, at(0.19, -0.7), at(0.36, 0.22), radius * 0.06);
  pen.fill();
  pen.stroke();
  pen.strokeStyle = COLOR.inkSoft;
  pen.lineWidth = 1.4;
  for (let mark = 0; mark < 5; mark += 1) {
    const y = (-0.52 + mark * 0.15) * radius;
    line(pen, -radius * 0.1, y, radius * 0.1, y);
  }
  pen.fillStyle = ink;
  for (const side of [-1, 1]) {
    disc(pen, side * radius * 0.26, radius * 0.5, radius * 0.085);
    pen.fill();
  }
  pen.strokeStyle = ink;
  pen.lineWidth = 3;
  line(pen, -radius * 0.2, radius * 0.7, radius * 0.2, radius * 0.7);
};

/** 추. 결이 몸과 같도록 한 번 구워 돌린다. worn은 몸이 입은 것이다. */
export function drawPendulum(
  scene: Scene,
  enemy: Enemy,
  at: Point,
  ink: string,
  worn: Worn | null,
): void {
  const { pen, sprites } = scene;
  const { radius } = enemy;
  pen.save();
  pen.translate(at.x, at.y + PIVOT * radius);
  pen.rotate((enemy.memory.tilt ?? 0) * FULL_TILT);
  const rod = {
    key: `pendulum:${radius}:${ink}`,
    size: radius * ROD * 2 + 12,
    bend: bendOf(radius),
    paint(brush: Pen) {
      brush.strokeStyle = ink;
      brush.lineWidth = 3.2;
      line(brush, 0, 0, 0, -radius * ROD);
      brush.fillStyle = COLOR.steel;
      brush.lineWidth = 2.4;
      const [wide, high] = [radius * 0.34, radius * 0.26];
      brush.beginPath();
      brush.roundRect(-wide / 2, -radius * ROD * 0.72 - high / 2, wide, high, 4);
      brush.fill();
      brush.stroke();
      brush.fillStyle = ink;
      disc(brush, 0, 0, radius * 0.07);
      brush.fill();
    },
  };
  // 그림의 가운데가 축이라 적 가운데는 그만큼 위다.
  const fit = { reach: radius * ROD, radius, centerY: -PIVOT * radius };
  putWorn(pen, worn, fit, (finish, slice) =>
    stamp(pen, sprites, finish ? { ...rod, finish } : rod, slice),
  );
  pen.restore();
}
