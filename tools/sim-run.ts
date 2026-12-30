/**
 * 봇 자동 플레이. 화면 없이 규칙만 돌려 균형을 본다.
 *   npm run sim -- [판 수=6] [최대 분=8] [loop|kite]
 *
 * loop  곁에 셋 이상 모이면 그 둘레로 네모를 그려 올가미를 쓴다.
 * kite  피하며 경험치만 줍는다. 올가미는 발동하지 않는다(판정을 막아 둔다).
 */
import { PLAYER, TICK } from '../src/data/rules.ts';
import { choose, createRun, step } from '../src/sim/index.ts';
import type { GameState, Input, Point } from '../src/sim/types.ts';

type Bot = 'loop' | 'kite';

const DIRECTIONS: Input[] = [
  { x: 1, y: 0 },
  { x: 1, y: 1 },
  { x: 0, y: 1 },
  { x: -1, y: 1 },
  { x: -1, y: 0 },
  { x: -1, y: -1 },
  { x: 0, y: -1 },
  { x: 1, y: -1 },
];

/** 그 방향으로 조금 갔을 때 적과 얼마나 가까워지는지. 클수록 위험하다. */
function danger(state: GameState, input: Input): number {
  const reach = 45 / Math.hypot(input.x, input.y);
  const x = state.player.x + input.x * reach;
  const y = state.player.y + input.y * reach;
  let total = 0;
  for (const enemy of state.enemies) {
    const gap = Math.hypot(enemy.x - x, enemy.y - y) - enemy.radius - PLAYER.radius;
    if (gap < 90) total += (90 - Math.max(gap, 0)) ** 2;
  }
  return total;
}

/** 가려는 쪽(goal, 라디안)에서 덜 벗어나면서 덜 위험한 방향 */
function steer(state: GameState, goal: number): Input {
  let best = DIRECTIONS[0];
  let bestScore = Infinity;
  for (const input of DIRECTIONS) {
    const off = 1 - Math.cos(Math.atan2(input.y, input.x) - goal);
    const score = danger(state, input) + off * 1500;
    if (score < bestScore) {
      best = input;
      bestScore = score;
    }
  }
  return best;
}

function angleTo(state: GameState, target: Point): number {
  return Math.atan2(target.y - state.player.y, target.x - state.player.x);
}

function nearest<T extends Point>(state: GameState, items: readonly T[]): T | undefined {
  const gap = (item: Point) => Math.hypot(item.x - state.player.x, item.y - state.player.y);
  return items.reduce<T | undefined>((a, b) => (a && gap(a) <= gap(b) ? a : b), undefined);
}

/** 네모 한 변의 길이와 그동안의 틱 수 */
const SIDE = 125;
const SIDE_TICKS = Math.round(SIDE / (PLAYER.speed * TICK));

/** 지금 자리를 모서리로 하는 여덟 네모 가운데 적이 가장 많이 드는 것. 3마리는 되어야 그린다. */
function planSquare(state: GameState): Input[] {
  let best: Input[] = [];
  let most = 2;
  for (const sx of [-1, 1] as const) {
    for (const sy of [-1, 1] as const) {
      const caught = state.enemies.filter((enemy) => {
        const x = (enemy.x - state.player.x) * sx;
        const y = (enemy.y - state.player.y) * sy;
        return x > 15 && x < SIDE + 60 && y > 15 && y < SIDE + 60;
      }).length;
      if (caught <= most) continue;
      most = caught;
      const across: Input = { x: sx, y: 0 };
      const down: Input = { x: 0, y: sy };
      const back: Input = { x: sx === 1 ? -1 : 1, y: 0 };
      const up: Input = { x: 0, y: sy === 1 ? -1 : 1 };
      best =
        Math.abs(state.player.facing.x) > 0.5 ? [across, down, back, up] : [down, across, up, back];
    }
  }
  return best.flatMap((input) => Array<Input>(SIDE_TICKS).fill(input));
}

/** 덜 위험한 쪽으로 가며 떨어진 경험치를 줍는다. */
function gather(state: GameState): Input {
  const pickup = nearest(state, state.pickups);
  return steer(state, pickup ? angleTo(state, pickup) : state.time / 2);
}

/** 적 하나와 거의 닿을 만큼의 위험 */
const BLOCKED = 6500;

function play(seed: number, bot: Bot, maxMinutes: number): GameState {
  const state = createRun({ seed, characterId: 'clerk', meta: {} });
  let input = DIRECTIONS[0];
  let plan: Input[] = [];
  for (let tick = 0; tick < maxMinutes * 3600 && state.status !== 'dead'; tick += 1) {
    if (bot === 'kite') state.trail.cooldown = 1;
    if (state.trail.cooldown > 0) plan = [];
    else if (plan.length === 0 && tick % 6 === 0) plan = planSquare(state);
    // 길이 막히면 그리다 만다. 사람도 부딪히면서까지 네모를 완성하지는 않는다.
    if (plan.length > 0 && danger(state, plan[0]) > BLOCKED) plan = [];
    const next = plan.shift();
    if (next) input = next;
    else if (tick % 6 === 0) input = gather(state);
    step(state, input);
    while (state.status === 'choosing') choose(state, tick % 3);
  }
  return state;
}

function summarize(bot: Bot, runs: readonly GameState[]): void {
  const mean = (pick: (state: GameState) => number) =>
    (runs.reduce((sum, state) => sum + pick(state), 0) / runs.length).toFixed(1);
  const share = (state: GameState) => {
    const total = Object.values(state.stats.damage).reduce((sum, value) => sum + value, 0);
    return (100 * (state.stats.damage.loop ?? 0)) / Math.max(1, total);
  };
  console.log(
    `${bot.padEnd(5)} 버틴 분 ${mean((state) => state.time / 60)}` +
      ` (최소 ${(Math.min(...runs.map((state) => state.time)) / 60).toFixed(1)})` +
      ` · 레벨 ${mean((state) => state.player.level)}` +
      ` · 처치 ${mean((state) => state.stats.kills)}` +
      ` · 올가미 ${mean((state) => state.stats.loops)}회` +
      ` · 한 번 최고 ${mean((state) => state.stats.loopBest)}` +
      ` · 올가미 피해 비중 ${mean(share)}%`,
  );
}

const [count = '6', minutes = '8', only] = process.argv.slice(2);
for (const bot of ['loop', 'kite'] as const) {
  if (only && only !== bot) continue;
  const runs = Array.from({ length: Number(count) }, (_, index) =>
    play(index + 1, bot, Number(minutes)),
  );
  summarize(bot, runs);
}
