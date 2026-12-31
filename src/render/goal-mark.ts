/** 짧게 눌러 정한 목적지의 옅은 펜 표시. */
import type { Point } from '../sim/types.ts';
import { bendOf } from './pen-sprite.ts';
import type { Scene } from './scene.ts';
import { disc, wobblyCircle } from './sketch.ts';
import type { Pen } from './sketch.ts';
import { stamp } from './sprites.ts';

const RADIUS = 9;
const ALPHA = 0.5;
/** 나타나고 사라지는 시간(초). 튀어나오지 않게 한다. */
const FADE = 0.15;

export interface GoalMark {
  at: Readonly<Point> | null;
  /** 가고 있는 자리인가. 아니면 옅어지는 중이다. */
  active: boolean;
  /** 진하기(0 ~ 1) */
  shown: number;
}

export function createGoalMark(): GoalMark {
  return { at: null, active: false, shown: 0 };
}

/** 새 자리면 처음부터 나타난다. */
export function aimGoalMark(mark: GoalMark, goal: Readonly<Point> | null): void {
  if (goal && goal !== mark.at) {
    mark.at = goal;
    mark.shown = 0;
  }
  mark.active = goal !== null;
}

export function advanceGoalMark(mark: GoalMark, dt: number): void {
  const change = dt / FADE;
  mark.shown = Math.min(1, Math.max(0, mark.shown + (mark.active ? change : -change)));
}

export function drawGoalMark(scene: Scene, { at, shown }: GoalMark): void {
  if (!at || shown <= 0) return;
  const { pen, sprites, ink } = scene;
  const paint = (brush: Pen) => {
    brush.strokeStyle = ink.main;
    brush.fillStyle = ink.main;
    brush.lineWidth = 1.8;
    wobblyCircle(brush, RADIUS, 0.07, 23);
    brush.stroke();
    disc(brush, 0, 0, 1.8);
    brush.fill();
  };
  pen.save();
  pen.translate(at.x, at.y);
  pen.globalAlpha = ALPHA * shown;
  const size = RADIUS * 2 + 8;
  stamp(pen, sprites, { key: `goal:${ink.main}`, size, bend: bendOf(RADIUS), paint });
  pen.restore();
}
