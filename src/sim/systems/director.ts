/** 정해진 시각의 사건: 때가 된 것을 고른다. 어떤 모양으로 나오는지는 formations.ts · elite.ts */
import type { WaveEventData } from '../../data/schema.ts';
import { stageData } from '../../data/stages/index.ts';
import type { SimContext } from '../types.ts';
import { isChallenge } from './challenge.ts';
import { spawnElite } from './elite.ts';
import { arrive, layout } from './formations.ts';

function apply(ctx: SimContext, event: WaveEventData, index: number): void {
  const { director } = ctx.state;
  if (event.type === 'box') {
    // 놓을 수 있을 때 doodle-box.ts가 놓는다.
    director.boxesDue += 1;
    return;
  }
  if (isChallenge(event)) {
    // 시작할 수 있을 때 challenge.ts가 시작한다.
    director.challengesDue.push(event.type);
    return;
  }
  if (event.type === 'elite') {
    for (let count = 0; count < event.count; count += 1) spawnElite(ctx, event.enemy);
    return;
  }
  const plan = director.plans.find((item) => item.event === index);
  director.plans = director.plans.filter((item) => item !== plan);
  // 예고 없이 곧장 온 판(점검)은 지금 뽑는다.
  arrive(ctx, event, plan?.clusters ?? layout(ctx, event));
}

/** 때가 된 사건을 시각 순서대로 한 번씩 일으킨다. */
export function runEvents(ctx: SimContext): void {
  const { config, director, time } = ctx.state;
  const { events } = stageData(config.stage);
  while (director.nextEvent < events.length && events[director.nextEvent].at <= time) {
    apply(ctx, events[director.nextEvent], director.nextEvent);
    director.nextEvent += 1;
  }
}
