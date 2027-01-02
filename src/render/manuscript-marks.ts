/** 원고지의 그림 표시: 괄호와 벗겨지는 괄호, 말줄임표의 눈, 선을 타는 속도선, 터진 자리의 얼룩(올가미의 잉크 튐도 이 그림이다). */
import type { Enemy, Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { COLOR } from './palette.ts';
import { bendOf } from './pen-sprite.ts';
import type { Scene } from './scene.ts';
import { disc, jitter, line, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit } from './sprites.ts';

/** 한 번 남았다 옅어지는 것. parens의 radius는 적의, blot은 터진 범위의 반지름이다. */
export interface InkMark extends Point {
  kind: 'parens' | 'blot';
  radius: number;
  age: number;
  total: number;
  /** 얼룩의 색. 없으면 터진 자리의 색 */
  color?: string;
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
function drawParens(scene: Scene, enemy: Enemy, at: Point, ink: string): void {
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

/** 말줄임표의 앞장선 점만 눈을 뜬다. */
function drawEyes(scene: Scene, enemy: Enemy, at: Point): void {
  const { radius } = enemy;
  blit(scene.pen, scene.sprites, at, {
    key: `dot-eyes:${radius}`,
    size: radius * 2 + 4,
    paint(brush) {
      brush.fillStyle = COLOR.paperBright;
      for (const side of [-1, 1]) {
        disc(brush, side * radius * 0.29 + radius * 0.06, -radius * 0.08, radius * 0.17);
        brush.fill();
      }
    },
  });
}

/** 선을 타는 흘림 글씨의 뒤에 긋는 속도선 셋 */
function drawRush(scene: Scene, enemy: Enemy, at: Point): void {
  const { pen } = scene;
  const { radius, angle } = enemy;
  const frame = boilFrame(scene, enemy.id);
  pen.save();
  pen.translate(at.x, at.y);
  pen.rotate(angle);
  // 왼쪽으로 갈 때도 몸처럼 선의 위쪽에 둔다.
  pen.scale(1, Math.cos(angle) < 0 ? -1 : 1);
  pen.globalAlpha = 0.5;
  pen.strokeStyle = COLOR.inkSoft;
  pen.lineWidth = 2;
  pen.lineCap = 'round';
  for (let row = 0; row < 3; row += 1) {
    const y = -radius * (0.15 + row * 0.5) + jitter(frame + row) * 1.2;
    const from = -radius * (2 + row * 0.2);
    line(pen, from, y, from - radius * (1.5 - row * 0.2), y);
  }
  pen.restore();
}

/** 원고지 적의 몸에 덧그리는 것 */
export function drawManuscriptMarks(scene: Scene, enemy: Enemy, at: Point, ink: string): void {
  if (enemy.type === 'paren' && !enemy.memory.bare) drawParens(scene, enemy, at, ink);
  if (enemy.type === 'ellipsis' && enemy.memory.lead) drawEyes(scene, enemy, at);
  if (enemy.type === 'cursive' && enemy.memory.riding) drawRush(scene, enemy, at);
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
  pen.fillStyle = mark.color ?? COLOR.dangerDark;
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
