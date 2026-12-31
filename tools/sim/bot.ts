/**
 * 사람 흉내를 내는 봇 둘.
 *   loop  무리를 네모나 마름모로 둘러쌀 수 있어 보이면 올가미를 그린다.
 *   kite  똑같이 피하고 줍지만 올가미는 쓰지 않는다(판정을 막아 둔다).
 * 둘의 차이는 올가미뿐이다. 피하는 눈, 줍는 순서, 카드 고르는 법은 같은 코드를 쓴다.
 *
 * 사람보다 유리해지지 않게 묶어 둔 것:
 *   - REACT(0.15초)마다 한 번만 판단하고, 걷는 방향은 그다음 판단 때에야 바뀐다.
 *     고리를 그리기 시작하는 것만은 바로 한다. 여기는 사람보다 빠르다.
 *   - 그리는 변의 길이가 ±SLIP만큼 어긋난다.
 *   - 앞일은 foresee.ts의 어림으로만 안다.
 */
import { PLAYER, TICK } from '../../src/data/rules.ts';
import { touchesPolygon } from '../../src/sim/geometry.ts';
import { loopDamage, magnetRadius } from '../../src/sim/index.ts';
import type { Choice, GameState, Input, Point } from '../../src/sim/types.ts';
import { foresee, watch } from './foresee.ts';
import type { Forecast, Leg } from './foresee.ts';
import { shapes, soon } from './paths.ts';

export type BotKind = 'loop' | 'kite';

/** 판단하는 간격(틱). 0.15초 */
const REACT = 9;
/** 올가미를 그릴지 살피는 간격(판단 횟수) */
const PLAN_EVERY = 1;
const SLIP = 0.15;
/** 피할 때 내다보는 시간(초) */
const AHEAD = 0.9;
/** 적어도 이만큼은 지울 수 있어야 그린다. 정예는 WORTH_ELITE마리로 친다. */
const WORTH = 3;
const WORTH_ELITE = 3;
/** 그리다가 이만큼 아프겠으면 그만둔다. */
const BAIL = 0;
/** 처음부터 이만큼 아플 것 같은 길은 고르지 않는다. */
const RISK = 8;
const DIRECTIONS: readonly Input[] = [
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: 0 },
  { x: -1, y: -1 },
  { x: 0, y: -1 },
  { x: 1, y: -1 },
];

/** 규칙의 난수(state.rng)를 건드리지 않는 봇만의 난수 */
export function createDice(seed: number): () => number {
  let turn = (seed * 7919 + 13) % 2147483647;
  return () => {
    turn = (turn * 48271) % 2147483647;
    return turn / 2147483647;
  };
}

/** 이 길로 고리를 닫았을 때 지워질 것으로 보이는 몫 */
function catchValue(state: GameState, { ghosts, loop }: Forecast): number {
  if (!loop) return 0;
  const power = loopDamage(state);
  let value = 0;
  for (const { enemy, x, y } of ghosts) {
    if (!touchesPolygon({ x, y }, enemy.radius, loop)) continue;
    if (enemy.rank === 'elite') value += WORTH_ELITE;
    else if (enemy.rank === 'boss') value += 1;
    else if (enemy.hp <= power) value += 1;
  }
  return value;
}

/** 걸을 때는 스치는 것도 피한다. 그릴 때는 부딪히지만 않으면 과감하게 스친다. */
const CAUTION = 2.5;
/** 헛되이 닫히는 고리는 1.5초를 버린다. 선이 보이므로 되도록 비켜 가고, 여럿을 가두면 반긴다. */
const WASTE = 3;

