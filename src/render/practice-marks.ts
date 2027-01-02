/** 연습장의 연필 길: 가야 할 자리의 점선 원과, 먼지를 둘러 따라 도는 길. */
import { PRACTICE } from '../data/stages/practice.ts';
import type { Point } from '../sim/types.ts';
import { boilFrame } from './boil.ts';
import { COLOR } from './palette.ts';
import { traceRing, traceStroke, wobbledLine } from './pen-shapes.ts';
import type { Scene } from './scene.ts';
import type { Pen } from './sketch.ts';

const ALPHA = 0.85;
const DASH = { dash: 14, gap: 10, width: 3 };
/** 화살촉: 길의 맨 위에서 도는 쪽(시계 방향)을 가리킨다. */
const HEAD = 16;

function arrow(pen: Pen, ring: number, frame: number): void {
  const tip: Point = { x: 8, y: -ring };
  for (const side of [-1, 1]) {
    const back = { x: tip.x - HEAD, y: tip.y + side * HEAD * 0.6 };
    traceStroke(pen, wobbledLine(back, tip, frame), DASH.width);
  }
}

function targetRing(step: string): number {
  if (step === 'move') return PRACTICE.goal.reach;
  return step === 'wrap' ? PRACTICE.dust.ring : 0;
}

export function drawPracticeMarks(scene: Scene): void {
  const { practice } = scene.state;
  const ring = practice ? targetRing(practice.step) : 0;
  if (!practice || ring === 0) return;
  const { pen } = scene;
  const frame = boilFrame(scene);
  pen.save();
  pen.translate(practice.x, practice.y);
  pen.globalAlpha = ALPHA;
  pen.fillStyle = COLOR.inkSoft;
  pen.beginPath();
  traceRing(pen, ring, { ...DASH, frame });
  if (practice.step === 'wrap') arrow(pen, ring, frame);
  pen.fill();
  pen.restore();
}
