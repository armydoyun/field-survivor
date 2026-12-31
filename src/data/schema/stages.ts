/** 지면의 모양: 지면마다 달라지는 것 전부. */
import type { BossId, PaperId, StageId } from './ids.ts';
import type { OpeningData, WaveData, WaveEventData } from './waves.ts';

export interface StageData {
  id: StageId;
  name: string;
  /** 바탕 그림. 그리는 곳은 render/paper.ts */
  paper: PaperId;
  opening: OpeningData;
  /** 시각 순서 */
  waves: readonly WaveData[];
  /** 시각 순서 */
  events: readonly WaveEventData[];
  /** 이 보스를 잡으면 승리 */
  finalBoss: BossId;
}
