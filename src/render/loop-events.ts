/** 올가미의 이벤트 → 연출: 닫힌 고리 · 덧그린 고리 · 지워진 탄 · 튄 얼룩 · 끊긴 선. */
import { LOOP_FORMS } from '../data/lasso.ts';
import { LOOP } from '../data/rules.ts';
import type { DamageSource, GameEvent, Rank } from '../sim/types.ts';
import type { Effects } from './effects.ts';
import type { Ink } from './ink.ts';
import { createLoopFx, splash } from './loop-effect.ts';
import type { Ghost, LoopFx } from './loop-effect.ts';
import { COLOR } from './palette.ts';
import { createShoveMark } from './shove-marks.ts';
import { burst, burstCalm } from './particles.ts';
import type { Worn } from './worn-layers.ts';

type EventOf<T extends GameEvent['type']> = Extract<GameEvent, { type: T }>;

/** 크게 지웠다고 글자에 형광펜을 긋는 수 */
const BIG_LOOP = 5;

/** 올가미로 흔들리는 가장 큰 폭(px). 덧그린 고리는 그 절반까지만 */
export const LOOP_SHAKE = 6;
const ECHO_SHAKE = LOOP_SHAKE / 2;

/** 지워진 적이 입고 있던 것 */
type WornBy = (target: number, rank: Rank) => Worn | null;

/** 같은 틱에 이 공격이 지운 적들. 지우개가 지나갈 때까지 화면에 남는다. */
function ghostsOf(events: readonly GameEvent[], source: DamageSource, wornBy: WornBy): Ghost[] {
  const ghosts: Ghost[] = [];
  for (const item of events) {
    // 보스는 제 퇴장 그림이 있다.
    if (item.type !== 'kill' || item.source !== source || item.rank === 'boss') continue;
    const { x, y, radius, angle, enemy, target, rank } = item;
    const worn = wornBy(target, rank);
    ghosts.push({ x, y, radius, angle, enemy, seed: target, wiped: false, worn });
  }
  return ghosts;
}

/** 고리 위쪽에 '몇 지움'을 띄운다. 지워지는 모습을 가리지 않게 한다. */
function addCount(fx: Effects, loop: LoopFx, text: string, size: number, badge: boolean): void {
  const x = (loop.left + loop.right) / 2;
  // 조여들기 전의 둘레 위에 둔다.
  const y =
    Math.min(...loop.drawn.map((point) => point.y)) - (badge ? 48 : 32) - Math.max(0, size - 64);
  fx.labels.push({ x, y, text, size, color: loop.ink.main, age: 0, total: 1.2, badge });
}

export function addLoop(
  fx: Effects,
  event: EventOf<'loop'>,
  events: readonly GameEvent[],
  ink: Ink,
  calm: boolean,
  wornBy: WornBy,
): void {
  const { pull, pulled } = event;
  const ghosts = ghostsOf(events, 'loop', wornBy);
  const loop = createLoopFx(event.points, ghosts, ink, { calm, pull, pulled });
  fx.loops.push(loop);
  splash(loop, fx.particles);
  if (event.kills === 0) {
    fx.shake = Math.max(fx.shake, event.hits > 0 ? 1.5 : 0.75);
    return;
  }
  // 같은 때의 피격이나 보스 등장이 더 크게 흔들고 있으면 줄이지 않는다.
  fx.shake = Math.max(fx.shake, Math.min(LOOP_SHAKE, 2 + event.kills * 0.4));
  const big = event.kills >= BIG_LOOP;
  // 큰 고리는 마릿수를 크게 외친다.
  const huge = event.kills >= LOOP.bigKills;
  const size = huge ? 80 : Math.min(64, 30 + event.kills * 4);
  const text = huge ? `${event.kills}마리!` : `${event.kills} 지움`;
  addCount(fx, loop, text, size, big && !calm);
}

/** 덧그린 고리: 흔들림과 글자를 작게 해 처음 고리와 구별한다. */
export function addEcho(
  fx: Effects,
  event: EventOf<'echo'>,
  events: readonly GameEvent[],
  ink: Ink,
  calm: boolean,
  wornBy: WornBy,
): void {
  const ghosts = ghostsOf(events, 'echo', wornBy);
  const loop = createLoopFx(event.points, ghosts, ink, { calm, light: true });
  fx.loops.push(loop);
  if (event.kills === 0) return;
  fx.shake = Math.max(fx.shake, Math.min(ECHO_SHAKE, 1 + event.kills * 0.2));
  addCount(fx, loop, `덧 ${event.kills}`, Math.min(40, 22 + event.kills * 2), false);
}

/** 지워진 적 탄: 지우개 똥과 종이 조각으로 바스러진다. 빨강을 남기지 않는다. */
export function addErase(fx: Effects, event: EventOf<'erase'>, calm: boolean): void {
  const count = calm ? 2 : 6;
  burst(fx.particles, event, { count, speed: 110, color: COLOR.inkSoft, shape: 'crumb' });
  burst(fx.particles, event, { count: count / 2, speed: 90, color: COLOR.paperBright });
  const radius = event.radius * 3;
  fx.rings.push({ x: event.x, y: event.y, radius, color: COLOR.inkSoft, age: 0, total: 0.3 });
}

/** 잉크 튐: 지워진 자리마다 선 색의 둥근 얼룩이 남았다 옅어진다. */
export function addSplash(fx: Effects, event: EventOf<'splash'>, ink: Ink): void {
  const { radius } = LOOP_FORMS.splash;
  for (const { x, y } of event.spots) {
    fx.inkMarks.push({ kind: 'blot', x, y, radius, color: ink.main, age: 0, total: 0.5 });
  }
}

/** 큰 고리의 밀쳐 내기. 이펙트를 줄이면 획 없이 적만 밀린다. */
export function addShove(fx: Effects, event: EventOf<'shove'>, ink: Ink, calm: boolean): void {
  if (!calm) fx.shoves.push(createShoveMark(event.from, event.spots, ink));
}

/** 끊긴 선에서 가루가 떨어지는 간격(점의 수) */
const CUT_STEP = 4;

/** 쉼표가 끊은 선: 그어 온 자리에서 바스러져 떨어지고, 끊긴 자리에 '툭'이 뜬다. */
export function addCut(fx: Effects, event: EventOf<'cut'>, ink: Ink, calm: boolean): void {
  const { x, y, points } = event;
  for (let index = 0; index < points.length; index += CUT_STEP) {
    const crumbs = { count: 2, speed: 45, color: ink.main, shape: 'dash' } as const;
    burstCalm(fx.particles, points[index], crumbs, calm);
  }
  fx.rings.push({ x, y, radius: 34, color: COLOR.inkSoft, age: 0, total: 0.3 });
  fx.labels.push({ x, y: y - 26, text: '툭', size: 17, color: COLOR.ink, age: 0, total: 0.7 });
}
