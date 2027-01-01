/**
 * 사람 흉내를 내는 봇 둘.
 *   loop  무리를 네모나 마름모로 둘러쌀 수 있어 보이면 올가미를 그린다. 보스가 멈추면 감싼다(wrapping.ts).
 *         낙서 상자와 빈칸도 감싸고, 박자 맞추기 중에는 박에 닫히는 길을 고른다.
 *   kite  똑같이 피하고 줍지만 올가미는 쓰지 않는다(판정을 막아 둔다).
 * 둘의 차이는 올가미뿐이다. 피하는 눈, 줍는 순서, 카드 고르는 법은 같은 코드를 쓴다.
 *
 * 사람보다 유리해지지 않게 묶어 둔 것:
 *   - REACT(0.15초)마다 한 번만 판단하고, 걷는 방향은 그다음 판단 때에야 바뀐다.
 *     고리를 그리기 시작하는 것만은 바로 한다. 여기는 사람보다 빠르다.
 *   - 그리는 변의 길이가 ±SLIP만큼 어긋난다.
 *   - 앞일은 foresee.ts의 어림과 habits.ts의 버릇으로만 안다. 감쌀 때의 손은 wrapping.ts의 Hand
 */
import { BEAT_GAME } from '../../src/data/events.ts';
import { LOOP, PLAYER, TICK } from '../../src/data/rules.ts';
import { lineOf } from '../../src/sim/habits/index.ts';
import { offBeat } from '../../src/sim/systems/beat-game.ts';
import type { Choice, GameState, Input } from '../../src/sim/types.ts';
import { along, foresee, watch } from './foresee.ts';
import type { Leg } from './foresee.ts';
import { shapes, soon } from './paths.ts';
import { DIRECTIONS, REACT, aim, catchValue, steer, wish } from './stroll.ts';
import { HANDS, createWrapper } from './wrapping.ts';
import type { Hand } from './wrapping.ts';

export type BotKind = 'loop' | 'kite';

/** 올가미를 그릴지 살피는 간격(판단 횟수) */
const PLAN_EVERY = 1;
const SLIP = 0.15;
/** 어떤 길보다도 긴 시간(초) */
const LONG = 10;
/**
 * 적어도 이만큼은 지울 수 있어야 그린다. 정예는 WORTH_ELITE마리로 친다.
 * 재사용이 짧은 캐릭터(개구쟁이)는 헛그어도 잃는 것이 적어 그만큼 덜 모여도 긋는다.
 */
const WORTH = 3;
/** 그리다가 이만큼 아프겠으면 그만둔다. */
const BAIL = 0;
/** 처음부터 이만큼 아플 것 같은 길은 고르지 않는다. */
const RISK = 8;

/** 규칙의 난수(state.rng)를 건드리지 않는 봇만의 난수 */
export function createDice(seed: number): () => number {
  let turn = (seed * 7919 + 13) % 2147483647;
  return () => {
    turn = (turn * 48271) % 2147483647;
    return turn / 2147483647;
  };
}

export interface Bot {
  move(state: GameState): Input;
  /** 올가미를 그리는 중인가 */
  drawing(): boolean;
  pick(state: GameState): number;
}

function beating(state: GameState): boolean {
  return state.challenges.some((item) => item.kind === 'beat');
}

/**
 * 박자 맞추기 중이면 닫히는 때가 박에 가까운 길만 고른다. 변의 길이가 어긋나는 만큼(SLIP)
 * 실제로는 빗나가기도 한다.
 */
function missesBeat(state: GameState, close: number): boolean {
  return beating(state) && offBeat(state.time + close) > BEAT_GAME.window / 2;
}

/** 완성형 → 가진 것 키우기 → 새것. 어느 무기가 센지는 모른다. */
function weigh(state: GameState, choice: Choice): number {
  if (choice.kind === 'evolve') return 1000;
  if (choice.kind === 'heal') return state.player.hp < state.player.maxHp * 0.6 ? 10 : 1;
  if (choice.kind === 'gold') return 1;
  if (choice.level === 1) return 2;
  return choice.kind === 'weapon' ? 5 : 3;
}

export function createBot(kind: BotKind, seed: number, hand: Hand = HANDS.usual): Bot {
  const dice = createDice(seed);
  const wrapper = createWrapper(dice, hand);
  const slip = () => 1 - SLIP + dice() * SLIP * 2;
  let input: Input = DIRECTIONS[0];
  /** 아직 손에 닿지 않은 판단 */
  let pending: Input = input;
  let plan: Leg[] = [];
  let tick = 0;

  /** 가장 많이 지우는 길. 아플 것 같으면 그만큼 깎는다. */
  function design(state: GameState): Leg[] {
    const seen = watch(state);
    // 박에 맞출 때는 하나만 가둬도 센다.
    const pace = lineOf(state.config.characterId).cooldown / LOOP.cooldown;
    const enough = beating(state) ? 1 : Math.max(1, Math.round(WORTH * pace));
    if (seen.length < enough && !seen.some((enemy) => enemy.rank !== 'normal')) return [];
    const speed = PLAYER.speed * (1 + state.mods.speed);
    let best: Leg[] = [];
    let bestScore = 0;
    for (const path of shapes(speed, state.trail.maxLength)) {
      const forecast = foresee(state, seen, along(path), RISK, [...state.trail.points]);
      if (forecast.cost > RISK || missesBeat(state, forecast.time)) continue;
      const value = catchValue(state, forecast);
      // 박에 맞출 때는 많이보다 자주다. 짧은 고리를 고른다.
      const score = beating(state) ? LONG - forecast.time : value - forecast.close / 5;
      if (value < enough || score <= bestScore) continue;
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
      if (foresee(state, watch(state), along(soon(plan)), BAIL).cost > BAIL) plan = [];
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
      const turn = kind === 'loop' ? wrapper.decide(state, pending) : null;
      if (turn) {
        pending = turn;
        return input;
      }
      const ready = kind === 'loop' && state.trail.cooldown === 0;
      if (ready && !wrapper.waiting(state) && tick % (REACT * PLAN_EVERY) === 0) {
        plan = design(state);
      }
      if (plan.length > 0) return input;
      const target = aim(state);
      pending = steer(state, target ?? wish(state, kind === 'loop'), ready, target !== null);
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
