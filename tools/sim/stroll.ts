/** 봇의 걸음: 어디로 가고 싶은가, 그쪽으로 가면서 어떻게 피하는가. 두 봇이 똑같이 쓴다. */
import { CANDY_HEAL } from '../../src/data/items.ts';
import { PLAYER, TICK } from '../../src/data/rules.ts';
import { isInside, touchesPolygon } from '../../src/sim/geometry.ts';
import { loopDamage, loopPull, magnetRadius } from '../../src/sim/index.ts';
import type { GameState, Input, Pickup, Point } from '../../src/sim/types.ts';
import { along, foresee, watch } from './foresee.ts';
import { blanksLeft, drawingLeft, waitingGap, wrongCards } from './habits.ts';
import type { Forecast } from './foresee.ts';

/** 판단하는 간격(틱). 0.15초 */
export const REACT = 9;
/** 피할 때 내다보는 시간(초) */
const AHEAD = 0.9;
/** 정예는 몇 마리로 치는가 */
const WORTH_ELITE = 3;
/** 괄호를 벗기는 것은 지우기의 절반이다. 느낌표에 불을 붙이는 것은 여럿을 지울 만큼 싫다. */
const STRIP_WORTH = 0.5;
const BANG_COST = 3;
export const DIRECTIONS: readonly Input[] = [
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: 0 },
  { x: -1, y: -1 },
  { x: 0, y: -1 },
  { x: 1, y: -1 },
];

/** 이 길로 고리를 닫았을 때 지워질 것으로 보이는 몫 */
export function catchValue(state: GameState, { ghosts, loop, time }: Forecast): number {
  if (!loop) return 0;
  const power = loopDamage(state);
  const pull = loopPull(state);
  let value = 0;
  for (const { enemy, x, y, rides } of ghosts) {
    // 느낌표는 감싸면 터진다. 몸 가운데가 들면 불이 붙으므로 그만큼 깎는다.
    if (enemy.type === 'bang') {
      if (enemy.memory.fuse === undefined && isInside({ x, y }, loop)) value -= BANG_COST;
      continue;
    }
    // 아직 그려지는 보스는 지워지지 않는다. 선에 올라탄 것은 고리 밖이어도 함께 맞는다.
    // 조여들기만큼 바깥의 것도 지워진다. 보스는 끌리지 않는다.
    const reach = enemy.radius + (enemy.rank === 'boss' ? 0 : pull);
    const caught = rides || touchesPolygon({ x, y }, reach, loop);
    if (drawingLeft(enemy) > time || !caught) continue;
    // 괄호는 첫 고리에 벗겨지기만 한다.
    if (enemy.type === 'paren' && !enemy.memory.bare) value += STRIP_WORTH;
    else if (enemy.rank === 'elite') value += WORTH_ELITE;
    else if (enemy.rank === 'boss') value += 1;
    else if (enemy.hp <= power) value += 1;
  }
  return value;
}

/** 걸을 때는 스치는 것도 피한다. 그릴 때는 부딪히지만 않으면 과감하게 스친다. */
const CAUTION = 2.5;
/** 헛되이 닫히는 고리는 재사용 시간을 버린다. 선이 보이므로 되도록 비켜 가고, 여럿을 가두면 반긴다. */
const WASTE = 3;

/** 가까운 여덟 방향 가운데 덜 아프면서 가고 싶은 쪽에 가까운 것 */
export function steer(state: GameState, goal: number, draws: boolean, eager = false): Input {
  const seen = watch(state).slice(0, 40);
  let best = DIRECTIONS[0];
  let bestScore = Infinity;
  for (const input of DIRECTIONS) {
    const off = 1 - Math.cos(Math.atan2(input.y, input.x) - goal);
    const legs = [{ input, time: eager ? 0.35 : AHEAD }];
    const closed = draws
      ? foresee(state, seen, along(legs), Infinity, [...state.trail.points])
      : null;
    // 고리가 닫히지 않으면 선을 그려 본 것과 그냥 걸은 것의 어림은 같다.
    const ahead = closed && !closed.loop ? closed : foresee(state, seen, along(legs));
    let score = ahead.cost + ahead.close * CAUTION + off * (eager ? 6 : 1.5);
    if (closed?.loop) score += WASTE * (1 - catchValue(state, closed));
    if (score >= bestScore) continue;
    best = input;
    bestScore = score;
  }
  return best;
}

function angleTo(state: GameState, target: Point): number {
  return Math.atan2(target.y - state.player.y, target.x - state.player.x);
}

/** 가까운 여럿을 뒤에 달고 다니면 무기가 뒤쪽 무리를 때린다. 보스는 사거리 안에서 돈다. */
const BOSS_GAP = 190;

/** 몸 가까이나 가는 쪽만 때리는 무기. 도망만 다니면 허공을 친다. */
const FRONTAL: ReadonlySet<string> = new Set(['ruler', 'compass']);
const AIMED: ReadonlySet<string> = new Set(['ruler']);
/** 이런 무기를 들었으면 이 거리 안의 적에게 다가간다. 부딪히기 전에 steer가 비켜 준다. */
const HUNT = 420;
/** 다가가다 이만큼 가까워지면 옆으로 비켜 돈다. */
const STANDOFF = 75;

