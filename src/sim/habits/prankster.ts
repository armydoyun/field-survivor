/** 개구쟁이 '잽싸게': 올가미로 적을 지우면 잠깐 빨라진다. 수치는 data/habits.ts의 QUICK */
import { QUICK } from '../../data/habits.ts';
import type { GameState, Point } from '../types.ts';

/** 닫을 때마다 '톡!'. 지운 것이 있어야 빨라진다. */
export function pop(state: GameState, drawn: Point[], kills: number): void {
  if (kills > 0) state.player.haste = QUICK.hold;
  state.events.push({ type: 'pop', points: drawn, kills });
}
