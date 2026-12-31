/** 떠올랐다 사라지는 글자(피해 숫자 · '몇 지움'). */
import { COLOR, FONT } from './palette.ts';
import type { Scene } from './scene.ts';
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
  marked?: boolean;
}

/** 형광펜이 왼쪽에서 오른쪽까지 그어지는 시간 */
const MARK_TIME = 0.1;

export function advanceLabels(labels: Label[], dt: number): Label[] {
  for (const label of labels) label.age += dt;
  return labels.filter((label) => label.age < label.total);
}

/** 글자 아래쪽에 깔리는 형광펜 한 획. 살짝 기울고 조금 휜다. */
function drawMark(pen: Pen, label: Label): void {
  const { size } = label;
  const half = pen.measureText(label.text).width / 2 + size * 0.1;
  const drawn = Math.min(1, label.age / MARK_TIME);
  const reach = half * 2 * drawn;
  pen.save();
  pen.globalAlpha *= 0.75;
  pen.translate(0, size * 0.3);
  pen.rotate(-0.035);
  pen.strokeStyle = COLOR.highlight;
  pen.lineWidth = size * 0.5;
  pen.lineCap = 'round';
  pen.beginPath();
  pen.moveTo(-half, 0);
  pen.quadraticCurveTo(-half + reach / 2, -size * 0.08 * drawn, -half + reach, 0);
  pen.stroke();
  pen.restore();
}

export function drawLabels(scene: Scene, labels: readonly Label[]): void {
  const { pen } = scene;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.lineJoin = 'round';
  for (const label of labels) {
    const ratio = label.age / label.total;
    // 툭 튀어나왔다가 제 크기로 돌아온다.
    const pop = 1 + 0.5 * Math.max(0, 1 - label.age / 0.12);
    pen.save();
    pen.translate(label.x, label.y - 26 * ratio);
    pen.scale(pop, pop);
    pen.globalAlpha = Math.min(1, (1 - ratio) * 3);
    pen.font = `800 ${label.size}px ${FONT}`;
    if (label.marked) drawMark(pen, label);
    pen.strokeStyle = COLOR.paperBright;
    pen.lineWidth = Math.max(3, label.size / 5);
    pen.strokeText(label.text, 0, 0);
    pen.fillStyle = label.color;
    pen.fillText(label.text, 0, 0);
    pen.restore();
  }
  pen.globalAlpha = 1;
}
