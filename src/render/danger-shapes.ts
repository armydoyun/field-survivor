/** 적의 위험 모양(원 · 부채 · 띠)의 흔들린 둘레. 모서리가 둥글어지지 않게 변마다 따로 긋는다. */
import type { Hazard, Point } from '../sim/types.ts';
import { cachedPath } from './path-cache.ts';
import { traceDashes, traceStroke, wobbledArc, wobbledLine } from './pen-shapes.ts';
import { TURN, bandPath, disc, fanPath } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 테두리의 점 사이(px) */
const OUTLINE_GAP = 12;

export type DangerShape = Hazard['shape'];

/** (0, 0)에 놓고 띠와 부채는 오른쪽을 보는 변들 */
export function dangerEdges(shape: DangerShape, frame: number): Point[][] {
  const gap = OUTLINE_GAP;
  if (shape.type === 'circle') {
    // 끝을 조금 겹쳐 이음매가 파이지 않게 한다.
    return [wobbledArc(shape.radius, 0, TURN * 1.01, frame, undefined, gap)];
  }
  if (shape.type === 'fan') {
    const { radius } = shape;
    const arc = wobbledArc(radius, -shape.half, shape.half, frame, undefined, gap);
    const center = { x: 0, y: 0 };
    return [
      wobbledLine(center, arc[0], frame, undefined, gap),
      arc,
      wobbledLine(arc[arc.length - 1], center, frame, undefined, gap),
    ];
  }
  const { length } = shape;
  const half = shape.width / 2;
  const corners = [
    { x: 0, y: -half },
    { x: length, y: -half },
    { x: length, y: half },
    { x: 0, y: half },
  ];
  return corners.map((from, index) =>
    wobbledLine(from, corners[(index + 1) % 4], frame, undefined, gap),
  );
}

/** 그 자리와 방향에 맞춘 좌표에서 그린다. */
export function placed(pen: Pen, at: Point, shape: DangerShape, draw: () => void): void {
  pen.save();
  pen.translate(at.x, at.y);
  if (shape.type !== 'circle') pen.rotate(shape.angle);
  draw();
  pen.restore();
}

const sizeKey = (shape: DangerShape): string => {
  if (shape.type === 'circle') return `c${shape.radius}`;
  if (shape.type === 'fan') return `f${shape.radius},${shape.half}`;
  return `b${shape.length},${shape.width}`;
};

/** 보관해 두는 테두리. 방향은 그릴 때 돌리므로 이름에 넣지 않는다. */
export function dangerPath(
  shape: DangerShape,
  frame: number,
  style: { width: number; dashed: boolean },
): Path2D {
  const name = `${style.width}${style.dashed ? 'd' : ''}`;
  return cachedPath(`danger:${sizeKey(shape)}:${frame}:${name}`, (path) => {
    for (const edge of dangerEdges(shape, frame)) {
      if (style.dashed) traceDashes(path, edge, { width: style.width, dash: 9, gap: 6 });
      else traceStroke(path, edge, style.width);
    }
  });
}

/**
 * 위험의 면을 칠한다. 색과 진하기는 부르는 쪽이 정한다. scale은 차오르는 예고의 비율.
 * 면의 가장자리는 테두리의 획이 덮으므로 흔들지 않는다(흔든 면은 붐비면 값이 비싸다).
 */
export function fillDanger(pen: Pen, at: Point, shape: DangerShape, scale = 1): void {
  pen.beginPath();
  if (shape.type === 'circle') disc(pen, at.x, at.y, shape.radius * scale);
  else if (shape.type === 'fan') fanPath(pen, at, shape, scale);
  else bandPath(pen, at, shape.angle, shape.length * scale, shape.width);
  pen.fill();
}
