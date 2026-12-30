import { SPAWN, TICK, VIEW } from '../../data/rules.ts';
import type { EnemyId, WaveData } from '../../data/schema.ts';
import { WAVES } from '../../data/waves.ts';
import type { Enemy, Point, SimContext } from '../types.ts';

export function currentWave(time: number): WaveData {
  return WAVES.findLast((wave) => wave.from <= time) ?? WAVES[0];
}

/** 화면 바로 밖의 네모 테두리에서 고른 자리 */
function edgePoint(ctx: SimContext): Point {
  const { player } = ctx.state;
  const halfWidth = VIEW.width / 2 + SPAWN.margin;
  const halfHeight = VIEW.height / 2 + SPAWN.margin;
  const along = ctx.random() * 2 - 1;
  const side = ctx.random() < 1 / 2 ? -1 : 1;
  // 긴 변에 그만큼 더 자주 나와야 사방이 고르다.
  if (ctx.random() < halfWidth / (halfWidth + halfHeight)) {
    return { x: player.x + along * halfWidth, y: player.y + side * halfHeight };
  }
  return { x: player.x + side * halfWidth, y: player.y + along * halfHeight };
}

function pickEnemy(ctx: SimContext, wave: WaveData): EnemyId {
  const total = wave.enemies.reduce((sum, entry) => sum + entry.weight, 0);
  let roll = ctx.random() * total;
  for (const entry of wave.enemies) {
    roll -= entry.weight;
    if (roll < 0) return entry.id;
  }
  return wave.enemies[0].id;
}

/** 멀리 뒤처진 적은 화면 밖 가까운 자리로 다시 들어온다. 도망만으로 적을 떼어 낼 수 없다. */
function recall(ctx: SimContext, enemy: Enemy): void {
  const { player } = ctx.state;
  const dx = Math.abs(enemy.x - player.x) - VIEW.width / 2;
  const dy = Math.abs(enemy.y - player.y) - VIEW.height / 2;
  if (enemy.rank === 'boss' || Math.max(dx, dy) < SPAWN.leash) return;
  const point = edgePoint(ctx);
  enemy.x = point.x;
  enemy.y = point.y;
  enemy.phase = 'move';
  enemy.warning = null;
}

export function spawnWave(ctx: SimContext): void {
  const { state } = ctx;
  for (const enemy of state.enemies) recall(ctx, enemy);
  const wave = currentWave(state.time);
  state.director.debt += wave.rate * TICK;
  while (state.director.debt >= 1) {
    state.director.debt -= 1;
    if (state.enemies.length >= wave.cap) continue;
    const point = edgePoint(ctx);
    ctx.spawn(pickEnemy(ctx, wave), point.x, point.y);
  }
}
