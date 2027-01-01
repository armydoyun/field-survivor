/** 쌍음표: 두 머리가 보로 이어져 함께 걷는다. 보에 닿아도 아프다. */
import { PAIR, STEM } from '../../data/enemies.ts';
import { spawnEnemy } from '../entities.ts';
import { closestOnSegment, distance, mix } from '../geometry.ts';
import { isHushed } from '../habits/librarian.ts';
import type { Enemy, EnemyDef, GameState, Point } from '../types.ts';
import { advance, angleTo } from './steer.ts';

/** 살아 있는 짝. 없으면 undefined */
export function mateOf(state: Readonly<GameState>, enemy: Enemy): Enemy | undefined {
  if (enemy.mate === undefined) return undefined;
  return state.enemies.find((other) => other.id === enemy.mate && other.hp > 0);
}

/** 기둥의 끝. 보는 두 끝을 잇는다. */
export function stemTip(at: Point, radius: number): Point {
  return { x: at.x + STEM.x * radius, y: at.y + STEM.y * radius };
}

/** 짝에게서 떨어져 있어야 할 자리 쪽으로 조금 옮긴다. 밀리거나 멈칫한 짝을 끌고 간다. */
function keepSpan(enemy: Enemy, mate: Enemy): void {
  const { side } = enemy.memory;
  const goal = { x: mate.x + side * PAIR.span, y: mate.y - side * PAIR.rise };
  Object.assign(enemy, mix(enemy, goal, PAIR.stiffness));
}

export const pair: EnemyDef = {
  id: 'pair',
  /** 둘이 함께 나온다. 한 자리만 남았으면 나오지 않는다. */
  gather(state, at, count) {
    if (count < 2) return [];
    const heads = [-1, 1].map((side) => {
      const x = at.x + (side * PAIR.span) / 2;
      const y = at.y - (side * PAIR.rise) / 2;
      const head = spawnEnemy(state, 'pair', x, y);
      head.memory.side = side;
      return head;
    });
    heads[0].mate = heads[1].id;
    heads[1].mate = heads[0].id;
    return heads;
  },
  recalled(state, enemy, from) {
    const mate = mateOf(state, enemy);
    if (!mate) return;
    mate.x += enemy.x - from.x;
    mate.y += enemy.y - from.y;
  },
  update({ state }, enemy) {
    const mate = mateOf(state, enemy);
    if (!mate) {
      advance(enemy, angleTo(enemy, state.player), enemy.speed);
      return;
    }
    // 보의 가운데가 플레이어에게 온다. 두 머리 사이에 가만히 서서 피할 수 없다.
    const tips = [stemTip(enemy, enemy.radius), stemTip(mate, mate.radius)];
    advance(enemy, angleTo(mix(tips[0], tips[1], 1 / 2), state.player), enemy.speed);
    keepSpan(enemy, mate);
  },
  touches(state, enemy) {
    const mate = mateOf(state, enemy);
    // 한쪽 머리라도 '정숙'에 멈췄으면 보도 아프지 않다.
    if (!mate || isHushed(mate, state.time)) return false;
    const { player } = state;
    const bar = [stemTip(enemy, enemy.radius), stemTip(mate, mate.radius)];
    const gap = distance(player, closestOnSegment(player, bar[0], bar[1]));
    return gap <= PAIR.barWidth / 2 + player.radius;
  },
  /** 한 틱에 닫히는 고리는 하나뿐이므로, 함께 올가미에 지워졌으면 한 고리다. */
  xpRate(enemy, dead) {
    const mate = dead.find((other) => other.id === enemy.mate);
    return enemy.killer === 'loop' && mate?.killer === 'loop' ? PAIR.togetherXp : 1;
  },
};
