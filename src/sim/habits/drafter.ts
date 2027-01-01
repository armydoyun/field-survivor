/** 제도사 '반듯하게': 둥글게 닫은 고리는 바깥까지 지운다. */
import { NEAT } from '../../data/habits.ts';
import { centroid, roundness } from '../geometry.ts';
import type { GameState, Point } from '../types.ts';

/** 둥글면 키운 고리를, 아니면 그은 고리를 그대로 돌려준다. */
export function neat(state: GameState, drawn: Point[]): Point[] {
  if (roundness(drawn) < NEAT.roundness) return drawn;
  const center = centroid(drawn);
  const points = drawn.map(({ x, y }) => ({
    x: center.x + (x - center.x) * NEAT.scale,
    y: center.y + (y - center.y) * NEAT.scale,
  }));
  state.events.push({ type: 'neat', points, drawn });
  return points;
}
