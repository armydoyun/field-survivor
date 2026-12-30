import { PLAYER, TICK } from '../../data/rules.ts';
import type { GameState, Input } from '../types.ts';

export function movePlayer(state: GameState, input: Input): void {
  const { player, mods } = state;
  player.px = player.x;
  player.py = player.y;
  player.invulnerable = Math.max(0, player.invulnerable - TICK);
  player.hp = Math.min(player.maxHp, player.hp + mods.regen * TICK);
  player.moving = input.x !== 0 || input.y !== 0;
  if (!player.moving) return;

  // 대각선으로도 같은 빠르기
  const length = Math.hypot(input.x, input.y);
  player.facing = { x: input.x / length, y: input.y / length };
  const step = PLAYER.speed * (1 + mods.speed) * TICK;
  player.x += player.facing.x * step;
  player.y += player.facing.y * step;
}
