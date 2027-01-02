/** 웨이브 · 사건 표의 모양. */
import type { BossId, EnemyId } from './ids.ts';

/** 한자리에 모여 나타나는 무리 */
export interface PackData {
  size: number;
  /** 가운데에서 이 거리 안에 흩어진다. */
  radius: number;
}

export interface WaveEntry {
  id: EnemyId;
  /** 마리 수의 비율. 뭉치로 나와도 전체에서 차지하는 몫은 같다. */
  weight: number;
  /** 없으면 한 마리씩 나온다. */
  pack?: PackData;
}

/** 판을 시작할 때 이미 있는 무리 */
export interface OpeningData {
  enemy: EnemyId;
  /** 플레이어에게서 뭉치 가운데까지의 거리 */
  distance: number;
  pack: PackData;
}

export interface WaveData {
  /** 이 줄이 시작되는 시각(초). 다음 줄 전까지 이어진다. */
  from: number;
  /** 초당 등장 수. 뭉치도 마리 수로 센다. */
  rate: number;
  /** 동시 상한 */
  cap: number;
  enemies: readonly WaveEntry[];
  /** 보스가 살아 있어도 등장량을 줄이지 않는다. 최종 보스의 줄은 표의 값이 이미 보스전의 양이다. */
  fixedRate?: boolean;
}

/** 정해진 시각에 한 번 일어나는 사건. 시각 순서로 적는다. */
export type WaveEventData =
  | { at: number; type: 'elite'; enemy: EnemyId; count: number }
  | { at: number; type: 'ring'; enemy: EnemyId; count: number }
  | { at: number; type: 'swarm'; enemy: EnemyId; count: number }
  /** 사방에서 무리 rows개가 플레이어 쪽으로 온다. 무리의 크기는 그 적의 group */
  | { at: number; type: 'march'; enemy: EnemyId; rows: number }
  | { at: number; type: 'boss'; boss: BossId }
  /** 낙서 상자 하나. 보스가 살아 있으면 쓰러질 때까지 미룬다. */
  | { at: number; type: 'box' }
  /** 지면 고유 사건: 빈칸 문제(모눈) · 박자 맞추기(오선지) · 맞춤법(원고지). 보스가 살아 있으면 쓰러질 때까지 미룬다. */
  | { at: number; type: 'quiz' }
  | { at: number; type: 'beat' }
  | { at: number; type: 'spelling' };

/** 무리가 나타나는 사건. 예고가 붙는다. */
export type ArrivalData = Extract<WaveEventData, { type: 'ring' | 'swarm' | 'march' | 'boss' }>;
