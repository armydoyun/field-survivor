/** 이벤트 → 연출의 입구. 어떤 일이 어느 파일로 가는지 여기서 정한다. */
import type { Settings } from '../data/settings.ts';
import type { GameEvent, GameState } from '../sim/types.ts';
import { addFire, addHit, addKill } from './combat-events.ts';
import type { Effects } from './effects.ts';
import { addLoop } from './loop-events.ts';
import { addMoment } from './moment-events.ts';

const FLASH_TIME = 0.09;

export function consumeEvents(
  fx: Effects,
  events: readonly GameEvent[],
  state: Readonly<GameState>,
  settings: Settings,
): void {
  const calm = settings.reducedEffects;
  const erased = new Set<number>();
  for (const event of events) {
    if (event.type === 'kill' && event.source === 'loop') erased.add(event.target);
  }
  for (const event of events) {
    if (event.type === 'loop') addLoop(fx, event, events, calm);
    else if (event.type === 'hit') {
      fx.flashes.set(event.target, FLASH_TIME);
      // 올가미로 지운 적은 '몇 지움'이 대신 말한다. 버틴 적의 숫자만 띄운다.
      if (!erased.has(event.target)) addHit(fx, event, settings);
    } else if (event.type === 'kill') addKill(fx, event, calm);
    else if (event.type === 'fire') addFire(fx, event, state);
    else addMoment(fx, event, state);
  }
}
