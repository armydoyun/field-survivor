/** 올가미가 닫힌 순간에 일어나는 일의 순서. */
import { BEAT_GAME } from '../../data/events.ts';
import { LOOP } from '../../data/rules.ts';
import { tierRules } from '../../data/tiers.ts';
import { recordLoop } from '../doodle.ts';
import { habitOf } from '../habits/index.ts';
import type { GameState, Point } from '../types.ts';
import { healByStar } from '../healing.ts';
import { onBeat, scoreBeat } from './beat-game.ts';
import { openBoxes } from './doodle-box.ts';
import { queueEcho } from './echo.ts';
import { eraseEnemies } from './loop-damage.ts';
import { absorbPickups, dropStar, eraseBullets } from './loop-spoils.ts';
import { fillBlanks } from './quiz.ts';
import { answerSpelling } from './spelling.ts';
import { wrapLoop } from './wrap.ts';

/** 이 판에서 올가미를 다시 쓰기까지. 화면이 남은 비율을 그릴 때도 쓴다. */
export function loopCooldown(state: GameState): number {
  const added = state.mods.loopCooldown + tierRules(state.config.tier).loopCooldown;
  return Math.max(0, LOOP.cooldown + added);
}

/** 방금 올가미가 지운 적(죽음 정리 전)의 경험치를 박자 맞추기의 배율로 올린다. */
function doubleXp(state: GameState): void {
  for (const enemy of state.enemies) {
    if (enemy.hp <= 0 && enemy.killer === 'loop') enemy.xp *= BEAT_GAME.xp;
  }
}

export function closeLoop(state: GameState, loop: Point[]): void {
  const { stats, trail, player } = state;
  const beat = onBeat(state);
  const habit = habitOf(state.config.characterId);
  // 지우는 것만 버릇이 넓힐 수 있다. 감싸기 · 상자 · 빈칸 · 낱말 카드 · 바닥의 경험치는 그은 고리다.
  const wiped = habit.widen?.(state, loop) ?? loop;
  const rate = beat ? BEAT_GAME.damage : 1;
  const { hits, kills } = eraseEnemies(state, wiped, rate, 'loop', loop);
  habit.after?.(state, loop, kills);
  wrapLoop(state, loop);
  if (beat && hits > 0) {
    doubleXp(state);
    scoreBeat(state, beat);
  }
  // 지운 적의 경험치는 죽음 정리에서 떨어지자마자 흡수된다.
  let absorbed = kills + absorbPickups(state, loop);
  const erased = eraseBullets(state, wiped);
  openBoxes(state, loop);
  fillBlanks(state, loop);
  answerSpelling(state, loop);
  if (kills >= LOOP.starKills) {
    dropStar(state, loop, LOOP.starXp * (beat ? BEAT_GAME.xp : 1));
    healByStar(state);
    absorbed += 1;
  }

  player.invulnerable = Math.max(player.invulnerable, LOOP.invulnerable);
  trail.guard = LOOP.invulnerable;
  stats.loops += 1;
  stats.loopKills += kills;
  stats.loopBest = Math.max(stats.loopBest, kills);
  if (kills > 0) recordLoop(state, loop);
  trail.points = [{ x: player.x, y: player.y }];
  trail.length = 0;
  trail.cooldown = loopCooldown(state);
  queueEcho(state, loop);
  state.events.push({ type: 'loop', points: loop, kills, hits, absorbed, erased });
}
