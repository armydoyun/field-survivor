/** 선택지에 치는 표시: 고른 것의 동그라미, 색 점, 음량 막대, 고른 줄의 칠. */
import { tracePolygon, traceRing, wobbledLine } from '../pen-shapes.ts';
import { fillRibbon, penSpots, strokeFlecks } from '../pen-stroke.ts';
import { jitter, wobblyCircle } from '../sketch.ts';
import type { Pen } from '../sketch.ts';
import type { Drawing } from './index.ts';

const STEPS = 48;

/** 한 획으로 그은 타원. 한 바퀴를 조금 넘겨 끝이 처음과 살짝 겹친다. */
export function paintRing(pen: Pen, { width, height, frame = 0 }: Drawing): void {
  const points = Array.from({ length: STEPS + 1 }, (_, index) => {
    const ratio = index / STEPS;
    const angle = -2.3 + ratio * (Math.PI * 2 + 0.55);
    const reach = 0.8 + 0.24 * ratio + 0.025 * Math.sin(angle * 2 + 1 + frame * 1.6);
    return {
      x: width / 2 + Math.cos(angle) * reach * (width / 2),
      y: height / 2 + Math.sin(angle) * reach * (height / 2),
    };
  });
  const spots = penSpots(points, { tail: 1.7, head: 2.6 });
  fillRibbon(pen, spots, 0, spots.length - 1);
  pen.globalCompositeOperation = 'destination-out';
  pen.lineWidth = 0.8;
  strokeFlecks(pen, spots);
}

/** 칠한 면에서 덜 묻은 낱알을 뺀다. */
function sprinkle(pen: Pen, { width, height, seed }: Drawing): void {
  pen.globalCompositeOperation = 'destination-out';
  pen.globalAlpha = 0.5;
  const count = Math.round((width * height) / 28);
  for (let index = 0; index < count; index += 1) {
    const roll = seed * 17 + index * 2;
    pen.fillRect(
      (width / 2) * (1 + jitter(roll) * 0.8),
      (height / 2) * (1 + jitter(roll + 1) * 0.8),
      0.9,
      0.9,
    );
  }
}

/** 펜으로 동그랗게 문질러 칠한 점 */
export function paintDot(pen: Pen, drawing: Drawing): void {
  const { width, height, seed, frame = 0 } = drawing;
  pen.save();
  pen.translate(width / 2, height / 2);
  wobblyCircle(pen, width / 2, 0.09, seed * 11 + 2 + frame * 31);
  pen.fill();
  pen.restore();
  sprinkle(pen, drawing);
}

/** 위아래로 그어 채운 막대 */
export function paintBar(pen: Pen, drawing: Drawing): void {
  const { width, height, seed, frame = 0 } = drawing;
  const lean = (index: number) => jitter(seed * 5 + index + frame * 17) * 0.7;
  pen.beginPath();
  pen.moveTo(1 + lean(0), 1 + lean(1));
  pen.lineTo(width - 1 + lean(2), 1 + lean(3));
  pen.lineTo(width - 1 + lean(4), height - 1);
  pen.lineTo(1 + lean(5), height - 1);
  pen.closePath();
  pen.lineWidth = 2;
  pen.fill();
  pen.stroke();
  sprinkle(pen, drawing);
}

/** 고른 줄의 옅은 칠: 가장자리가 반듯하지 않은 둥근 면 */
export function paintWash(pen: Pen, drawing: Drawing): void {
  const { width, height, seed, frame = 0 } = drawing;
  const corners = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ];
  pen.beginPath();
  tracePolygon(
    pen,
    corners.flatMap((from, index) =>
      wobbledLine(from, corners[(index + 1) % 4], frame + (seed % 7), 1.2),
    ),
  );
  pen.fill();
  sprinkle(pen, drawing);
}

/** 작은 점의 테: 한 바퀴를 넘겨 비뚤게 그은 동그라미. 끝이 처음과 어긋나 겹친다. 장마다 다르다. */
function ringOfPip(pen: Pen, { width, height, seed, frame = 0 }: Drawing): void {
  const radius = width / 2 - 0.7;
  const start = jitter(seed * 7 + frame * 3) * Math.PI;
  const points = Array.from({ length: 13 }, (_, index) => {
    const angle = start + (index / 10) * Math.PI * 2;
    // 돌수록 조금 바깥으로 나가고, 자리마다 흔들린다.
    const drift = 0.86 + index * 0.022;
    const reach = radius * (drift + 0.16 * jitter(seed * 13 + frame * 29 + index));
    return { x: width / 2 + Math.cos(angle) * reach, y: height / 2 + Math.sin(angle) * reach };
  });
  const spots = penSpots(points, { tail: 0.6, head: 1.4 });
  fillRibbon(pen, spots, 0, spots.length - 1);
}

/** 빈 레벨 점 */
export function paintPip(pen: Pen, drawing: Drawing): void {
  ringOfPip(pen, drawing);
}

/** 찬 레벨 점: 테 안을 지그재그로 문질러 칠한다. 획 사이에 종이가 비친다. */
export function paintPipFull(pen: Pen, drawing: Drawing): void {
  const { width, height, seed, frame = 0 } = drawing;
  const radius = width / 2 - 0.7;
  pen.lineWidth = radius * 0.62;
  pen.beginPath();
  for (let row = 0; row <= 4; row += 1) {
    const y = radius * (row / 2 - 1) * 0.8;
    const half = Math.sqrt(Math.max(0, radius * radius - y * y)) * 0.8;
    const lean = jitter(seed * 3 + frame * 11 + row) * 0.6;
    pen.lineTo(width / 2 + (row % 2 ? half : -half) + lean, height / 2 + y - lean);
  }
  pen.stroke();
  ringOfPip(pen, drawing);
}

/** 잠긴 색 점: 펜으로 끊어 그은 동그라미 */
export function paintHollow(pen: Pen, { width, height, seed, frame = 0 }: Drawing): void {
  pen.save();
  pen.translate(width / 2, height / 2);
  pen.beginPath();
  traceRing(
    pen,
    width / 2 - 0.5,
    { dash: 3.5, gap: 2.5, width: 1.4, frame: frame + (seed % 5) },
    0.7,
  );
  pen.fill();
  pen.restore();
}
