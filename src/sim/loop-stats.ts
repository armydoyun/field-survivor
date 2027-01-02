/** 올가미의 지금 수치: 선 길이 · 적 피해 · 보스 피해 · 조이는 거리 · 재사용 시간. */
import { LOOP } from '../data/rules.ts';
import { tierRules } from '../data/tiers.ts';
import { hpScale } from './scaling.ts';
import type { GameState, Modifiers } from './types.ts';

export function loopLength(mods: Modifiers): number {
  return LOOP.length * (1 + mods.trail);
}

function baseDamage(state: GameState): number {
  const base = LOOP.damage + LOOP.damagePerLevel * state.player.level;
  return base * (1 + state.mods.loopDamage);
}

/** 일반 적과 정예가 받는 피해. 적 체력과 같은 배율(시간 · 덧칠)로 커져 끝까지 한 번에 지운다. */
export function loopDamage(state: GameState): number {
  return baseDamage(state) * hpScale(state.time) * (1 + tierRules(state.config.tier).enemyHp);
}

/** 보스의 체력에는 시간 배율이 없으므로 올가미도 배율 없이 들어간다. */
export function loopBossDamage(state: GameState): number {
  return baseDamage(state) * LOOP.bossRate;
}

/** 조여들기: 그은 고리 바깥으로 이만큼까지 끌어들인다. */
export function loopPull(): number {
  return LOOP.pull;
}

/** 이 판에서 올가미를 다시 쓰기까지. 화면이 남은 비율을 그릴 때도 쓴다. */
export function loopCooldown(state: GameState): number {
  const added = state.mods.loopCooldown + tierRules(state.config.tier).loopCooldown;
  return Math.max(0, LOOP.cooldown + added);
}
