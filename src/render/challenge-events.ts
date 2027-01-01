/** 지면 고유 사건의 이벤트 → 연출: 채운 칸의 고리, '딱!', 다 채운 칸의 잔상. */
import { QUIZ } from '../data/events.ts';
import type { GameEvent, Point } from '../sim/types.ts';
import type { Effects } from './effects.ts';
import { COLOR } from './palette.ts';

type Event = Extract<GameEvent, { type: 'challenge' }>;

const LIFT = 98;

/** '몇 지움'(고리 위 48px)보다 더 위. 이 틱의 고리가 없으면 내 점 위 */
function above(events: readonly GameEvent[], player: Point): Point {
  const loop = events.find((item) => item.type === 'loop');
  if (!loop) return { x: player.x, y: player.y - LIFT };
  const xs = loop.points.map((point) => point.x);
  const top = Math.min(...loop.points.map((point) => point.y));
  return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: top - LIFT };
}

export function addChallenge(
  fx: Effects,
  event: Event,
  events: readonly GameEvent[],
  calm: boolean,
): void {
  const { kind, phase, x, y } = event;
  if (phase === 'solved' && event.blanks) fx.solved = { age: 0, blanks: event.blanks };
  if (phase !== 'score') return;
  if (kind === 'quiz') {
    const radius = QUIZ.half * 1.5;
    if (!calm) fx.rings.push({ x, y, radius, color: COLOR.mine, age: 0, total: 0.45 });
    return;
  }
  if (!calm) fx.rings.push({ x, y, radius: 90, color: COLOR.beat, age: 0, total: 0.45 });
  const label = { ...above(events, { x, y }), text: '딱! 2배', size: 30, color: COLOR.ink };
  fx.labels.push({ ...label, age: 0, total: 1, badge: true });
}
