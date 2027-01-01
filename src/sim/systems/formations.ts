/** 사건이 적을 어떤 모양으로 내보내는가: 포위 · 떼 · 줄지어 오기 · 보스. */
import { bossData } from '../../data/bosses.ts';
import { enemyData } from '../../data/enemies.ts';
import { SPAWN, VIEW } from '../../data/rules.ts';
import type { WaveEventData } from '../../data/schema.ts';
import type { Point, SimContext } from '../types.ts';
import { edgePoint, spawnGroup, spawnPack } from './spawn.ts';

type EventOf<T extends WaveEventData['type']> = Extract<WaveEventData, { type: T }>;

/** 사건은 그때의 상한을 넘길 수 있지만 끝없이 넘지는 않는다. */
function room(ctx: SimContext, count: number): number {
  return Math.max(0, Math.min(count, SPAWN.eventCap - ctx.state.enemies.length));
}

/** 플레이어를 둥글게 둘러싼다. */
export function ring(ctx: SimContext, event: EventOf<'ring'>): void {
  const { player } = ctx.state;
  const count = room(ctx, event.count);
  const turn = ctx.random() * Math.PI * 2;
  for (let index = 0; index < count; index += 1) {
    const angle = turn + (index * Math.PI * 2) / count;
    ctx.spawn(
      event.enemy,
      player.x + Math.cos(angle) * SPAWN.ringRadius,
      player.y + Math.sin(angle) * SPAWN.ringRadius,
    );
  }
}

/** 한쪽 화면 밖에 뭉쳐 나타난다. */
export function swarm(ctx: SimContext, event: EventOf<'swarm'>): void {
  const center = edgePoint(ctx, SPAWN.swarmRadius);
  spawnPack(ctx.state, event.enemy, center, room(ctx, event.count), SPAWN.swarmRadius);
}

/** 화면 바로 밖, 플레이어에게서 angle 쪽 */
function edgeAt(player: Point, angle: number): Point {
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  const across = (VIEW.width / 2 + SPAWN.margin) / Math.abs(ux);
  const down = (VIEW.height / 2 + SPAWN.margin) / Math.abs(uy);
  const reach = Math.min(across, down);
  return { x: player.x + ux * reach, y: player.y + uy * reach };
}

/** 사방에서 줄지어 온다. */
export function march(ctx: SimContext, { enemy, rows }: EventOf<'march'>): void {
  const { state } = ctx;
  const turn = ctx.random() * Math.PI * 2;
  for (let index = 0; index < rows; index += 1) {
    const at = edgeAt(state.player, turn + (index * Math.PI * 2) / rows);
    spawnGroup(state, enemy, at, room(ctx, enemyData(enemy).group ?? 1));
  }
}

export function boss(ctx: SimContext, event: EventOf<'boss'>): void {
  const at = edgePoint(ctx, bossData(event.boss).radius);
  ctx.spawn(event.boss, at.x, at.y);
  ctx.emit({ type: 'boss', boss: event.boss, phase: 'spawn' });
}
