/**
 * 봇이 보스를 감싸는 법. 멈출 자리를 보고 그 둘레를 한 바퀴 돈다.
 *
 * 사람이 하듯 묶어 둔 것(Hand):
 *   - 기회가 보이고 notice초가 지나야 알아챈다. 그 뒤에도 방향은 REACT마다 한 번, 한 박자 늦게 바뀐다.
 *   - 멈출 자리와 도는 반경을 조금씩 잘못 본다. 보스가 멈추면 눈으로 보고 고친다.
 *   - 방향을 바꿀 때 가끔 손이 늦어 앞의 방향으로 한 박자 더 간다.
 */
import { PLAYER, TICK } from '../../src/data/rules.ts';
import { containsCircle } from '../../src/sim/geometry.ts';
import type { GameState, Input, Point } from '../../src/sim/types.ts';
import { foresee, watch } from './foresee.ts';
import type { Route } from './foresee.ts';
import { chances, fits, isRestSoon, pullAt } from './habits.ts';
import type { Chance } from './habits.ts';
import { DIRECTIONS, REACT } from './stroll.ts';

/** 손과 눈의 솜씨 */
export interface Hand {
  /** 기회를 보고 움직이기로 하기까지(초) */
  notice: number;
  /** 자리를 잘못 보는 거리(px) */
  error: number;
  /** 방향을 제때 못 바꿀 확률 */
  fumble: number;
}

export const HANDS = {
  sharp: { notice: 0.15, error: 5, fumble: 0.03 },
  usual: { notice: 0.3, error: 12, fumble: 0.1 },
  clumsy: { notice: 0.45, error: 20, fumble: 0.2 },
} as const satisfies Record<string, Hand>;

/** 몸과 선 사이에 두고 싶은 틈. 좁게 돌면 빠르고 넓게 돌면 안전하다. */
const MARGINS = [10, 20, 32] as const;
/** 돌기 전에 먼저 비켜서는 시간(초). 돌진하는 길에서 벗어나려면 필요하다. */
const LEADS = [0.2, 0.4, 0.7] as const;
/** 도는 반경에서 벗어난 만큼 되돌아가려는 세기(px마다) */
const CORRECT = 1 / 22;
/** 보스에게 부딪힐 길은 가지 않지만, 종이 조각 하나쯤은 맞을 셈 치고 감싼다. 체력이 없으면 그것도 피한다. */
const DARE = 10;
const RISK = 8;
/** 이보다 체력이 적으면 조심한다(최대 체력에 대한 비율). */
const WEAK = 0.4;

function daring({ player }: GameState): number {
  return player.hp > player.maxHp * WEAK ? DARE : RISK;
}

/** 이보다 오래 걸리는 길은 생각하지 않는다. */
const LONGEST = 4;
/** 가까운 것부터 이만큼만 견준다. */
const CHOICES = 2;
const STEP = 0.1;
/** 끝에 이만큼은 남아야 시작한다. */
const SPARE = 0.1;
/** 이미 멈춰 선 것은 눈에 보이므로 자리를 이만큼만 잘못 본다. */
const PLAIN = 1 / 3;
/** 이만큼 앞에서 맞을 것 같으면 그만둔다(초). */
const GLANCE = 0.6;

interface Attempt {
  key: string;
  turn: number;
  ring: number;
  offset: Point;
  /** 먼저 비켜서는 방향과 끝나는 시각(판의 시계) */
  lead: Input | null;
  leadUntil: number;
}

/** 둘레를 도는 방향. 안쪽이면 나가고 바깥이면 들어온다. */
function around(at: Point, center: Point, { turn, ring }: Attempt, drag: number): Input {
  const [dx, dy] = [at.x - center.x, at.y - center.y];
  const gap = Math.hypot(dx, dy) || 1;
  const out = Math.max(-3, Math.min(3, (ring - gap) * CORRECT)) + drag;
  const want = { x: (dx * out - dy * turn) / gap, y: (dy * out + dx * turn) / gap };
  const fit = ({ x, y }: Input) => (x * want.x + y * want.y) / Math.hypot(x, y);
  return DIRECTIONS.reduce((best, input) => (fit(input) > fit(best) ? input : best));
}

export interface Wrapper {
  /** 이번 판단의 방향. 감쌀 것이 없으면 null */
  decide(state: GameState, pending: Input): Input | null;
  /** 보스를 감쌀 순간을 보고 있다. 작은 고리로 선을 버리지 않는다. */
  waiting(state: GameState): boolean;
}

