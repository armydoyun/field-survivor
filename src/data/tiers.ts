/** 덧칠 단계마다 더해지는 조건. */
import type { TierData, TierRules } from './schema.ts';

/** 단계마다 더 받는 골드 */
const GOLD = 0.2;

/** 덧칠(UPDATE-1.md 4절). TIERS[0]이 1단계이고, 조건은 아래로 갈수록 쌓인다. */
export const TIERS: readonly TierData[] = [
  { text: '적 체력 +20%', rules: { enemyHp: 0.2, gold: GOLD } },
  { text: '초당 등장 +20%', rules: { spawnRate: 0.2, gold: GOLD } },
  { text: '회복량 절반', rules: { healing: -0.5, gold: GOLD } },
  { text: '보스 패턴 간격 -20%', rules: { bossInterval: -0.2, gold: GOLD } },
  { text: '올가미 재사용 +0.5초', rules: { loopCooldown: 0.5, gold: GOLD } },
];

/** 그 단계까지 쌓인 조건. 0단계는 모두 0이다. */
export function tierRules(tier: number): TierRules {
  const total: TierRules = {
    enemyHp: 0,
    spawnRate: 0,
    healing: 0,
    bossInterval: 0,
    loopCooldown: 0,
    gold: 0,
  };
  for (const { rules } of TIERS.slice(0, tier)) {
    for (const key of Object.keys(rules) as (keyof TierRules)[]) total[key] += rules[key] ?? 0;
  }
  return total;
}
