/** 올가미가 닫힌 이벤트 → 지우개 연출 · 흔들림 · '몇 지움'. */
import type { GameEvent } from '../sim/types.ts';
import { TINT_TIME } from './effects.ts';
import type { Effects } from './effects.ts';
import { createLoopFx, splash } from './loop-effect.ts';
import type { Ghost } from './loop-effect.ts';
import { COLOR } from './palette.ts';

type LoopEvent = Extract<GameEvent, { type: 'loop' }>;

/** 크게 지웠다고 별 바탕을 까는 수 */
const BIG_LOOP = 5;

export function addLoop(
  fx: Effects,
  event: LoopEvent,
  events: readonly GameEvent[],
  calm: boolean,
): void {
  const ghosts: Ghost[] = [];
  for (const item of events) {
    if (item.type !== 'kill' || item.source !== 'loop') continue;
    const { x, y, radius, angle, enemy, target } = item;
    ghosts.push({ x, y, radius, angle, enemy, seed: target, wiped: false });
  }
  const loop = createLoopFx(event.points, ghosts, calm);
  fx.loops.push(loop);
  splash(loop, fx.particles);
  if (event.kills === 0) {
    fx.shake = Math.max(fx.shake, event.hits > 0 ? 3 : 1.5);
    return;
  }
  fx.shake = Math.min(12, 4 + event.kills * 0.8);
  if (!calm) fx.tint = TINT_TIME;
  const big = event.kills >= BIG_LOOP;
  fx.labels.push({
    x: (loop.left + loop.right) / 2,
    // 지워지는 모습을 가리지 않게 고리 위쪽에 띄운다.
    y: loop.top - (big ? 48 : 32),
    text: `${event.kills} 지움`,
    size: Math.min(64, 30 + event.kills * 4),
    color: COLOR.mine,
    age: 0,
    total: 1.2,
    badge: big && !calm,
  });
}
