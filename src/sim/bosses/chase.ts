/** 보스가 함께 쓰는 걷기. */
import { CHASE } from '../../data/bosses.ts';
import { distance } from '../geometry.ts';
import { advance, angleTo } from '../enemies/steer.ts';
import type { Enemy, SimContext } from '../types.ts';

/** 플레이어에게 걸어간다. 화면 밖으로 멀리 처지면 서두른다. */
export function chase(ctx: SimContext, enemy: Enemy, speed: number = enemy.speed): void {
  const { player } = ctx.state;
  const haste = distance(enemy, player) > CHASE.far ? CHASE.haste : 1;
  advance(enemy, angleTo(enemy, player), speed * haste);
}
