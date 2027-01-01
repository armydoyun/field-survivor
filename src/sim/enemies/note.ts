/** 음표: 다섯이 한 줄로, 나타날 때 플레이어가 있던 쪽으로 곧게 지나간다. */
import { NOTE } from '../../data/enemies.ts';
import { VIEW } from '../../data/rules.ts';
import { spawnEnemy } from '../entities.ts';
import type { Enemy, EnemyDef, GameState, Point } from '../types.ts';
import { advance, angleTo } from './steer.ts';

/** head에서 angle 쪽을 보고 뒤로 늘어선 자리 */
function behind(head: Point, angle: number, index: number): Point {
  const back = index * NOTE.gap;
  return { x: head.x - Math.cos(angle) * back, y: head.y - Math.sin(angle) * back };
}

/** 앞에서부터 한 줄로 세우고 모두 같은 쪽을 보게 한다. */
function lineUp(notes: readonly Enemy[], head: Point, angle: number): void {
  notes.forEach((note, index) => {
    const { x, y } = behind(head, angle, index);
    Object.assign(note, { x, y, px: x, py: y, angle });
  });
}

function isOffScreen({ player }: GameState, { x, y }: Point): boolean {
  return Math.abs(x - player.x) > VIEW.width / 2 || Math.abs(y - player.y) > VIEW.height / 2;
}

/** 방향은 다시 들어올 때만 바뀐다. 밀려도 그대로 간다. */
export const note: EnemyDef = {
  id: 'note',
  gather(state, at, count) {
    const row = Array.from({ length: count }, () => spawnEnemy(state, 'note', at.x, at.y));
    lineUp(row, at, angleTo(at, state.player));
    for (const member of row) member.memory.row = row[0].id;
    return row;
  },
  spots(head, toward, count) {
    const angle = angleTo(head, toward);
    return Array.from({ length: count }, (_, index) => behind(head, angle, index));
  },
  /** 화면을 벗어난 같은 줄도 데려와 다시 한 줄로 들어온다. */
  recalled(state, enemy) {
    const others = state.enemies.filter(
      (other) =>
        other !== enemy &&
        other.type === 'note' &&
        other.memory.row === enemy.memory.row &&
        isOffScreen(state, other),
    );
    lineUp([enemy, ...others], { x: enemy.x, y: enemy.y }, angleTo(enemy, state.player));
  },
  update(_ctx, enemy) {
    advance(enemy, enemy.angle, enemy.speed);
  },
};
