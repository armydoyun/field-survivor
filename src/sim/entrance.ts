/** 보스가 그려지는 동안. 그동안은 움직이지 않고, 주지도 받지도 않으며, 노릴 수 없다. */
import { BOSS_ENTRANCE } from '../data/events.ts';
import { TICK } from '../data/rules.ts';
import type { Enemy } from './types.ts';

export function beginEntrance(enemy: Enemy): void {
  enemy.entrance = 0;
}

export function isEntering(enemy: Enemy): boolean {
  return enemy.entrance !== undefined && enemy.entrance < BOSS_ENTRANCE.time;
}

/** 시계를 돌린다. 이름까지 다 사라지면 지운다. */
export function tickEntrance(enemy: Enemy): void {
  if (enemy.entrance === undefined) return;
  enemy.entrance += TICK;
  if (enemy.entrance >= BOSS_ENTRANCE.time + BOSS_ENTRANCE.linger) delete enemy.entrance;
}
