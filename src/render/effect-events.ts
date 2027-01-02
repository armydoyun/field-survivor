/** 이벤트 → 연출의 입구. 어떤 일이 어느 파일로 가는지 여기서 정한다. */
import type { Settings } from '../data/settings.ts';
import type { GameEvent, GameState, Rank } from '../sim/types.ts';
import { addAttack } from './attack-events.ts';
import { addChallenge } from './challenge-events.ts';
import { addFire, addHit, addKill, bigFoes, isLoopDamage, showsNumber } from './combat-events.ts';
import type { Effects } from './effects.ts';
import { addHush, addNeat, addPop, addProof } from './habit-marks.ts';
import { addBox, addErased } from './item-events.ts';
import { inkOf } from './ink.ts';
import { addCut, addEcho, addErase, addLoop, addShove, addSplash } from './loop-events.ts';
import { addPeel } from './peel-events.ts';
import { addMoment } from './moment-events.ts';
import { addWrap } from './wrap-events.ts';
import { addWear, pruneWears } from './wear-timing.ts';
import { wornOf } from './worn-layers.ts';

const FLASH_TIME = 0.09;

type EventOf<T extends GameEvent['type']> = Extract<GameEvent, { type: T }>;

/**
 * 맞은 적의 모습. 대부분은 번쩍인다. 형광펜은 칠해지고 지우개는 문질린다(자주 맞아 번쩍이면 깜빡인다).
 * 테이프는 조각이 붙는다.
 */
function addTouch(fx: Effects, { source, target }: EventOf<'hit'>, time: number): void {
  if (source === 'marker') addWear(fx.paints, target, time);
  else if (source === 'eraser') addWear(fx.rubs, target, time);
  // 물감은 밟는 동안 거듭 다치므로 번쩍이지 않고 방울이 묻는다.
  else if (source === 'paint') addWear(fx.dabs, target, time);
  else if (source !== 'tape') fx.flashes.set(target, FLASH_TIME);
}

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
  pruneWears(fx.rubs, state.time);
  pruneWears(fx.dabs, state.time);
  const wornBy = (id: number, rank: Rank) =>
    wornOf(fx, id, { boss: rank === 'boss', time: state.time, calm });
  for (const event of events) {
    if (event.type === 'loop') addLoop(fx, event, events, ink, calm, wornBy);
    else if (event.type === 'echo') addEcho(fx, event, events, ink, calm, wornBy);
    else if (event.type === 'erase') addErase(fx, event, calm);
    else if (event.type === 'neat') addNeat(fx, event, ink);
    else if (event.type === 'splash') addSplash(fx, event, ink);
    else if (event.type === 'shove') addShove(fx, event, ink, calm);
    else if (event.type === 'hush') addHush(fx, event, ink);
    else if (event.type === 'pop') addPop(fx, event);
    else if (event.type === 'proof') addProof(fx, event);
    else if (event.type === 'peel') addPeel(fx, event, calm);
    else if (event.type === 'strip') {
      fx.inkMarks.push({ ...event, kind: 'parens', age: 0, total: 0.45 });
    } else if (event.type === 'box') addBox(fx, event);
    else if (event.type === 'challenge') addChallenge(fx, event, events, calm);
    else if (event.type === 'cut') addCut(fx, event, ink, calm);
    else if (event.type === 'wrap') addWrap(fx, event, calm);
    else if (event.type === 'attack') addAttack(fx, event, state, calm);
    else if (event.type === 'hit') {
      addTouch(fx, event, state.time);
      // 올가미로 지운 적은 '몇 지움'이 대신 말한다. 버틴 적의 숫자만 띄운다.
      const shown = !erased.has(event.target) && showsNumber(settings, big.has(event.target));
      if (shown) addHit(fx, event, ink);
    } else if (event.type === 'kill') {
      if (event.source === 'item') addErased(fx, event);
      else addKill(fx, event, calm);
    } else if (event.type === 'fire') addFire(fx, event, state);
    else addMoment(fx, event, state);
  }
}
