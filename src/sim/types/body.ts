/** 계약: 자리와 몸. */
import type {
  BossId,
  Branch,
  CharacterId,
  EnemyId,
  FoeAttack,
  FoeId,
  MetaId,
  Modifiers,
  PassiveId,
  StampId,
  WeaponId,
  WeaponStats,
  WrapId,
} from '../../data/schema.ts';

export type { BossId, Branch, CharacterId, EnemyId, FoeId, MetaId, Modifiers, PassiveId };
export type { FoeAttack, StampId, WeaponId, WeaponStats, WrapId };
/** 무기와 적을 만들 때 쓰는 나머지 절반의 계약 */
/** step · choose · reroll에서 일어난 일 */
/** 적과 보스 */

export interface Point {
  x: number;
  y: number;
}

/** 움직이는 모든 것. px · py는 직전 틱의 자리로, 화면이 틱 사이를 메울 때 쓴다. */
export interface Body extends Point {
  px: number;
  py: number;
  radius: number;
}
