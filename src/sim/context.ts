/** 무기와 적의 코드가 받는 좁은 도구(SimContext)를 만든다. */
import { damageEnemy } from './damage.ts';
import { addHazard, addZone, shoot, spawnEnemy } from './entities.ts';
import { visitNear } from './grid.ts';
import type { Grid } from './grid.ts';
import { nextRandom } from './rng.ts';
import type { Enemy, GameState, SimContext } from './types.ts';

export function createContext(state: GameState, grid: Grid): SimContext {
  const near: SimContext['near'] = (x, y, radius) => {
    const found: Enemy[] = [];
    visitNear(grid, x, y, radius, (enemy) => found.push(enemy));
    return found;
  };
  return {
    state,
    near,
    random: () => nextRandom(state),
    emit: (event) => state.events.push(event),
    nearest(x, y, radius, count) {
      const gap = (enemy: Enemy) => (enemy.x - x) ** 2 + (enemy.y - y) ** 2;
      return near(x, y, radius)
        .sort((a, b) => gap(a) - gap(b) || a.id - b.id)
        .slice(0, count);
    },
    damage: (enemy, amount, source, options) => damageEnemy(state, enemy, amount, source, options),
    shoot: (spec) => shoot(state, spec),
    addZone: (spec) => addZone(state, spec),
    addHazard: (spec) => addHazard(state, spec),
    spawn: (type, x, y) => spawnEnemy(state, type, x, y),
  };
}
