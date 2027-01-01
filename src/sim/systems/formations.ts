/**
 * 사건이 적을 어떤 모양으로 내보내는가: 포위 · 떼 · 줄지어 오기 · 보스.
 * layout이 플레이어에게서 본 자리를 뽑고, arrive가 그때의 플레이어 둘레에 내보낸다.
 */
import { enemyData } from '../../data/enemies.ts';
import { BOSS_ENTRANCE } from '../../data/events.ts';
import { SPAWN, VIEW } from '../../data/rules.ts';
import type { ArrivalData, WaveEventData } from '../../data/schema.ts';
import { enemyDef } from '../enemies/index.ts';
import { beginEntrance } from '../entrance.ts';
import type { Point, SimContext } from '../types.ts';
import { edgePoint, packSpots, spawnGroup } from './spawn.ts';

type EventOf<T extends ArrivalData['type']> = Extract<ArrivalData, { type: T }>;

export function isArrival(event: WaveEventData): event is ArrivalData {
  return ['ring', 'swarm', 'march', 'boss'].includes(event.type);
}

/** 사건은 그때의 상한을 넘길 수 있지만 끝없이 넘지는 않는다. */
function room(ctx: SimContext, count: number): number {
  return Math.max(0, Math.min(count, SPAWN.eventCap - ctx.state.enemies.length));
}

/** 자리가 모자라면 고르게 덜어 낸다. */
function thin(spots: readonly Point[], count: number): Point[] {
  return Array.from({ length: count }, (_, index) => {
    return spots[Math.floor((index * spots.length) / count)];
  });
}

/** 플레이어를 둥글게 둘러싼다. */
function ring(ctx: SimContext, { count }: EventOf<'ring'>): Point[][] {
  const turn = ctx.random() * Math.PI * 2;
  const spots = Array.from({ length: count }, (_, index) => {
    const angle = turn + (index * Math.PI * 2) / count;
    return { x: Math.cos(angle) * SPAWN.ringRadius, y: Math.sin(angle) * SPAWN.ringRadius };
  });
  return [spots];
}

/** 플레이어를 (0, 0)에 둔 자리 */
function fromPlayer({ state }: SimContext, { x, y }: Point): Point {
  return { x: x - state.player.x, y: y - state.player.y };
}

/** 한쪽 화면 밖에 뭉쳐 나타난다. */
function swarm(ctx: SimContext, { count }: EventOf<'swarm'>): Point[][] {
  const center = fromPlayer(ctx, edgePoint(ctx, SPAWN.swarmRadius));
  return [packSpots(ctx.state, center, count, SPAWN.swarmRadius)];
}

/** 화면 바로 밖, 플레이어에게서 angle 쪽 */
function edgeAt(angle: number): Point {
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  const across = (VIEW.width / 2 + SPAWN.margin) / Math.abs(ux);
  const down = (VIEW.height / 2 + SPAWN.margin) / Math.abs(uy);
  const reach = Math.min(across, down);
  return { x: ux * reach, y: uy * reach };
}

/** 사방에서 줄지어 온다. 한 줄의 모양은 그 적이 안다. 첫 자리가 앞장선다. */
function march(ctx: SimContext, { enemy, rows }: EventOf<'march'>): Point[][] {
  const turn = ctx.random() * Math.PI * 2;
  const size = enemyData(enemy).group ?? 1;
  return Array.from({ length: rows }, (_, index) => {
    const head = edgeAt(turn + (index * Math.PI * 2) / rows);
    return enemyDef(enemy).spots?.(head, { x: 0, y: 0 }, size) ?? [head];
  });
}

/** 화면 안. 플레이어에게서 300 안팎 */
function boss(ctx: SimContext): Point[][] {
  const angle = ctx.random() * Math.PI * 2;
  const { reachX, reachY } = BOSS_ENTRANCE;
  return [[{ x: Math.cos(angle) * reachX, y: Math.sin(angle) * reachY }]];
}

export function layout(ctx: SimContext, event: ArrivalData): Point[][] {
  if (event.type === 'ring') return ring(ctx, event);
  if (event.type === 'swarm') return swarm(ctx, event);
  if (event.type === 'march') return march(ctx, event);
  return boss(ctx);
}

/** 뽑아 둔 자리를 지금의 플레이어 둘레에 놓고 내보낸다. */
export function arrive(ctx: SimContext, event: ArrivalData, clusters: Point[][]): void {
  const { player } = ctx.state;
  const here = ({ x, y }: Point) => ({ x: player.x + x, y: player.y + y });
  if (event.type === 'march') {
    const size = enemyData(event.enemy).group ?? 1;
    for (const [head] of clusters) {
      spawnGroup(ctx.state, event.enemy, here(head), room(ctx, size));
    }
    return;
  }
  const spots = clusters[0].map(here);
  if (event.type === 'boss') {
    beginEntrance(ctx.spawn(event.boss, spots[0].x, spots[0].y));
    ctx.emit({ type: 'boss', boss: event.boss, phase: 'spawn' });
    return;
  }
  for (const { x, y } of thin(spots, room(ctx, spots.length))) ctx.spawn(event.enemy, x, y);
}
