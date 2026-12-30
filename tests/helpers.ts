import { PLAYER, TICK } from '../src/data/rules.ts';
import { createRun, step } from '../src/sim/index.ts';
import type { GameEvent, GameState, Input, RunConfig } from '../src/sim/types.ts';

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
