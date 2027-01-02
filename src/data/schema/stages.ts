/** 지면의 모양: 지면마다 달라지는 것 전부. */
import type { BossId, PaperId, StageId } from './ids.ts';
import type { OpeningData, WaveData, WaveEventData } from './waves.ts';

/** 아무 지면이나 wins번 이기기, 또는 won 지면을 한 번 이기기. text는 화면에 적는 조건 */
export type StageNeeds = { text: string } & ({ wins: number } | { won: StageId });

export interface StageData {
  id: StageId;
  name: string;
  /** 처음부터 열려 있지 않으면, 여는 조건 */
  needs?: StageNeeds;
  /** 아직 공개하지 않은 지면. #debug=<id>로만 열리고 고르기 화면 · 저장 · 도장에 나오지 않는다. */
  hidden?: boolean;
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
