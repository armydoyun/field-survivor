/** 원고지의 그림 표시: 괄호 적을 싼 괄호, 벗겨져 날아가는 괄호, 터진 자리의 잉크 얼룩. */
import type { Enemy, Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { COLOR } from './palette.ts';
import { bendOf } from './pen-sprite.ts';
import type { Scene } from './scene.ts';
import { disc, jitter, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit } from './sprites.ts';

/** 한 번 남았다 옅어지는 것. parens의 radius는 적의, blot은 터진 범위의 반지름이다. */
export interface InkMark extends Point {
  kind: 'parens' | 'blot';
  radius: number;
  age: number;
  total: number;
}

export function advanceInkMarks(marks: InkMark[], dt: number): InkMark[] {
  for (const mark of marks) mark.age += dt;
  return marks.filter((mark) => mark.age < mark.total);
}

/** 괄호 한 짝. side가 -1이면 여는 괄호. 끝이 둥글다. */
function paintParen(pen: Pen, radius: number, side: number, frame: number): void {
  const tip = side * radius * 0.72;
  const belly = side * radius * (1.38 + jitter(frame * 11 + side) * 0.06);
  pen.beginPath();
  pen.moveTo(tip, -radius * 1.05);
  pen.quadraticCurveTo(belly, jitter(frame + side) * 1.2, tip, radius * 1.05);
  pen.stroke();
}

/** 아직 벗기지 않은 괄호 */
export function drawParens(scene: Scene, enemy: Enemy, at: Point, ink: string): void {
  if (enemy.type !== 'paren' || enemy.memory.bare) return;
  const { radius } = enemy;
  const frame = boilFrame(scene, enemy.id);
  blit(scene.pen, scene.sprites, at, {
    key: `parens:${radius}:${frame}:${ink}`,
    size: radius * 3 + 8,
    bend: bendOf(radius),
    paint(brush) {
      brush.strokeStyle = ink;
      brush.lineWidth = 2.6;
      brush.lineCap = 'round';
      for (const side of [-1, 1]) paintParen(brush, radius, side, frame);
    },
  });
}

/** 벗겨진 괄호는 양옆으로 벌어지며 옅어진다. */
function drawShed(pen: Pen, mark: InkMark, frame: number): void {
  const progress = mark.age / mark.total;
  pen.globalAlpha = 1 - progress;
  pen.strokeStyle = COLOR.ink;
  pen.lineWidth = 2.4;
  pen.lineCap = 'round';
  for (const side of [-1, 1]) {
    pen.save();
    pen.translate(mark.x + side * mark.radius * 1.6 * Math.sqrt(progress), mark.y);
    pen.rotate(side * progress * 0.7);
    paintParen(pen, mark.radius, side, frame);
    pen.restore();
  }
}

/** 둥근 잉크 얼룩: 가운데 큰 방울과 둘레의 작은 방울 */
function drawBlot(pen: Pen, mark: InkMark, frame: number): void {
  const progress = mark.age / mark.total;
  pen.globalAlpha = 0.4 * (1 - progress * progress);
  pen.fillStyle = COLOR.dangerDark;
  pen.save();
  pen.translate(mark.x, mark.y);
  wobblyCircle(pen, mark.radius * 0.38, 0.12, frame * 13 + 5, 18);
  pen.fill();
  for (let drop = 0; drop < 9; drop += 1) {
    const angle = (drop / 9) * Math.PI * 2 + jitter(drop * 3.1) * 0.6;
    const reach = mark.radius * (0.55 + jitter(drop * 7.7) * 0.18);
    const size = mark.radius * (0.09 + jitter(drop * 5.3) * 0.05);
    disc(pen, Math.cos(angle) * reach, Math.sin(angle) * reach, size);
    pen.fill();
  }
  pen.restore();
}

export function drawInkMarks(scene: Scene, marks: readonly InkMark[]): void {
  const { pen } = scene;
  const frame = scene.settings.reducedEffects ? 0 : boilFrame(scene);
  for (const mark of marks) {
    if (mark.kind === 'parens') drawShed(pen, mark, frame);
    else drawBlot(pen, mark, frame);
  }
  pen.globalAlpha = 1;
}
