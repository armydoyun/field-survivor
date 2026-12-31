/** 적 · 보스 표의 모양. */
import type { BossId, FoeId } from './ids.ts';

export interface EnemyData {
  id: FoeId;
  name: string;
  hp: number;
  speed: number;
  /** 접촉 피해 */
  damage: number;
  xp: number;
  radius: number;
  /** 밀리지 않는다. */
  heavy?: boolean;
  /** 언제나 이만큼 함께 나온다(줄 · 짝). 없으면 하나 */
  group?: number;
  /** 동시에 이만큼까지만 있다. */
  limit?: number;
}

export interface BossData extends EnemyData {
  id: BossId;
  gold: number;
}