export function createWrapper(dice: () => number, hand: Hand): Wrapper {
  /** 보이는 기회를 처음 본 시각과 잘못 본 만큼 */
  let seen = new Map<string, { since: number; offset: Point }>();
  let attempt: Attempt | null = null;
  const off = () => (dice() * 2 - 1) * hand.error;

  /** 눈에 들어온 지 충분한 기회 */
  function noticed(state: GameState): Chance[] {
    const now = chances(state);
    seen = new Map(
      now.map(({ key }) => [
        key,
        seen.get(key) ?? { since: state.time, offset: { x: off(), y: off() } },
      ]),
    );
    return now.filter(({ key }) => state.time - (seen.get(key)?.since ?? 0) >= hand.notice);
  }

  function route(state: GameState, chance: Chance, way: Attempt, center: Point): Route {
    const boss = state.enemies.find((enemy) => pullAt(enemy, chance.from + STEP) > 0);
    const speed = PLAYER.speed * (1 + state.mods.speed);
    return (x, y, time) => {
      if (time > LONGEST) return null;
      if (way.lead && state.time + time < way.leadUntil) return { input: way.lead, time: STEP };
      const drag = boss ? pullAt(boss, time) / speed : 0;
      return { input: around({ x, y }, center, way, drag), time: STEP };
    };
  }

  function judge(
    state: GameState,
    chance: Chance,
    way: Attempt,
    pending: Input,
    near = watch(state),
  ) {
    const { x, y } = chance.center;
    const doubt = chance.from > 0 ? 1 : PLAIN;
    const center = { x: x + way.offset.x * doubt, y: y + way.offset.y * doubt };
    const walk = route(state, chance, way, center);
    // 지금 정해도 한 박자는 앞서 누른 쪽으로 간다.
    const late: Route = (x, y, time) =>
      time < REACT * TICK - 1e-6 ? { input: pending, time: REACT * TICK } : walk(x, y, time);
    const ahead = foresee(state, near, late, daring(state), [...state.trail.points]);
    const inTime = ahead.time >= chance.from && ahead.time <= chance.until - SPARE;
    const holds = ahead.loop !== null && containsCircle(center, chance.radius, ahead.loop);
    return { walk, center, ahead, good: inTime && holds };
  }

  function ways(state: GameState, chance: Chance): Attempt[] {
    const offset = seen.get(chance.key)?.offset ?? { x: 0, y: 0 };
    const slip = off() / 2;
    const boss = chance.key.startsWith('boss');
    const leads = [
      { lead: null, leadUntil: 0 },
      ...(boss ? LEADS : []).flatMap((time) =>
        DIRECTIONS.map((lead) => ({ lead, leadUntil: state.time + time })),
      ),
    ];
    return MARGINS.flatMap((margin) =>
      [-1, 1].flatMap((turn) => {
        const ring = chance.radius + PLAYER.radius + margin + slip;
        return leads.map((lead) => ({ key: chance.key, turn, ring, offset, ...lead }));
      }),
    );
  }

  /** 가장 빨리, 덜 아슬아슬하게 닫을 수 있는 길 */
  function begin(state: GameState, found: readonly Chance[], pending: Input): void {
    let best = Infinity;
    const { player } = state;
    const near = watch(state);
    const gap = ({ center }: Chance) => Math.hypot(center.x - player.x, center.y - player.y);
    for (const chance of [...found].sort((a, b) => gap(a) - gap(b)).slice(0, CHOICES)) {
      for (const way of ways(state, chance)) {
        const { ahead, good } = judge(state, chance, way, pending, near);
        if (!good || ahead.time + ahead.close >= best) continue;
        best = ahead.time + ahead.close;
        attempt = way;
      }
    }
  }

  return {
    waiting: (state) =>
      chances(state).some(({ key }) => key.startsWith('boss')) ||
      state.enemies.some((enemy) => isRestSoon(enemy) && fits(state, enemy.radius)),
    decide(state, pending) {
      const found = noticed(state);
      if (!attempt) begin(state, found, pending);
      if (!attempt) return null;
      const chance = found.find(({ key }) => key === attempt?.key);
      const now = chance && judge(state, chance, attempt, pending);
      // 늦을 것 같아도 그리던 것은 마저 그린다. 곧 맞을 것 같을 때만 그만둔다.
      if (!now || (now.ahead.cost > daring(state) && now.ahead.time < GLANCE)) {
        attempt = null;
        return null;
      }
      if (dice() < hand.fumble) return pending;
      // 지금 정한 방향은 한 박자 뒤에 손에 닿으므로 그때의 자리에서 정한다.
      const size = Math.hypot(pending.x, pending.y) || 1;
      const step = (PLAYER.speed * (1 + state.mods.speed) * REACT * TICK) / size;
      const at = { x: state.player.x + pending.x * step, y: state.player.y + pending.y * step };
      return now.walk(at.x, at.y, REACT * TICK)?.input ?? null;
    },
  };
}
