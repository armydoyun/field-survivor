/** 연필 심 발사체의 그림(연필 · 색연필 · 타카의 꼬리)과 발사체가 함께 쓰는 두른 획. */
import { grain } from './grain.ts';
import { COLOR } from './palette.ts';
import { traceStroke } from './pen-shapes.ts';
import type { ShotLook } from './shot-art.ts';
import { jitter, line } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 연필 자국의 파랑. 얇아서 옅은 파랑보다 조금 진하다. */
export const PENCIL_BLUE = '#6f95ee';

/** 굵은 선을 밑에 깔고 색 선을 얹는다. */
export function outlined(pen: Pen, color: string, width: number, path: () => void): void {
  pen.strokeStyle = COLOR.paperBright;
  pen.lineWidth = width + 2.5;
  path();
  pen.strokeStyle = color;
  pen.lineWidth = width;
  path();
}

/** 여러 가닥의 연필 자국: [높이(반지름의 배), 시작(길이의 배), 굵기(반지름의 배)] */
const TAIL_STRANDS = [
  [-0.5, 0.85, 0.5],
  [0.05, 1, 0.75],
  [0.6, 0.7, 0.4],
] as const;

function pencilTail(pen: Pen, color: string, radius: number, length: number): void {
  pen.fillStyle = grain(pen, color, 0.38);
  pen.beginPath();
  for (const [height, reach, width] of TAIL_STRANDS) {
    const [y, from] = [height * radius, -length * reach];
    const strand = [
      { x: from, y: y + jitter(from) },
      { x: from / 2, y: y * 0.8 },
      { x: 2, y: y * 0.4 },
    ];
    traceStroke(pen, strand, radius * width);
  }
  pen.fill();
}

/** 색연필 심의 결: 종이가 비치는 아주 작은 빈틈 */
function leadGaps(pen: Pen, radius: number, length: number): void {
  pen.fillStyle = COLOR.paperBright;
  pen.globalAlpha = 0.6;
  for (let index = 0; index < 10; index += 1) {
    const x = -length * 0.4 + ((jitter(index) + 1) / 2) * (length * 0.4 + radius);
    pen.fillRect(x, jitter(index + 40) * radius * 0.35, 0.9, 0.55);
  }
  pen.globalAlpha = 1;
}

/** 심: 짙은 끝과 옅은 꼬리. 색연필은 꼬리가 제 색이다. */
export function lead(radius: number, tail: string, tip: string, length: number): ShotLook {
  return {
    name: `lead:${radius}:${tail}:${tip}:${length}`,
    size: length * 2 + radius * 2 + 8,
    paint(pen) {
      const colored = tip !== COLOR.ink;
      pencilTail(pen, colored ? tail : PENCIL_BLUE, radius, length);
      outlined(pen, tip, radius, () => line(pen, -length * 0.4, 0, radius + 2, 0));
      if (colored) leadGaps(pen, radius, length);
    },
  };
}
