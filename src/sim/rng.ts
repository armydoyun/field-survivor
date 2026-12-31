/** 시드 난수. */

/* eslint-disable @typescript-eslint/no-magic-numbers -- mulberry32의 정해진 상수들 */

/** 시드 난수(mulberry32). 상태는 GameState.rng 하나뿐이다. 0 이상 1 미만을 돌려준다. */
export function nextRandom(holder: { rng: number }): number {
  holder.rng = (holder.rng + 0x6d2b79f5) >>> 0;
  let value = holder.rng;
  value = Math.imul(value ^ (value >>> 15), value | 1);
  value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
  return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
}
