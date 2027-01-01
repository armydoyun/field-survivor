/** 사서 '정숙': 고리를 닫으면 둘레의 적이 잠깐 멈춘다. */
import { HUSH } from '../../data/habits.ts';
import { isEntering } from '../entrance.ts';
import { centroid, touchesPolygon } from '../geometry.ts';
import type { Enemy, GameState, Point } from '../types.ts';

/** 지금 멈춰 있는가. 걷지도 새 공격을 시작하지도 않고 닿아도 아프지 않다. */
export function isHushed(enemy: Readonly<Enemy>, time: number): boolean {
  return (enemy.memory.hushed ?? 0) > time;
}

/** 안에서 살아남은 적과 둘레 HUSH.reach 안의 적을 멈춘다. 보스는 아니다. */
export function hush(state: GameState, drawn: Point[]): void {
  const { time } = state;
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0 || enemy.rank === 'boss' || isEntering(enemy)) continue;
    if ((enemy.memory.hushAgain ?? 0) > time) continue;
    if (!touchesPolygon(enemy, enemy.radius + HUSH.reach, drawn)) continue;
    enemy.memory.hushed = time + HUSH.hold;
    enemy.memory.hushAgain = time + HUSH.again;
  }
  const { x, y } = centroid(drawn);
  state.events.push({ type: 'hush', points: drawn, x, y });
}
