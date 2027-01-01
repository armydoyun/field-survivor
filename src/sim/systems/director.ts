/** 정해진 시각의 사건: 때가 된 것을 고른다. 어떤 모양으로 나오는지는 formations.ts · elite.ts */
import type { WaveEventData } from '../../data/schema.ts';
import { stageData } from '../../data/stages/index.ts';
import type { SimContext } from '../types.ts';
import { spawnElite } from './elite.ts';
import { boss, march, ring, swarm } from './formations.ts';

function apply(ctx: SimContext, event: WaveEventData): void {
  if (event.type === 'ring') ring(ctx, event);
  if (event.type === 'march') march(ctx, event);
  if (event.type === 'swarm') swarm(ctx, event);
  if (event.type === 'elite') {
    for (let index = 0; index < event.count; index += 1) spawnElite(ctx, event.enemy);
  }
  if (event.type === 'boss') boss(ctx, event);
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
