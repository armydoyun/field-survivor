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
}

export interface BossData extends EnemyData {
  id: BossId;
  gold: number;
  /** 이 보스를 잡으면 승리 */
  final?: boolean;
}
