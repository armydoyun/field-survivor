/** 플레이어 이동과 끌려가기. */
import { QUICK } from '../../data/habits.ts';
import { PLAYER, TICK } from '../../data/rules.ts';
import { healRate } from '../healing.ts';
import type { GameState, Input } from '../types.ts';

export function movePlayer(state: GameState, input: Input): void {
  const { player, mods } = state;
  player.px = player.x;
  player.py = player.y;
  player.invulnerable = Math.max(0, player.invulnerable - TICK);
  player.haste = Math.max(0, player.haste - TICK);
  player.hp = Math.min(player.maxHp, player.hp + mods.regen * healRate(state) * TICK);
  player.moving = input.x !== 0 || input.y !== 0;
  if (player.moving) walk(state, input);
  drag(state);
}

/** 한 틱에 걷는 거리(px) */
export function walkStep({ mods, player }: Readonly<GameState>): number {
  const haste = player.haste > 0 ? QUICK.haste : 1;
  return PLAYER.speed * (1 + mods.speed) * haste * TICK;
}

function walk(state: GameState, input: Input): void {
  const { player } = state;
  // 대각선으로도 같은 빠르기
  const length = Math.hypot(input.x, input.y);
  player.facing = { x: input.x / length, y: input.y / length };
  const step = walkStep(state);
  player.x += player.facing.x * step;
  player.y += player.facing.y * step;
}

/** 빨아들이는 적 쪽으로 끌려간다. 힘은 적이 memory.pull에 적어 둔다. */
function drag(state: GameState): void {
  const { player } = state;
  for (const enemy of state.enemies) {
    if (enemy.pose !== 'suck' || enemy.hp <= 0) continue;
    const gap = Math.hypot(enemy.x - player.x, enemy.y - player.y);
    if (gap === 0) continue;
    const step = Math.min(gap, (enemy.memory.pull ?? 0) * TICK);
    player.x += ((enemy.x - player.x) / gap) * step;
    player.y += ((enemy.y - player.y) / gap) * step;
  }
}
