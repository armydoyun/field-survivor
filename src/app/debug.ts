/** 주소 끝의 #debug를 읽는다. 자동 점검과 아직 공개하지 않은 지면에 쓴다. */
import type { StageId } from '../data/schema.ts';
import { STAGES } from '../data/stages/index.ts';

export interface DebugOptions {
  /** 자동 점검 도구에 판의 상태를 연다. */
  open: boolean;
  /** 새 판의 지면 */
  stage: StageId;
}

/** '#debug'는 1지면, '#debug=staff'는 오선지로 새 판을 시작한다. */
export function readDebug(hash: string): DebugOptions {
  const [name, wanted] = hash.split('=');
  const open = name === '#debug';
  const stage = open ? STAGES.find(({ id }) => id === wanted) : undefined;
  return { open, stage: stage?.id ?? 'grid' };
}
