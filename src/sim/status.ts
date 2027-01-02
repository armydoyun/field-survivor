/** 상태마다 남은 시간을 읽는 곳. 화면은 표시를 그릴 때 이것만 묻는다. */
import type { FoeStatusId, MyStatusId } from '../data/schema.ts';
import { SLOW_LINGER } from '../data/statuses.ts';
import type { Enemy, Player } from './types.ts';

const READ: Record<FoeStatusId, (enemy: Enemy, time: number) => number> = {
  // 붙잡힌 마지막 틱(systems/enemies.ts)부터 센다.
  slow: ({ memory }, time) =>
    memory.slowed === undefined ? 0 : memory.slowed + SLOW_LINGER - time,
  stun: (enemy) => enemy.stun,
  check: (enemy, time) => (enemy.memory.checked ?? 0) - time,
  hush: (enemy, time) => (enemy.memory.hushed ?? 0) - time,
};

/** 남은 시간(초). 걸려 있지 않으면 0이다. time은 판의 시각 */
export function foeStatusLeft(id: FoeStatusId, enemy: Enemy, time: number): number {
  return Math.max(0, READ[id](enemy, time));
}

const MINE: Record<MyStatusId, (player: Player) => number> = {
  fast: (player) => player.haste,
};

/** 내 상태의 남은 시간(초). 걸려 있지 않으면 0이다. */
export function myStatusLeft(id: MyStatusId, player: Readonly<Player>): number {
  return Math.max(0, MINE[id](player));
}
