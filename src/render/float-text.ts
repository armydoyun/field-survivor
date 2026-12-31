/** 떠올랐다 사라지는 글자(피해 숫자 · '몇 지움'). */
import { COLOR, FONT } from './palette.ts';
import type { Scene } from './scene.ts';
import { spikes } from './sketch.ts';

/** 떠올랐다 사라지는 글자 */
export interface Label {
  x: number;
  y: number;
  text: string;
  size: number;
  color: string;
  age: number;
  total: number;
  /** 글자 뒤에 별 모양 바탕을 깐다(크게 지웠을 때). */
  badge?: boolean;
}

export function advanceLabels(labels: Label[], dt: number): Label[] {
  for (const label of labels) label.age += dt;
  return labels.filter((label) => label.age < label.total);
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
    if (label.badge) {
      pen.fillStyle = COLOR.highlight;
      pen.strokeStyle = COLOR.ink;
      pen.lineWidth = 2;
      pen.save();
      // 긴 글('종이 걸림!')은 바탕을 옆으로 더 늘린다.
      pen.scale(1.6 + Math.max(0, label.text.length - 4) * 0.35, 0.85);
      spikes(pen, label.size * 1.25, 0.72, 12, 3, 0.08);
      pen.restore();
      pen.fill();
      pen.stroke();
    }
    pen.font = `800 ${label.size}px ${FONT}`;
    pen.strokeStyle = COLOR.paperBright;
    pen.lineWidth = Math.max(3, label.size / 5);
    pen.strokeText(label.text, 0, 0);
    pen.fillStyle = label.color;
    pen.fillText(label.text, 0, 0);
    pen.restore();
  }
  pen.globalAlpha = 1;
}
