/** 그어 온 선을 끊는다. 올가미를 쓴 것이 아니므로 재사용 시간은 걸지 않는다. */
import { REST } from '../data/enemies.ts';
import type { GameState } from './types.ts';

/** 끊긴 자리부터 다시 긋는다. 막 긋기 시작한 짧은 선은 알리지 않는다. */
export function cutTrail(state: GameState): void {
  const { trail, player } = state;
  const { x, y } = player;
  if (trail.length > REST.notice) state.events.push({ type: 'cut', x, y, points: trail.points });
  trail.points = [{ x, y }];
  trail.length = 0;
}
