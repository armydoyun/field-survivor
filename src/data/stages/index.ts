/** 지면 목록. 새 지면은 파일을 만들고 여기에 한 줄을 더한다. */
import type { StageData, StageId } from '../schema.ts';
import { GRID } from './grid.ts';
import { STAFF } from './staff.ts';

export const STAGES: readonly StageData[] = [GRID, STAFF];

export function stageData(id: StageId): StageData {
  const data = STAGES.find((stage) => stage.id === id);
  if (!data) throw new Error(`지면 데이터가 없다: ${id}`);
  return data;
}