/** 가까운 여덟 방향 가운데 덜 아프면서 가고 싶은 쪽에 가까운 것 */
function steer(state: GameState, goal: number, draws: boolean, eager = false): Input {
  const seen = watch(state).slice(0, 40);
  let best = DIRECTIONS[0];
  let bestScore = Infinity;
  for (const input of DIRECTIONS) {
    const off = 1 - Math.cos(Math.atan2(input.y, input.x) - goal);
    const legs = [{ input, time: eager ? 0.35 : AHEAD }];
    const ahead = foresee(state, seen, legs);
    let score = ahead.cost + ahead.close * CAUTION + off * (eager ? 6 : 1.5);
    if (draws) {
      const closed = foresee(state, seen, legs, Infinity, [...state.trail.points]);
      if (closed.loop) score += WASTE * (1 - catchValue(state, closed));
    }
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
const FRONTAL: ReadonlySet<string> = new Set(['ruler', 'compass', 'stapler']);
const AIMED: ReadonlySet<string> = new Set(['ruler', 'stapler']);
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

/** 가고 싶은 쪽. 상자 → 값에 비해 가까운 경험치 → 보스 둘레 */
function wish(state: GameState): number {
  const { player } = state;
  const gap = (item: Point) => Math.hypot(item.x - player.x, item.y - player.y);
  const boss = state.enemies.find((enemy) => enemy.rank === 'boss');
  let target: Point | null = null;
  let best = 0;
  const reach = magnetRadius(state) * 0.8;
  for (const pickup of state.pickups) {
    const worth = pickup.kind === 'chest' ? 25 : pickup.value;
    const score = worth / (Math.max(0, gap(pickup) - reach) + 60);
    if (boss && gap(boss) > 420) break;
    if (gap(pickup) > 650 || score <= best) continue;
    best = score;
    target = pickup;
  }
  if (boss) {
    const toward = angleTo(state, boss);
    if (gap(boss) > BOSS_GAP + 90) return toward;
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
function aim(state: GameState): number | null {
  const target = prey(state);
  if (!target) return null;
  const { player } = state;
  if (Math.hypot(target.x - player.x, target.y - player.y) < STANDOFF * 0.7) return null;
  const soon = REACT * 2 * TICK;
  const ready = state.weapons.some(({ id, cooldown }) => AIMED.has(id) && cooldown < soon);
  return ready ? angleTo(state, target) : null;
}

export interface Bot {
  move(state: GameState): Input;
  /** 올가미를 그리는 중인가 */
  drawing(): boolean;
  pick(state: GameState): number;
}

/** 완성형 → 가진 것 키우기 → 새것. 어느 무기가 센지는 모른다. */
function weigh(state: GameState, choice: Choice): number {
  if (choice.kind === 'evolve') return 1000;
  if (choice.kind === 'heal') return state.player.hp < state.player.maxHp * 0.6 ? 10 : 1;
  if (choice.kind === 'gold') return 1;
  if (choice.level === 1) return 2;
  return choice.kind === 'weapon' ? 5 : 3;
}

export function createBot(kind: BotKind, seed: number): Bot {
  const dice = createDice(seed);
  const slip = () => 1 - SLIP + dice() * SLIP * 2;
  let input: Input = DIRECTIONS[0];
  /** 아직 손에 닿지 않은 판단 */
  let pending: Input = input;
  let plan: Leg[] = [];
  let tick = 0;

  /** 가장 많이 지우는 길. 아플 것 같으면 그만큼 깎는다. */
  function design(state: GameState): Leg[] {
    const seen = watch(state);
    if (seen.length < WORTH && !seen.some((enemy) => enemy.rank !== 'normal')) return [];
    const speed = PLAYER.speed * (1 + state.mods.speed);
    let best: Leg[] = [];
    let bestScore = 0;
    for (const path of shapes(speed, state.trail.maxLength)) {
      const forecast = foresee(state, seen, path, RISK, [...state.trail.points]);
      if (forecast.cost > RISK) continue;
      const value = catchValue(state, forecast);
      const score = value - forecast.close / 5;
      if (value < WORTH || score <= bestScore) continue;
      best = path;
      bestScore = score;
    }
    // 마지막 변은 닫힐 때까지 조금 더 간다.
    return best.map((leg, index) => ({
      input: leg.input,
      time: leg.time * slip() * (index === best.length - 1 ? 1.3 : 1),
    }));
  }

  function follow(state: GameState): Input | null {
    if (state.trail.cooldown > 0) plan = [];
    if (plan.length === 0) return null;
    const left = plan.reduce((sum, leg) => sum + leg.time, 0);
    if (tick % REACT === 0 && left > 0.4) {
      if (foresee(state, watch(state), soon(plan), BAIL).cost > BAIL) plan = [];
    }
    const leg = plan[0];
    if (!leg) return null;
    leg.time -= TICK;
    if (leg.time <= 0) plan.shift();
    return leg.input;
  }

  return {
    drawing: () => plan.length > 0,
    move(state) {
      tick += 1;
      if (kind === 'kite') state.trail.cooldown = 1;
      const planned = follow(state);
      if (planned) {
        pending = planned;
        return (input = planned);
      }
      if (tick % REACT !== 0) return input;
      input = pending;
      const ready = kind === 'loop' && state.trail.cooldown === 0;
      if (ready && tick % (REACT * PLAN_EVERY) === 0) plan = design(state);
      if (plan.length > 0) return input;
      const target = aim(state);
      pending = steer(state, target ?? wish(state), ready, target !== null);
      return input;
    },
    pick(state) {
      const weights = (state.choices ?? []).map((choice) => weigh(state, choice));
      let roll = dice() * weights.reduce((sum, weight) => sum + weight, 0);
      const index = weights.findIndex((weight) => (roll -= weight) < 0);
      return Math.max(0, index);
    },
  };
}
