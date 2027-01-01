/** 싸움의 이벤트 → 연출: 피해 숫자 · 처치 가루 · 휘두르기. */
import type { Settings } from '../data/settings.ts';
import type { DamageSource, GameEvent, GameState } from '../sim/types.ts';
import type { Effects } from './effects.ts';
import type { Ink } from './ink.ts';
import { COLOR } from './palette.ts';
import { burstCalm } from './particles.ts';
import { swingStyle } from './swings.ts';

type EventOf<T extends GameEvent['type']> = Extract<GameEvent, { type: T }>;

/** 피해 숫자는 이만큼까지만 띄운다. 그보다 많으면 읽히지도 않고 느려지기만 한다. */
const NUMBER_LIMIT = 60;

/** 올가미와 덧그린 고리의 피해. 지우개가 그린다. */
export function isLoopDamage(source: DamageSource): boolean {
  return source === 'loop' || source === 'echo';
}

/** 정예와 보스의 id. 같은 틱에 쓰러져 상태에서 빠진 것도 든다. */
export function bigFoes(events: readonly GameEvent[], state: Readonly<GameState>): Set<number> {
  const big = new Set<number>();
  for (const { id, rank } of state.enemies) if (rank !== 'normal') big.add(id);
  for (const event of events) {
    if (event.type === 'kill' && event.rank !== 'normal') big.add(event.target);
  }
  return big;
}

/** 피해 숫자를 띄울 적인가. 설정은 끔 · 큰 적만 · 전부이다. */
export function showsNumber(settings: Settings, big: boolean): boolean {
  return settings.damageNumbers && (settings.allNumbers || big);
}

export function addHit(fx: Effects, event: EventOf<'hit'>, ink: Ink): void {
  if (fx.labels.length >= NUMBER_LIMIT) return;
  fx.labels.push({
    x: event.x + (Math.random() - 0.5) * 14,
    y: event.y - 16,
    text: String(Math.round(event.amount)),
    size: 14,
    color: isLoopDamage(event.source) ? ink.main : COLOR.inkSoft,
    age: 0,
    total: 0.5,
  });
}

/** 올가미로 지운 것은 지우개가 처리한다. 나머지는 여기서 흩어진다. */
export function addKill(fx: Effects, event: EventOf<'kill'>, calm: boolean): void {
  // 보스는 터지지 않고 지워진다(boss-exit.ts).
  if (event.rank === 'boss') {
    const { x, y, radius, angle, enemy, target } = event;
    fx.exits.push({ x, y, radius, angle, foe: enemy, seed: target, age: 0 });
    fx.shake = Math.max(fx.shake, 6);
    return;
  }
  const elite = event.rank !== 'normal';
  if (isLoopDamage(event.source) && !elite) return;
  burstCalm(
    fx.particles,
    event,
    { count: elite ? 40 : 6, speed: elite ? 300 : 130, color: COLOR.ink },
    calm,
  );
  burstCalm(
    fx.particles,
    event,
    { count: elite ? 20 : 2, speed: 90, color: COLOR.inkSoft, shape: 'crumb' },
    calm,
  );
  if (!elite) return;
  const reach = event.radius * 3.5;
  fx.rings.push({ x: event.x, y: event.y, radius: reach, color: COLOR.ink, age: 0, total: 0.6 });
  fx.shake = Math.max(fx.shake, 6);
}

/** 발사체가 아닌 휘두르기는 잠깐 남는 모양으로 그린다. */
export function addFire(fx: Effects, event: EventOf<'fire'>, state: Readonly<GameState>): void {
  if (event.arc <= 0) return;
  const slot = state.weapons.find((item) => item.id === event.weapon);
  const style = swingStyle(event.weapon, slot?.evolution ?? null);
  const { angle, arc, radius } = event;
  fx.swings.push({ style, angle, arc, radius, age: 0 });
}
