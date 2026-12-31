/** 덧칠 표의 모양. */

/** 덧칠이 바꾸는 값. 비율은 0.1 = +10%. 고른 단계까지의 것을 모두 더한다(data/tiers.ts). */
export interface TierRules {
  /** 일반 적과 정예의 체력. 올가미 피해(보스 제외)에도 같이 곱한다. */
  enemyHp: number;
  /** 초당 등장. 동시 상한은 그대로다. */
  spawnRate: number;
  /** 회복량(초당 회복 · 회복 카드) */
  healing: number;
  /** 보스 패턴의 간격 */
  bossInterval: number;
  /** 올가미 재사용에 더하는 초 */
  loopCooldown: number;
  gold: number;
}

export interface TierData {
  /** 더해지는 조건을 화면에 보이는 한 줄 */
  text: string;
  rules: Partial<TierRules>;
}
