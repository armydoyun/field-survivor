/** 아이콘을 이루는 겹과 그것을 칠하는 도구. 좌표는 가운데가 0인 48×48 칸이다. */
import { COLOR } from '../palette.ts';
import type { Pen } from '../sketch.ts';

export const ICON_BOX = 48;

/** 한 겹. path는 SVG 경로 글이다. */
export interface Layer {
  path: string;
  fill?: string;
  line?: string;
  /** 칸 기준의 선 굵기. 없으면 모든 아이콘이 함께 쓰는 굵기 */
  width?: number;
  /** width에 더하는 함께 쓰는 굵기의 배수. 색 선의 남색 둘레에 쓴다. */
  around?: number;
}

/** 옮기고 돌리고 줄인 묶음 */
export interface Group {
  x: number;
  y: number;
  /** 도 */
  turn: number;
  scale: number;
  items: Drawing;
}

export type Drawing = readonly (Layer | Group)[];

/** 남색 둘레가 있는 면 */
export const solid = (path: string, fill: string): Layer => ({ path, fill, line: COLOR.ink });

/** 둘레 없는 면 */
export const flat = (path: string, fill: string): Layer => ({ path, fill });

/** 선만 */
export const stroke = (path: string, line: string = COLOR.ink, width?: number): Layer => ({
  path,
  line,
  width,
});

/** 남색 둘레를 두른 굵은 색 선(고무줄 · 새총의 가지) */
export const cord = (path: string, color: string, width: number): Layer[] => [
  { path, line: COLOR.ink, width, around: 2 },
  { path, line: color, width },
];

export function place(items: Drawing, spot: Partial<Omit<Group, 'items'>>): Group {
  return { x: 0, y: 0, turn: 0, scale: 1, ...spot, items };
}

export function circle(x: number, y: number, radius: number): string {
  const wide = radius * 2;
  return `M${x - radius} ${y}a${radius} ${radius} 0 1 0 ${wide} 0a${radius} ${radius} 0 1 0 ${-wide} 0Z`;
}

/** 모서리가 둥근 네모 */
export function box(x: number, y: number, w: number, h: number, r = 1.5): string {
  const [across, down] = [w - r * 2, h - r * 2];
  return (
    `M${x + r} ${y}h${across}a${r} ${r} 0 0 1 ${r} ${r}v${down}a${r} ${r} 0 0 1 ${-r} ${r}` +
    `h${-across}a${r} ${r} 0 0 1 ${-r} ${-r}v${-down}a${r} ${r} 0 0 1 ${r} ${-r}Z`
  );
}

function paintLayer(pen: Pen, layer: Layer, line: number): void {
  const path = new Path2D(layer.path);
  if (layer.fill) {
    pen.fillStyle = layer.fill;
    // 겹친 윤곽은 구멍이 된다(삼각자).
    pen.fill(path, 'evenodd');
  }
  if (!layer.line) return;
  pen.strokeStyle = layer.line;
  pen.lineWidth = (layer.width ?? (layer.around ? 0 : line)) + (layer.around ?? 0) * line;
  pen.stroke(path);
}

/** line은 칸 기준의 선 굵기. 줄인 묶음 안에서도 같은 굵기로 보이게 한다. */
export function paintDrawing(pen: Pen, drawing: Drawing, line: number): void {
  for (const item of drawing) {
    if ('path' in item) {
      paintLayer(pen, item, line);
      continue;
    }
    pen.save();
    pen.translate(item.x, item.y);
    pen.rotate((item.turn * Math.PI) / 180);
    pen.scale(item.scale, item.scale);
    paintDrawing(pen, item.items, line / item.scale);
    pen.restore();
  }
}
