/** 정해진 시각의 사건: 정예 · 포위 · 떼 · 보스 등장. */
import { bossData } from '../../data/bosses.ts';
import { ELITE } from '../../data/enemies.ts';
import { SPAWN } from '../../data/rules.ts';
import type { WaveEventData } from '../../data/schema.ts';
import { stageData } from '../../data/stages/index.ts';
import type { Enemy, SimContext } from '../types.ts';
import { edgePoint, spawnPack } from './spawn.ts';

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

function apply(ctx: SimContext, event: WaveEventData): void {
  if (event.type === 'ring') ring(ctx, event);
  if (event.type === 'swarm') {
    const center = edgePoint(ctx, SPAWN.swarmRadius);
    spawnPack(ctx.state, event.enemy, center, room(ctx, event.count), SPAWN.swarmRadius);
  }
  if (event.type === 'elite') {
    for (let index = 0; index < event.count; index += 1) {
      const at = edgePoint(ctx, 0);
      promote(ctx.spawn(event.enemy, at.x, at.y));
    }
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
