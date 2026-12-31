/** 감싸기 연습. 죽지 않는 보스와 단둘이 두고, 통할 수 있던 순간 가운데 몇 번을 감쌌는지 센다. */
import { TICK } from '../../src/data/rules.ts';
import { spawnEnemy } from '../../src/sim/entities.ts';
import { createRun, step } from '../../src/sim/index.ts';
import type { BossId } from '../../src/sim/types.ts';
import { createBot } from './bot.ts';
import { HANDS } from './wrapping.ts';

export interface DrillSpec {
  boss: BossId;
  hand: keyof typeof HANDS;
  seconds: number;
  seed: number;
}

export interface DrillResult {
  spec: DrillSpec;
  /** 감쌀 수 있던 순간(보스가 열린 횟수, 쏟아진 잉크는 웅덩이의 수) */
  open: number;
  wrapped: number;
  hurts: number;
}

export function drill(spec: DrillSpec): DrillResult {
  const state = createRun({ seed: spec.seed + 1, characterId: 'drafter', meta: {} });
  state.director.debt = -Infinity;
  state.director.nextEvent = Infinity;
  state.weapons = [];
  state.enemies = [];
  const boss = spawnEnemy(state, spec.boss, 400, 0);
  const bot = createBot('loop', spec.seed + 1, HANDS[spec.hand]);
  const result: DrillResult = { spec, open: 0, wrapped: 0, hurts: 0 };
  let open = false;
  for (let tick = 0; tick < spec.seconds / TICK; tick += 1) {
    boss.hp = boss.maxHp;
    state.player.hp = state.player.maxHp;
    // 부른 방울과 음표는 치운다. 보스의 무늬만 본다.
    state.enemies = state.enemies.filter((enemy) => enemy.rank === 'boss');
    step(state, bot.move(state));
    if (boss.wrap?.open && !open) result.open += 1;
    open = boss.wrap?.open ?? false;
    for (const event of state.events) {
      if (event.type === 'wrap') result.wrapped += 1;
      if (event.type === 'hurt') result.hurts += 1;
      const pours = event.type === 'attack' && event.attack === 'puddle' && event.phase === 'warn';
      if (pours) result.open += 1;
    }
  }
  return result;
}
