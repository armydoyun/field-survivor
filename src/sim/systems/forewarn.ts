/** 사건 2초 전: 올 자리를 뽑아 두고 알린다. */
import { FOREWARN } from '../../data/events.ts';
import { stageData } from '../../data/stages/index.ts';
import type { SimContext } from '../types.ts';
import { layout } from './formations.ts';

/** 때가 된 사건의 자리를 한 번씩 뽑는다. 정예와 낙서 상자는 예고하지 않는다. */
export function forewarn(ctx: SimContext): void {
  const { config, director, time } = ctx.state;
  const { events } = stageData(config.stage);
  while (
    director.nextWarn < events.length &&
    events[director.nextWarn].at - FOREWARN.lead <= time
  ) {
    const index = director.nextWarn;
    director.nextWarn += 1;
    const event = events[index];
    if (index < director.nextEvent || event.type === 'elite' || event.type === 'box') continue;
    director.plans.push({ event: index, clusters: layout(ctx, event) });
    const foe = event.type === 'boss' ? event.boss : event.enemy;
    ctx.emit({ type: 'forewarn', kind: event.type, foe });
  }
}