/** 다가갈 적. 앞을 때리는 무기가 반은 되어야 다가간다. */
function prey(state: GameState): Point | undefined {
  const frontal = state.weapons.filter(({ id }) => FRONTAL.has(id)).length;
  if (frontal * 2 < state.weapons.length) return undefined;
  const { player } = state;
  const near = watch(state)[0];
  return near && Math.hypot(near.x - player.x, near.y - player.y) < HUNT ? near : undefined;
}

/** 감쌀 곳의 값어치와, 이만큼 가까우면 걷지 않고 감싸는 손(wrapping.ts)에 맡긴다. */
const BOX = { worth: 20, gap: 90 } as const;
const BLANK = { worth: 30, gap: 130 } as const;

/** 주우러 갈 만한 정도. 아이템은 쓸모가 있을 때까지 아껴 둔다. */
function worthOf(state: GameState, pickup: Pickup): number {
  const { player, pickups, enemies } = state;
  if (pickup.kind === 'chest') return 25;
  if (pickup.kind === 'candy') return player.maxHp - player.hp > CANDY_HEAL / 2 ? 25 : 0.5;
  if (pickup.kind === 'whiteout') return enemies.length > 60 ? 25 : 0.5;
  if (pickup.kind !== 'broom') return pickup.value;
  const floor = pickups.reduce((sum, item) => sum + item.value, 0);
  return Math.min(25, floor / 4);
}

/** 빨간 원에서 나갈 때 더 두는 여유(초) */
const LEEWAY = 0.6;

/** 가고 싶은 쪽. 상자 → 값에 비해 가까운 경험치 → 보스 둘레 */
export function wish(state: GameState, baits = false): number {
  const { player } = state;
  const gap = (item: Point) => Math.hypot(item.x - player.x, item.y - player.y);
  // 빨간 원 안이면 걸어 나갈 시간만 남기고는 밖으로 나간다. 그 전에는 펜 곁에서 감쌀 길을 찾는다.
  const round = state.hazards.find(
    (hazard) =>
      hazard.attack === 'circle' &&
      hazard.shape.type === 'circle' &&
      gap(hazard) <= hazard.shape.radius + player.radius * 2 &&
      hazard.warn < (hazard.shape.radius - gap(hazard)) / PLAYER.speed + LEEWAY,
  );
  if (round) return Math.atan2(player.y - round.y, player.x - round.x);
  const boss = state.enemies.find((enemy) => enemy.rank === 'boss');
  let target: Point | null = null;
  let best = 0;
  const reach = magnetRadius(state) * 0.8;
  for (const pickup of state.pickups) {
    const worth = worthOf(state, pickup);
    const score = worth / (Math.max(0, gap(pickup) - reach) + 60);
    if (boss && gap(boss) > 420) break;
    if (gap(pickup) > 650 || score <= best) continue;
    best = score;
    target = pickup;
  }
  // 올가미를 쓰는 봇만 낙서 상자 · 빈칸 · 틀린 낱말 카드를 찾아간다.
  const lures = [
    ...state.boxes.map((at) => ({ at, ...BOX })),
    ...blanksLeft(state).map((at) => ({ at, ...BLANK })),
    ...wrongCards(state).map((at) => ({ at, ...BLANK })),
  ];
  for (const { at, worth, gap: near } of baits ? lures : []) {
    const score = worth / (gap(at) + 60);
    if (gap(at) < near || gap(at) > 650 || score <= best) continue;
    best = score;
    target = at;
  }
  if (boss) {
    const toward = angleTo(state, boss);
    const room = (baits && waitingGap(boss)) || BOSS_GAP;
    if (gap(boss) > room + (room > BOSS_GAP ? 30 : 90)) return toward;
    if (room > BOSS_GAP && gap(boss) < room - 30) return toward + Math.PI;
    if (room < BOSS_GAP && gap(boss) > room + 20) return toward + Math.PI / 4;
    if (!target || gap(target) > 200) return toward + Math.PI / 2;
  }
  const hunted = prey(state);
  if (hunted && (!target || gap(target) > 200)) {
    const aside = gap(hunted) < STANDOFF ? (Math.PI * 2) / 3 : 0;
    return angleTo(state, hunted) + aside;
  }
  return target ? angleTo(state, target) : state.time / 3;
}

/** 가는 쪽을 때리는 무기는 나가기 직전에 몸을 돌려 겨눈다. 판단이 손에 닿는 시간만큼 앞선다. */
export function aim(state: GameState): number | null {
  const target = prey(state);
  if (!target) return null;
  const { player } = state;
  if (Math.hypot(target.x - player.x, target.y - player.y) < STANDOFF * 0.7) return null;
  const soon = REACT * 2 * TICK;
  const ready = state.weapons.some(({ id, cooldown }) => AIMED.has(id) && cooldown < soon);
  return ready ? angleTo(state, target) : null;
}
