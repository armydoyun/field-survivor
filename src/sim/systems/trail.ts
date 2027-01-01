/** 잉크 선을 늘이고 줄이며, 고리가 생기면 lasso.ts에 넘긴다. */
import { LOOP, TICK } from '../../data/rules.ts';
import { distance } from '../geometry.ts';
import { trailLength } from '../habits/index.ts';
import { findLoop, trimTrail } from '../loop-geometry.ts';
import type { GameState, Point } from '../types.ts';
import { closeLoop } from './lasso.ts';

/** 마지막 점은 언제나 머리다. 직전 점에서 충분히 멀어졌을 때만 점을 새로 남긴다. */
function extend(points: Point[], head: Point): void {
  const last = points[points.length - 1];
  const anchor = points[points.length - 2];
  if (anchor && distance(anchor, last) < LOOP.spacing) {
    last.x = head.x;
    last.y = head.y;
    return;
  }
  points.push({ x: head.x, y: head.y });
}

export function updateTrail(state: GameState): void {
  const { trail, player } = state;
  trail.cooldown = Math.max(0, trail.cooldown - TICK);
  trail.guard = Math.max(0, trail.guard - TICK);
  trail.maxLength = trailLength(state.config.characterId, state.mods);
  // 키를 놓고 있어도 끌려가면 선이 따라온다.
  const dragged = player.x !== player.px || player.y !== player.py;
  if (!player.moving && !dragged) {
    trail.length = trimTrail(trail.points, Math.max(0, trail.length - LOOP.idleShrink * TICK));
    return;
  }
  extend(trail.points, player);
  trail.length = trimTrail(trail.points, trail.maxLength);
  if (trail.cooldown > 0) return;
  const loop = findLoop(trail.points, LOOP.reach);
  if (loop) closeLoop(state, loop.points);
}
