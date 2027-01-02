/** 상태마다 남은 시간을 읽는 곳. 화면은 표시를 그릴 때 이것만 묻는다. */
import type { FoeStatusId } from '../data/schema.ts';
import type { Enemy } from './types.ts';

const READ: Record<FoeStatusId, (enemy: Enemy, time: number) => number> = {
  stun: (enemy) => enemy.stun,
  check: (enemy, time) => (enemy.memory.checked ?? 0) - time,
  hush: (enemy, time) => (enemy.memory.hushed ?? 0) - time,
};

/** 남은 시간(초). 걸려 있지 않으면 0이다. time은 판의 시각 */
export function foeStatusLeft(id: FoeStatusId, enemy: Enemy, time: number): number {
  return Math.max(0, READ[id](enemy, time));
}
