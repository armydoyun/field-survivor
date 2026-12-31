/** 정해진 시각의 사건: 정예 · 포위 · 떼 · 보스 등장. */
import { bossData } from '../../data/bosses.ts';
import { ELITE, enemyData } from '../../data/enemies.ts';
import { SPAWN, VIEW } from '../../data/rules.ts';
import type { EnemyId, WaveEventData } from '../../data/schema.ts';
import { stageData } from '../../data/stages/index.ts';
import { distance } from '../geometry.ts';
import type { Enemy, Point, SimContext } from '../types.ts';
import { edgePoint, isFull, spawnGroup, spawnPack } from './spawn.ts';

function promote(enemy: Enemy): void {
  enemy.rank = 'elite';
  enemy.hp *= ELITE.hp;
  enemy.maxHp = enemy.hp;
  enemy.radius *= ELITE.size;
  enemy.xp *= ELITE.xp;
}

/** 사건은 그때의 상한을 넘길 수 있지만 끝없이 넘지는 않는다. */
function room(ctx: SimContext, count: number): number {
  return Math.max(0, Math.min(count, SPAWN.eventCap - ctx.state.enemies.length));
}

/** 플레이어를 둥글게 둘러싼다. */
function ring(ctx: SimContext, event: Extract<WaveEventData, { type: 'ring' }>): void {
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

/** 동시에 있을 수 있는 수를 채웠으면 새로 부르지 않고 가장 먼 것이 정예가 된다. */
function elite(ctx: SimContext, id: EnemyId): void {
  const { state } = ctx;
  const at = edgePoint(ctx, 0);
  if (!isFull(state, id)) {
    promote(spawnGroup(state, id, at, enemyData(id).group ?? 1)[0]);
    return;
  }
  const plain = state.enemies.filter(({ type, rank }) => type === id && rank === 'normal');
  const gap = (enemy: Enemy) => distance(enemy, state.player);
  const [farthest] = plain.sort((a, b) => gap(b) - gap(a));
  if (farthest) promote(farthest);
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
function march(ctx: SimContext, { enemy, rows }: Extract<WaveEventData, { type: 'march' }>): void {
  const { state } = ctx;
  const turn = ctx.random() * Math.PI * 2;
  for (let index = 0; index < rows; index += 1) {
    const at = edgeAt(state.player, turn + (index * Math.PI * 2) / rows);
    spawnGroup(state, enemy, at, room(ctx, enemyData(enemy).group ?? 1));
  }
}

function apply(ctx: SimContext, event: WaveEventData): void {
  if (event.type === 'ring') ring(ctx, event);
  if (event.type === 'march') march(ctx, event);
  if (event.type === 'swarm') {
    const center = edgePoint(ctx, SPAWN.swarmRadius);
    spawnPack(ctx.state, event.enemy, center, room(ctx, event.count), SPAWN.swarmRadius);
  }
  if (event.type === 'elite') {
    for (let index = 0; index < event.count; index += 1) elite(ctx, event.enemy);
  }
  if (event.type === 'boss') {
    const at = edgePoint(ctx, bossData(event.boss).radius);
    ctx.spawn(event.boss, at.x, at.y);
    ctx.emit({ type: 'boss', boss: event.boss, phase: 'spawn' });
  }
}

/** 때가 된 사건을 시각 순서대로 한 번씩 일으킨다. */
export function runEvents(ctx: SimContext): void {
  const { config, director, time } = ctx.state;
  const { events } = stageData(config.stage);
  while (director.nextEvent < events.length && events[director.nextEvent].at <= time) {
    apply(ctx, events[director.nextEvent]);
    director.nextEvent += 1;
  }
}
