/** 큰 고리의 보상: 많이 지우면 남은 적을 밀쳐 내고, 더 많이 지우면 바닥의 것을 모두 끌어온다. */
import { LOOP } from '../../data/rules.ts';
import { pushAway } from '../damage.ts';
import { isEntering } from '../entrance.ts';
import { centroid, touchesPolygon } from '../geometry.ts';
import type { GameState, Point } from '../types.ts';
import { sweep } from './items.ts';

function shove(state: GameState, loop: readonly Point[]): void {
  const center = centroid(loop);
  const spots: Point[] = [];
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0 || enemy.rank === 'boss' || enemy.heavy || isEntering(enemy)) continue;
    if (!touchesPolygon(enemy, enemy.radius + LOOP.shove.reach, loop)) continue;
    pushAway(enemy, center, LOOP.shove.distance);
    spots.push({ x: enemy.x, y: enemy.y });
  }
  if (spots.length > 0) state.events.push({ type: 'shove', from: center, spots });
}

/** kills는 방금 닫은 올가미가 지운 수. 덧그린 고리는 치지 않는다. */
export function rewardBigLoop(state: GameState, loop: readonly Point[], kills: number): void {
  if (kills >= LOOP.bigKills) shove(state, loop);
  if (kills >= LOOP.hugeKills) sweep(state);
}
