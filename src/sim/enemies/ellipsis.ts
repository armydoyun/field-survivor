/** 말줄임표: 점 셋이 한 줄로 이어 다닌다. 남기면 다시 셋이 되고, 한 고리에 지우면 경험치가 두 배다. */
import { ELLIPSIS, enemyData } from '../../data/enemies.ts';
import { TICK } from '../../data/rules.ts';
import { spawnEnemy } from '../entities.ts';
import { distance } from '../geometry.ts';
import type { Enemy, EnemyDef, GameState, Point, SimContext } from '../types.ts';
import { advance, angleTo } from './steer.ts';

const size = (): number => enemyData('ellipsis').group ?? 1;

/** memory.group은 첫 점의 id, memory.order는 줄에서의 차례다. 살아 있는 것을 앞에서부터 */
function lineOf(state: Readonly<GameState>, group: number): Enemy[] {
  return state.enemies
    .filter((other) => other.type === 'ellipsis' && other.memory.group === group && other.hp > 0)
    .sort((a, b) => a.memory.order - b.memory.order);
}

/** head에서 toward를 보고 뒤로 늘어선 자리 */
function behind(head: Point, toward: Point, index: number, radius: number): Point {
  const angle = angleTo(head, toward);
  const back = index * (radius * 2 + ELLIPSIS.space);
  return { x: head.x - Math.cos(angle) * back, y: head.y - Math.sin(angle) * back };
}

/** 모자란 만큼 맨 뒤의 점 뒤(나에게서 먼 쪽)에 새로 찍는다. */
function regrow(ctx: SimContext, line: readonly Enemy[]): void {
  const tail = line[line.length - 1];
  const { group, order } = tail.memory;
  for (let index = 1; index <= size() - line.length; index += 1) {
    const at = behind(tail, ctx.state.player, index, tail.radius);
    const dot = ctx.spawn('ellipsis', at.x, at.y);
    Object.assign(dot.memory, { group, order: order + index });
  }
}

export const ellipsis: EnemyDef = {
  id: 'ellipsis',
  /** 셋이 함께 나온다. 자리가 모자라면 나오지 않는다. */
  gather(state, at, count) {
    if (count < size()) return [];
    const { radius } = enemyData('ellipsis');
    const dots = Array.from({ length: size() }, (_, index) => {
      const spot = behind(at, state.player, index, radius);
      return spawnEnemy(state, 'ellipsis', spot.x, spot.y);
    });
    dots.forEach((dot, order) => Object.assign(dot.memory, { group: dots[0].id, order }));
    dots[0].memory.lead = 1;
    return dots;
  },
  spots(head, toward, count) {
    const { radius } = enemyData('ellipsis');
    return Array.from({ length: count }, (_, index) => behind(head, toward, index, radius));
  },
  recalled(state, enemy, from) {
    for (const other of lineOf(state, enemy.memory.group)) {
      if (other === enemy) continue;
      other.x += enemy.x - from.x;
      other.y += enemy.y - from.y;
    }
  },
  /** 멈췄어도 앞장을 잇고, 다시 셋이 되는 때는 온다. */
  linger(ctx, enemy) {
    const { group } = enemy.memory;
    if (group === undefined) return;
    const line = lineOf(ctx.state, group);
    enemy.memory.lead = line[0] === enemy ? 1 : 0;
    if (line.length >= size()) {
      delete enemy.memory.regrowAt;
      return;
    }
    const { time } = ctx.state;
    enemy.memory.regrowAt ??= time + ELLIPSIS.regrow;
    if (time >= enemy.memory.regrowAt) regrow(ctx, line);
  },
  /** 앞장선 점은 나에게, 나머지는 바로 앞의 점을 따라간다. */
  update({ state }, enemy) {
    const line = lineOf(state, enemy.memory.group);
    const ahead = line[line.indexOf(enemy) - 1];
    if (!ahead) {
      advance(enemy, angleTo(enemy, state.player), enemy.speed);
      return;
    }
    const slack = distance(enemy, ahead) - enemy.radius - ahead.radius - ELLIPSIS.space;
    if (slack <= 0) return;
    const speed = Math.min(enemy.speed * ELLIPSIS.catchUp, slack / TICK);
    advance(enemy, angleTo(enemy, ahead), speed);
  },
  /** 한 틱에 닫히는 고리는 하나뿐이므로, 셋이 함께 올가미에 지워졌으면 한 고리다. */
  xpRate(enemy, dead) {
    const { group } = enemy.memory;
    if (group === undefined || enemy.killer !== 'loop') return 1;
    const together = dead.filter(
      (other) =>
        other.type === 'ellipsis' && other.memory.group === group && other.killer === 'loop',
    );
    return together.length === size() ? ELLIPSIS.togetherXp : 1;
  },
};
