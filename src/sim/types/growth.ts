/** 계약: 주울 것 · 무기 칸 · 도구 칸 · 레벨업 선택지. */
import type { Branch, ItemId, PassiveId, WeaponId } from '../../data/schema.ts';
import type { Body } from './body.ts';

/** xp 경험치 · star 별 · chest 도장 상자 · 문구 아이템 */
export type PickupKind = 'xp' | 'star' | 'chest' | ItemId;

export interface Pickup extends Body {
  readonly id: number;
  kind: PickupKind;
  /** 경험치. 상자와 아이템은 0 */
  value: number;
  /** 끌려오는 속도. 0이면 가만히 있다. */
  pull: number;
  /** 올가미에 들었다. 같은 틱에 바로 먹는다. */
  absorbed: boolean;
}

export interface WeaponSlot {
  id: WeaponId;
  level: number;
  evolution: Branch | null;
  /** 다음 발동까지 */
  cooldown: number;
  /** 무기 파일이 자유롭게 쓰는 기억(회전 각도, 남은 연발 등) */
  memory: Record<string, number>;
}

export interface PassiveSlot {
  id: PassiveId;
  level: number;
}

/** level은 고른 뒤의 레벨이다. 1이면 새로 얻는다. */
export type Choice =
  | { kind: 'weapon'; id: WeaponId; level: number }
  | { kind: 'passive'; id: PassiveId; level: number }
  | { kind: 'evolve'; id: WeaponId; branch: Branch }
  | { kind: 'heal'; amount: number }
  | { kind: 'gold'; amount: number };
