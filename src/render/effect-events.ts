/** 이벤트 → 연출의 입구. 어떤 일이 어느 파일로 가는지 여기서 정한다. */
import type { Settings } from '../data/settings.ts';
import type { GameEvent, GameState, Rank } from '../sim/types.ts';
import { addAttack } from './attack-events.ts';
import { addFire, addHit, addKill, bigFoes, isLoopDamage, showsNumber } from './combat-events.ts';
import type { Effects } from './effects.ts';
import { inkOf } from './ink.ts';
import { addCut, addEcho, addErase, addLoop } from './loop-events.ts';
import { addPeel } from './peel-events.ts';
import { addMoment } from './moment-events.ts';
import { addWrap } from './wrap-events.ts';
import { addWear, pruneWears } from './wear-timing.ts';
import { wornOf } from './worn-layers.ts';

const FLASH_TIME = 0.09;

export function consumeEvents(
  fx: Effects,
  events: readonly GameEvent[],
  state: Readonly<GameState>,
  settings: Settings,
): void {
  const calm = settings.reducedEffects;
  const ink = inkOf(settings.ink);
  const erased = new Set<number>();
  for (const event of events) {
    if (event.type === 'kill' && isLoopDamage(event.source)) erased.add(event.target);
  }
  const big = bigFoes(events, state);
  pruneWears(fx.paints, state.time);
  const wornBy = (id: number, rank: Rank) =>
    wornOf(fx, id, { boss: rank === 'boss', time: state.time, calm });
  for (const event of events) {
    if (event.type === 'loop') addLoop(fx, event, events, ink, calm, wornBy);
    else if (event.type === 'echo') addEcho(fx, event, events, ink, calm, wornBy);
    else if (event.type === 'erase') addErase(fx, event, calm);
    else if (event.type === 'peel') addPeel(fx, event, calm);
    else if (event.type === 'cut') addCut(fx, event, ink, calm);
    else if (event.type === 'wrap') addWrap(fx, event, calm);
    else if (event.type === 'attack') addAttack(fx, event, state, calm);
    else if (event.type === 'hit') {
      // 형광펜은 번쩍이지 않고 칠해진다. 0.3초마다 깜빡이게 되기 때문이다. 테이프는 조각이 붙는다.
      if (event.source === 'marker') addWear(fx.paints, event.target, state.time);
      else if (event.source !== 'tape') fx.flashes.set(event.target, FLASH_TIME);
      // 올가미로 지운 적은 '몇 지움'이 대신 말한다. 버틴 적의 숫자만 띄운다.
      const shown = !erased.has(event.target) && showsNumber(settings, big.has(event.target));
      if (shown) addHit(fx, event, ink);
    } else if (event.type === 'kill') addKill(fx, event, calm);
    else if (event.type === 'fire') addFire(fx, event, state);
    else addMoment(fx, event, state);
  }
}
