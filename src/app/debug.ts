/** 주소 끝의 #debug를 읽는다. 자동 점검과, 잠긴 지면을 바로 열어 보는 데 쓴다. */
import type { StageId } from '../data/schema.ts';
import { STAGES } from '../data/stages/index.ts';

export interface DebugOptions {
  /** 자동 점검 도구에 판의 상태를 연다. */
  open: boolean;
  /** 잠겨 있어도 이 지면으로 새 판을 시작한다. 없으면 고른 지면 */
  stage: StageId | null;
}

/** '#debug'는 고른 지면, '#debug=staff'는 언제나 그 지면(staff · manuscript)으로 새 판을 시작한다. */
export function readDebug(hash: string): DebugOptions {
  const [name, wanted] = hash.split('=');
  const open = name === '#debug';
  const stage = open ? STAGES.find(({ id }) => id === wanted) : undefined;
  return { open, stage: stage?.id ?? null };
}
