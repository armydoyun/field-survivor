/** 규칙이 바깥에 알리는 일. types.ts가 다시 내보내므로 어느 쪽에서 import해도 된다. */
import type { BossId, FoeId, WeaponId } from '../data/schema.ts';
import type { Choice, DamageSource, PickupKind, Point, Rank } from './types.ts';

export type GameEvent =
  | {
      type: 'fire';
      weapon: WeaponId;
      x: number;
      y: number;
      angle: number;
      /** 부채꼴 · 범위 공격이 실제로 닿은 크기. 발사체는 0 */
      radius: number;
      arc: number;
    }
  | { type: 'hit'; target: number; source: DamageSource; x: number; y: number; amount: number }
  | ({ type: 'kill'; target: number; source: DamageSource; enemy: FoeId; rank: Rank } & Mark)
  | { type: 'hurt'; amount: number }
  /** points는 닫힌 고리. absorbed는 흡수한 경험치 수(지운 적의 것 포함), erased는 지운 탄 수 */
  | { type: 'loop'; points: Point[]; kills: number; hits: number; absorbed: number; erased: number }
  | { type: 'pickup'; kind: PickupKind; x: number; y: number; value: number }
  | { type: 'levelup'; level: number }
  /** 상자는 자동으로 적용된다. 화면은 멈추지 않고 알림만 띄운다. */
  | { type: 'chest'; gains: Choice[] }
  | { type: 'boss'; boss: BossId; phase: 'spawn' | 'down' }
  | { type: 'end'; result: 'dead' | 'won' };

/** 사라진 것의 마지막 모습. 이미 목록에 없으므로 이벤트가 들고 있다. */
export interface Mark extends Point {
  radius: number;
  angle: number;
}
