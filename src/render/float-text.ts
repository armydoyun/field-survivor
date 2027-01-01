/** 떠올랐다 사라지는 글자(피해 숫자 · '몇 지움'). */
import { boilFrame } from './boil.ts';
import { drawHighlight } from './highlighter.ts';
import { COLOR, penFont } from './palette.ts';
import type { Scene } from './scene.ts';
import { jitter } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** 떠올랐다 사라지는 글자 */
export interface Label {
  x: number;
  y: number;
  text: string;
  size: number;
  color: string;
  age: number;
  total: number;
  /** 글자 아래쪽에 형광펜을 한 번 긋는다(크게 지웠거나 감싸기가 통했을 때). */
  badge?: boolean;
}

/** 형광펜이 왼쪽에서 오른쪽까지 그어지는 시간 */
const MARK_TIME = 0.1;

/** 옅은 데서 제 진하기로 떠오르는 시간과 거리(px) */
export const APPEAR_TIME = 0.12;
const APPEAR_RISE = 8;
/** 나타나는 첫 순간의 진하기 */
const APPEAR_FROM = 0.2;

export function advanceLabels(labels: Label[], dt: number): Label[] {
  for (const label of labels) label.age += dt;
  return labels.filter((label) => label.age < label.total);
}

/** 글자 아래쪽에 깔리는 형광펜 한 획. 살짝 기운다. */
function drawMark(pen: Pen, label: Label): void {
  const { size } = label;
  const half = pen.measureText(label.text).width / 2 + size * 0.1;
  const drawn = Math.min(1, label.age / MARK_TIME);
  pen.save();
  pen.translate(-half, size * 0.3);
  pen.rotate(-0.035);
  drawHighlight(pen, { length: half * 2, width: size * 0.5, drawn, alpha: 0.75, seed: size });
  pen.restore();
}

/** 큰 글자는 한 자씩 조금 기울고 오르내려 손으로 쓴 것처럼 보인다. 작은 숫자는 읽기 쉽게 그대로 둔다. */
export const HAND_SIZE = 20;
/** 큰 글자는 이만큼 더 크게 쓴다. */
const HAND_GROW = 1.15;
/** 손글씨의 넓은 글자 사이를 좁힌다. */
const TIGHT = 0.86;

const fontOf = (size: number, frame: number): string =>
  `700 ${size < HAND_SIZE ? size : size * HAND_GROW}px ${penFont(frame)}`;

/** 바탕과 글자를 차례로 쓴다. 이웃한 글자를 바탕이 덮지 않게 바탕부터 모두 쓴다. */
function write(pen: Pen, { text, size }: Label): void {
  if (size < HAND_SIZE) {
    pen.strokeText(text, 0, 0);
    pen.fillText(text, 0, 0);
    return;
  }
  const letters = [...text];
  const widths = letters.map((letter) => pen.measureText(letter).width * TIGHT);
  const start = -widths.reduce((sum, width) => sum + width, 0) / 2;
  for (const method of ['strokeText', 'fillText'] as const) {
    let x = start;
    letters.forEach((letter, index) => {
      const seed = letter.charCodeAt(0) + index * 3;
      pen.save();
      pen.translate(x + widths[index] / 2, jitter(seed) * size * 0.035);
      pen.rotate(jitter(seed + 1) * 0.05);
      pen[method](letter, 0, 0);
      pen.restore();
      x += widths[index];
    });
  }
}

/** 지금의 진하기와 처음 자리에서 떠오른 높이. 크기는 바뀌지 않는다. */
export function labelPose(label: Label): { alpha: number; rise: number } {
  const ratio = label.age / label.total;
  const shown = Math.min(1, label.age / APPEAR_TIME);
  const fade = Math.min(1, (1 - ratio) * 3);
  return {
    alpha: Math.min(fade, APPEAR_FROM + (1 - APPEAR_FROM) * shown),
    rise: 26 * ratio - APPEAR_RISE * (1 - shown),
  };
}

export function drawLabels(scene: Scene, labels: readonly Label[]): void {
  const { pen } = scene;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.lineJoin = 'round';
  const frame = boilFrame(scene);
  for (const label of labels) {
    const { alpha, rise } = labelPose(label);
    pen.save();
    pen.translate(label.x, label.y - rise);
    pen.globalAlpha = alpha;
    pen.font = fontOf(label.size, frame);
    if (label.badge) drawMark(pen, label);
    pen.strokeStyle = COLOR.paperBright;
    pen.lineWidth = Math.max(3, label.size / 5);
    pen.fillStyle = label.color;
    write(pen, label);
    pen.restore();
  }
  pen.globalAlpha = 1;
}
