/** 지우개 똥 한 조각: 돌돌 말린 통통한 몸, 흑연의 결, 얇은 펜 윤곽. 바닥에 남는 가루가 함께 쓴다. */
import { traceStroke } from './pen-shapes.ts';
import { jitter } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { blit, stamp } from './sprites.ts';
import type { SpriteCache } from './sprites.ts';

/** 옅은 회색 몸과 그보다 진한 윤곽 · 결. 적 · 탄 · 줍는 것보다 튀지 않는다. */
export const CRUMB_FILL = '#d8d3c8';
export const CRUMB_LINE = '#8b8984';

/** 섞어 쓰는 모양: 길이, 휘는 깊이, 가운데 반 굵기(px) */
const SHAPES = [
  [12, 2, 2.6],
  [9, 3, 2.2],
  [14, 1, 2.3],
  [8, 3.6, 2],
] as const;
export const CRUMB_SHAPES = SHAPES.length;
/** 구운 한 조각의 칸 */
const BOX = 22;
/** 윤곽을 이루는 한쪽의 점 수 */
const STEPS = 7;

/** (0, 0) 가운데에 가로로 누운 조각. frame이 다르면 윤곽이 조금 다르다. */
export function paintCrumb(pen: Pen, shape: number, frame: number): void {
  const [length, curl, thick] = SHAPES[shape % SHAPES.length];
  const side = (sign: number): { x: number; y: number }[] =>
    Array.from({ length: STEPS + 1 }, (_, index) => {
      const t = index / STEPS;
      const across = t * 2 - 1;
      const half = 0.5 + thick * Math.sqrt(Math.max(0, 1 - across * across));
      const shake = jitter(shape * 31 + frame * 17 + index + sign * 5) * 0.35;
      return {
        x: (across * length) / 2,
        y: curl * (across * across - 0.5) + sign * half + shake,
      };
    });
  const ring = [...side(-1), ...side(1).reverse()];
  pen.fillStyle = CRUMB_FILL;
  pen.beginPath();
  ring.forEach(({ x, y }) => pen.lineTo(x, y));
  pen.closePath();
  pen.fill();
  pen.fillStyle = CRUMB_LINE;
  pen.beginPath();
  traceStroke(pen, [...ring, ring[0]], 1.1);
  // 말린 자리의 이음새 두 줄
  for (const at of [-0.28, 0.24]) {
    const x = (at * length) / 2;
    const y = curl * (at * at - 0.5);
    traceStroke(
      pen,
      [
        { x: x - 0.9, y: y - thick * 0.7 },
        { x: x + 0.5, y },
        { x: x + 0.9, y: y + thick * 0.6 },
      ],
      0.8,
    );
  }
  pen.fill();
  // 묻어 나온 흑연
  for (let dot = 0; dot < 3; dot += 1) {
    const x = jitter(shape * 7 + dot) * length * 0.35;
    const y = curl * ((x * 2) / length) ** 2 - curl / 2 + jitter(shape * 11 + dot) * thick * 0.5;
    pen.fillRect(x, y, 1, 1);
  }
}

type Placed = Record<'x' | 'y' | 'angle' | 'shape' | 'frame', number>;

const drawnCrumb = (shape: number, frame: number) => ({
  key: `crumb:${shape}:${frame}`,
  size: BOX,
  paint: (brush: Pen) => paintCrumb(brush, shape, frame),
});

/** 구워 둔 조각을 (x, y)에 돌려 찍는다. */
export function stampCrumb(pen: Pen, sprites: SpriteCache, placed: Placed): void {
  const { x, y, angle, shape, frame } = placed;
  pen.save();
  pen.translate(x, y);
  pen.rotate(angle);
  stamp(pen, sprites, drawnCrumb(shape, frame));
  pen.restore();
}

/** 한 번에 많이 찍을 때. 돌린 모습을 구워 두므로 훨씬 싸다. 세계 변환에서만 부른다. */
export function blitCrumb(pen: Pen, sprites: SpriteCache, placed: Placed): void {
  const { angle, shape, frame } = placed;
  blit(pen, sprites, placed, { ...drawnCrumb(shape, frame), angle });
}
