/** 올가미가 닫힌 순간에 일어나는 일의 순서. */
import { LOOP } from '../../data/rules.ts';
import type { GameState, Point } from '../types.ts';
import { eraseEnemies } from './loop-damage.ts';
import { absorbPickups, dropStar, eraseBullets } from './loop-spoils.ts';
import { wrapLoop } from './wrap.ts';

export function closeLoop(state: GameState, loop: Point[]): void {
  const { stats, trail, player } = state;
  const { hits, kills } = eraseEnemies(state, loop);
  wrapLoop(state, loop);
  // 지운 적의 경험치는 죽음 정리에서 떨어지자마자 흡수된다.
  const absorbed = kills + absorbPickups(state, loop);
  const erased = eraseBullets(state, loop);
  if (kills >= LOOP.starKills) dropStar(state, loop);

  player.invulnerable = Math.max(player.invulnerable, LOOP.invulnerable);
  stats.loops += 1;
  stats.loopKills += kills;
  stats.loopBest = Math.max(stats.loopBest, kills);
  trail.points = [{ x: player.x, y: player.y }];
  trail.length = 0;
  trail.cooldown = LOOP.cooldown;
  state.events.push({ type: 'loop', points: loop, kills, hits, absorbed, erased });
}
