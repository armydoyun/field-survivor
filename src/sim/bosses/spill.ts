/** 쏟아진 잉크: 웅덩이를 깔고 방울을 부른다. */
import { SPILL } from '../../data/bosses.ts';
import { TICK } from '../../data/rules.ts';
import type { Enemy, EnemyDef, GameState, Mark, Point, SimContext } from '../types.ts';
import { announce } from '../enemies/steer.ts';
import { containsCircle } from '../geometry.ts';
import { chase } from './chase.ts';
import { every } from './pace.ts';

/** 첫 웅덩이는 발밑에 생겨 서 있는 사람을 쫓아낸다. */
function pour(ctx: SimContext): void {
  const { player } = ctx.state;
  for (let index = 0; index < SPILL.puddles; index += 1) {
    const angle = ctx.random() * Math.PI * 2;
    const reach = index === 0 ? 0 : SPILL.spread * Math.sqrt(ctx.random());
    ctx.addHazard({
      owner: 'spill',
      x: player.x + Math.cos(angle) * reach,
      y: player.y + Math.sin(angle) * reach,
      shape: { type: 'circle', radius: SPILL.puddleRadius },
      damage: SPILL.puddleDamage,
      warn: SPILL.puddleWarn,
      life: SPILL.puddleLife,
      attack: 'puddle',
    });
  }
}

function summon(ctx: SimContext, enemy: Enemy): void {
  const blots = ctx.state.enemies.filter((other) => other.type === 'blot').length;
  if (blots >= SPILL.summonLimit) return;
  const turn = ctx.random() * Math.PI * 2;
  const reach = enemy.radius + SPILL.summonGap;
  for (let index = 0; index < SPILL.summons; index += 1) {
    const angle = turn + (index * Math.PI * 2) / SPILL.summons;
    ctx.spawn('blot', enemy.x + Math.cos(angle) * reach, enemy.y + Math.sin(angle) * reach);
  }
  announce(ctx, enemy, 'summon', 'act');
}

/** 통째로 고리 안에 든 웅덩이를 지운다. 예고 중인 것도 지워진다. */
function wipePuddles(state: GameState, loop: readonly Point[]): Mark[] {
  const wiped: Mark[] = [];
  state.hazards = state.hazards.filter(({ attack, shape, x, y }) => {
    if (attack !== 'puddle' || shape.type !== 'circle') return true;
    if (!containsCircle({ x, y }, shape.radius, loop)) return true;
    wiped.push({ x, y, radius: shape.radius, angle: 0 });
    return false;
  });
  return wiped;
}

/** 쏟아진 잉크: 천천히 다가오며 웅덩이를 만들고 방울을 부른다. */
export const spill: EnemyDef = {
  id: 'spill',
  wipe: wipePuddles,
  update(ctx, enemy) {
    const { memory } = enemy;
    memory.puddle = (memory.puddle ?? SPILL.puddleFirst) - TICK;
    memory.summon = (memory.summon ?? SPILL.summonFirst) - TICK;
    chase(ctx, enemy);
    if (memory.puddle <= 0) {
      memory.puddle = every(ctx.state, SPILL.puddleEvery);
      pour(ctx);
    }
    if (memory.summon <= 0) {
      memory.summon = every(ctx.state, SPILL.summonEvery);
      summon(ctx, enemy);
    }
  },
};
