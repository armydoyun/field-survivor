/**
 * 무기 하나만 들었을 때의 힘. 같은 시각, 같은 등장, 같은 봇(피하기만 한다)에서 준 피해를 잰다.
 * 도구도 레벨업도 없고 죽지 않는다. 넘치는 피해는 세지 않으므로 화력이 남으면 덜 나온다.
 */
import { TICK } from '../../src/data/rules.ts';
import { EVENTS } from '../../src/data/stages/grid.ts';
import { createRun, step } from '../../src/sim/index.ts';
import { newWeapon } from '../../src/sim/create-run.ts';
import type { Branch, WeaponId } from '../../src/sim/types.ts';
import { createBot } from './bot.ts';

export interface BenchSpec {
  weapon: WeaponId;
  level: number;
  evolution: Branch | null;
  /** 판의 시계를 이 시각(분)에 맞추고 시작한다. */
  minute: number;
  seconds: number;
  seed: number;
}

export interface BenchResult {
  spec: BenchSpec;
  /** 초당 준 피해 */
  dps: number;
  /** 초당 처치 */
  kills: number;
  /** 끝날 때 남은 적 */
  left: number;
}

export function bench(spec: BenchSpec): BenchResult {
  const state = createRun({ seed: spec.seed, characterId: 'librarian', meta: {} });
  state.time = spec.minute * 60;
  state.director.nextEvent = EVENTS.length;
  state.player.xpNeed = Infinity;
  state.weapons = [{ ...newWeapon(spec.weapon), level: spec.level, evolution: spec.evolution }];
  const bot = createBot('kite', spec.seed);
  for (let tick = 0; tick < spec.seconds / TICK; tick += 1) {
    state.player.invulnerable = 1;
    step(state, bot.move(state));
  }
  return {
    spec,
    dps: (state.stats.damage[spec.weapon] ?? 0) / spec.seconds,
    kills: state.stats.kills / spec.seconds,
    left: state.enemies.length,
  };
}
