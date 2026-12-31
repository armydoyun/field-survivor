/** 규칙 시험이 함께 쓰는 판 만들기 · 틱 돌리기. */
import { PLAYER, TICK } from '../src/data/rules.ts';
import { spawnEnemy } from '../src/sim/entities.ts';
import { createRun, step } from '../src/sim/index.ts';
import { newWeapon } from '../src/sim/create-run.ts';
import type {
  Branch,
  Enemy,
  GameEvent,
  GameState,
  Input,
  Point,
  RunConfig,
  WeaponId,
} from '../src/sim/types.ts';

export const STILL: Input = { x: 0, y: 0 };
export const RIGHT: Input = { x: 1, y: 0 };
export const LEFT: Input = { x: -1, y: 0 };
export const UP: Input = { x: 0, y: -1 };
export const DOWN: Input = { x: 0, y: 1 };

export function newRun(config: Partial<RunConfig> = {}): GameState {
  return createRun({ seed: 7, characterId: 'clerk', meta: {}, ...config });
}

/** 적이 나오지 않는 빈 종이. 규칙 하나만 볼 때 쓴다. */
export function emptyRun(config: Partial<RunConfig> = {}): GameState {
  const state = newRun(config);
  state.director.debt = -Infinity;
  state.director.nextEvent = Infinity;
  state.weapons = [];
  state.enemies = [];
  return state;
}

/** 같은 입력으로 여러 틱. 그동안 일어난 일을 모두 모아 돌려준다. */
export function hold(state: GameState, input: Input, ticks: number): GameEvent[] {
  const events: GameEvent[] = [];
  for (let tick = 0; tick < ticks; tick += 1) {
    step(state, input);
    events.push(...state.events);
  }
  return events;
}

/** 키를 누른 채 이만큼 간다(px). */
export function travel(state: GameState, input: Input, pixels: number): GameEvent[] {
  return hold(state, input, Math.round(pixels / (PLAYER.speed * TICK)));
}

export function draw(state: GameState, path: readonly [Input, number][]): GameEvent[] {
  return path.flatMap(([input, pixels]) => travel(state, input, pixels));
}

export function only<T extends GameEvent['type']>(events: readonly GameEvent[], type: T) {
  return events.filter((event): event is Extract<GameEvent, { type: T }> => event.type === type);
}

/**
 * center를 둘러싼 네모(한 변 2×half)를 거의 다 그려 둔 뒤, 남은 끝을 실제로 걸어 닫는다.
 * 닫는 판정과 그 뒤의 일은 규칙 그대로다.
 */
export function lasso(state: GameState, center: Point, half = 80): GameEvent[] {
  const [left, top] = [center.x - half, center.y - half];
  const [right, bottom] = [center.x + half, center.y + half];
  const head = { x: left, y: top + 30 };
  state.trail.points = [
    { x: left, y: top },
    { x: right, y: top },
    { x: right, y: bottom },
    { x: left, y: bottom },
    { ...head },
  ];
  state.trail.cooldown = 0;
  Object.assign(state.player, head);
  return travel(state, UP, 12);
}

/** 조건이 될 때까지 가만히 둔다. */
export function waitFor(state: GameState, ready: () => boolean, seconds = 30): void {
  for (let tick = 0; tick < seconds / TICK && !ready(); tick += 1) step(state, STILL);
  if (!ready()) throw new Error('기다리던 상태가 오지 않았다');
}

/** 그 무기 하나만 든 죽지 않는 판 */
export function armed(id: WeaponId, evolution: Branch | null = null, level = 5): GameState {
  const state = emptyRun();
  state.player.invulnerable = Infinity;
  state.weapons = [{ ...newWeapon(id), level, evolution }];
  return state;
}

/** 움직이지 않고 밀리지 않으며 오래 버티는 과녁 */
export function target(state: GameState, x: number, y: number): Enemy {
  const enemy = spawnEnemy(state, 'dust', x, y);
  Object.assign(enemy, { stun: Infinity, hp: 1e5, maxHp: 1e5, heavy: true });
  return enemy;
}

/** 밀리고 끌려오는 과녁 */
export function light(state: GameState, x: number, y: number): Enemy {
  return Object.assign(target(state, x, y), { heavy: false });
}

export function hurt(enemy: Enemy): boolean {
  return enemy.hp < enemy.maxHp;
}
