/** 덧그리기: 닫힌 고리를 잠시 뒤 한 번 더 긋는다. 피해와 상자 열기만 하고 덤과 감싸기는 없다. */
import { LOOP, TICK } from '../../data/rules.ts';
import type { GameState, Point } from '../types.ts';
import { openBoxes } from './doodle-box.ts';
import { eraseEnemies } from './loop-damage.ts';

export function queueEcho(state: GameState, loop: readonly Point[]): void {
  if (state.mods.echo <= 0) return;
  const points = loop.map(({ x, y }) => ({ x, y }));
  state.echoes.push({ points, timer: LOOP.echoDelay });
}

export function updateEchoes(state: GameState): void {
  if (state.echoes.length === 0) return;
  for (const echo of state.echoes) echo.timer -= TICK;
  // 반 틱의 여유는 소수점 오차로 한 틱 늦지 않게 하기 위해서다.
  const due = state.echoes.filter((echo) => echo.timer < TICK / 2);
  state.echoes = state.echoes.filter((echo) => !due.includes(echo));
  for (const { points } of due) {
    const { hits, kills } = eraseEnemies(state, points, state.mods.echo, 'echo');
    state.stats.loopKills += kills;
    openBoxes(state, points);
    state.events.push({ type: 'echo', points, kills, hits });
  }
}
