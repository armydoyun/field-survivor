/** 가까운 적을 빨리 찾는 공간 해시. */
import { CROWD } from '../data/rules.ts';
import { isEntering } from './entrance.ts';
import type { Enemy } from './types.ts';

/** 적을 칸으로 나눈 공간 해시. 틱마다 새로 만들고 상태에 담지 않는다. */
export interface Grid {
  cells: Map<number, Enemy[]>;
  /** 가장 큰 적의 반지름. 찾는 범위를 이만큼 넓혀 큰 적을 놓치지 않는다. */
  reach: number;
}

/** 칸 좌표 둘을 정수 하나로 묶는다. 한 판에서 갈 수 있는 거리보다 충분히 크다. */
// eslint-disable-next-line @typescript-eslint/no-magic-numbers -- 게임 수치가 아니다.
const STRIDE = 2 ** 20;

function cellOf(value: number): number {
  return Math.floor(value / CROWD.gridCell);
}

export function buildGrid(enemies: readonly Enemy[]): Grid {
  const grid: Grid = { cells: new Map(), reach: 0 };
  for (const enemy of enemies) {
    if (enemy.hp <= 0 || isEntering(enemy)) continue;
    const key = cellOf(enemy.x) * STRIDE + cellOf(enemy.y);
    const cell = grid.cells.get(key);
    if (cell) cell.push(enemy);
    else grid.cells.set(key, [enemy]);
    grid.reach = Math.max(grid.reach, enemy.radius);
  }
  return grid;
}

/** 원에 몸이 닿는 적마다 visit을 부른다. 그사이 죽은 적은 건너뛴다. */
export function visitNear(
  grid: Grid,
  x: number,
  y: number,
  radius: number,
  visit: (enemy: Enemy) => void,
): void {
  const reach = radius + grid.reach;
  const right = cellOf(x + reach);
  const bottom = cellOf(y + reach);
  for (let column = cellOf(x - reach); column <= right; column += 1) {
    for (let row = cellOf(y - reach); row <= bottom; row += 1) {
      for (const enemy of grid.cells.get(column * STRIDE + row) ?? []) {
        const limit = radius + enemy.radius;
        const dx = enemy.x - x;
        const dy = enemy.y - y;
        if (enemy.hp > 0 && dx * dx + dy * dy <= limit * limit) visit(enemy);
      }
    }
  }
}
