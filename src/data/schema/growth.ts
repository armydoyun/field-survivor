/** 키우는 것의 모양: 배율(Modifiers) · 도구 · 캐릭터 · 영구 강화. */
import type { BossId, CharacterId, MetaId, PassiveId, StampId, WeaponId } from './ids.ts';

/**
 * 캐릭터 · 도구 · 영구 강화가 바꾸는 값. 비율은 0.1 = +10%이고, 같은 칸끼리는 더한다.
 * 새 도구나 강화는 데이터에 한 줄을 더하면 적용된다.
 */
export interface Modifiers {
  damage: number;
  /** 무기 주기. 음수면 빨라진다. */
  interval: number;
  area: number;
  count: number;
  speed: number;
  maxHp: number;
  /** 초당 회복 */
  regen: number;
  magnetRate: number;
  magnetFlat: number;
  trail: number;
  loopDamage: number;
  gold: number;
  rerolls: number;
  /** 내 선에 닿아 있는 적의 속도. 음수면 느려진다(보스 제외). */
  inkSlow: number;
  /** 덧그리기의 두 번째 고리가 주는 피해의 비율. 0이면 덧그리지 않는다. */
  echo: number;
  /** 올가미 재사용 시간에 더하는 초. 음수면 짧아진다. */
  loopCooldown: number;
}

export type ModifierId = keyof Modifiers;

export interface PassiveData {
  id: PassiveId;
  name: string;
  text: string;
  maxLevel: number;
  perLevel: Partial<Modifiers>;
  /** 레벨에 비례하지 않는 도구. levels[n-1]이 Lv n의 합계이고 perLevel은 쓰지 않는다. */
  levels?: readonly Partial<Modifiers>[];
}

/** 이 보스를 잡거나 이 도장을 찍으면 풀린다. note는 잠긴 카드에 적는 짧은 글 */
export type Unlock = { boss: BossId } | { stamp: StampId; note: string };

export interface CharacterData {
  id: CharacterId;
  name: string;
  text: string;
  weapon: WeaponId;
  bonus: Partial<Modifiers>;
  /** 여는 조건. 없으면 처음부터 쓸 수 있다. */
  unlock?: Unlock;
}

export interface MetaData {
  id: MetaId;
  name: string;
  maxLevel: number;
  perLevel: Partial<Modifiers>;
  /** prices[n]은 Lv n에서 n+1로 올리는 골드. maxLevel만큼 있다. */
  prices: readonly number[];
}
