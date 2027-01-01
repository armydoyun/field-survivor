/** 개구쟁이 '잽싸게': 선이 짧은 대신 빨리 다시 긋는다. 수치는 data/habits.ts의 QUICK */
import type { GameState, Point } from '../types.ts';

/** 닫을 때마다 '톡!' */
export function pop(state: GameState, drawn: Point[], kills: number): void {
  state.events.push({ type: 'pop', points: drawn, kills });
}
