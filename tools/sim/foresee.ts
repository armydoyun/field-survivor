/**
 * 봇의 눈. 정한 길로 걸으면 무엇에 부딪힐지 지금 보이는 것만으로 어림한다.
 *
 * 규칙을 그대로 돌려 보지 않는다. 사람이 '저것들은 나를 따라온다 · 저 줄은 곧 돌진한다'고 보는 만큼만
 * 안다: 적은 곧장 걸어오고, 예고선은 그 방향으로 튀어나오고, 빨간 바닥은 예고가 끝나면 아프다.
 */
import { CRUMPLE } from '../../src/data/bosses.ts';
import { CLIP } from '../../src/data/enemies.ts';
import { PLAYER } from '../../src/data/rules.ts';
import type { Enemy, GameState, Hazard, Input } from '../../src/sim/types.ts';

export interface Leg {
  input: Input;
  /** 초 */
  time: number;
}

/** 어림하는 간격(초) */
const DT = 0.1;
/** 이보다 먼 적은 보지 않는다. */
const SIGHT = 520;
const CROWD = 70;
/** 이만큼 스치면 부딪히지 않아도 아슬아슬하다고 친다. */
const CLOSE = 16;
const CLOSE_COST = 2.5;

interface Ghost {
  enemy: Enemy;
  x: number;
  y: number;
}

export interface Forecast {
  /** 맞을 것으로 보이는 피해 + 아슬아슬한 만큼 */
  cost: number;
  x: number;
  y: number;
  /** 지나간 꺾이는 자리 */
  corners: { x: number; y: number }[];
  ghosts: Ghost[];
}

function dashSpeed(enemy: Enemy): number {
  return enemy.type === 'crumple' ? CRUMPLE.dashSpeed : CLIP.dashSpeed;
}

function walk(ghost: Ghost, px: number, py: number, time: number): void {
  const { enemy } = ghost;
  if (enemy.stun > time) return;
  if (enemy.phase === 'windup' && enemy.type !== 'shredder' && time < enemy.timer) return;
  let speed = enemy.speed;
  let angle = Math.atan2(py - ghost.y, px - ghost.x);
  if (enemy.phase === 'windup' || (enemy.phase === 'act' && enemy.type !== 'shredder')) {
    angle = enemy.angle;
    speed = dashSpeed(enemy);
  } else if (enemy.phase === 'rest') return;
  ghost.x += Math.cos(angle) * speed * DT;
  ghost.y += Math.sin(angle) * speed * DT;
}

/** 그 시각에 그 자리에 서 있으면 아픈가 */
function burns(hazard: Hazard, x: number, y: number, time: number): boolean {
  const since = time - hazard.warn;
  if (since < 0 || since > hazard.life) return false;
  const { shape } = hazard;
  if (shape.type === 'circle') {
    const hx = hazard.x + hazard.vx * since;
    const hy = hazard.y + hazard.vy * since;
    return Math.hypot(hx - x, hy - y) < shape.radius + PLAYER.radius + 4;
  }
  const dx = x - hazard.x;
  const dy = y - hazard.y;
  const along = dx * Math.cos(shape.angle) + dy * Math.sin(shape.angle);
  const off = Math.abs(dy * Math.cos(shape.angle) - dx * Math.sin(shape.angle));
  return along > 0 && along < shape.length && off < shape.width / 2 + PLAYER.radius + 4;
}

/** 가까운 것부터 CROWD마리 */
export function watch(state: GameState): Enemy[] {
  const { player } = state;
  const gap = (enemy: Enemy) => Math.hypot(enemy.x - player.x, enemy.y - player.y);
  return state.enemies
    .map((enemy) => ({ enemy, far: gap(enemy) }))
    .filter(({ far }) => far < SIGHT)
    .sort((a, b) => a.far - b.far)
    .slice(0, CROWD)
    .map(({ enemy }) => enemy);
}

/** legs를 차례로 걸었을 때. cost가 limit를 넘으면 더 보지 않는다. */
export function foresee(
  state: GameState,
  seen: readonly Enemy[],
  legs: readonly Leg[],
  limit = Infinity,
): Forecast {
  const ghosts = seen.map((enemy): Ghost => ({ enemy, x: enemy.x, y: enemy.y }));
  const speed = PLAYER.speed * (1 + state.mods.speed);
  let { x, y } = state.player;
  let time = 0;
  let cost = 0;
  let safeUntil = state.player.invulnerable;
  const corners = [{ x, y }];
  for (const { input, time: length } of legs) {
    const size = Math.hypot(input.x, input.y) || 1;
    for (let left = length; left > 1e-6; left -= DT) {
      const dt = Math.min(DT, left);
      time += dt;
      x += (input.x / size) * speed * dt;
      y += (input.y / size) * speed * dt;
      let pain = 0;
      for (const ghost of ghosts) {
        walk(ghost, x, y, time);
        const dx = ghost.x - x;
        const dy = ghost.y - y;
        const gap = Math.sqrt(dx * dx + dy * dy) - ghost.enemy.radius - PLAYER.radius;
        if (gap <= 0) pain = Math.max(pain, ghost.enemy.damage);
        else if (gap < CLOSE) cost += CLOSE_COST * (1 - gap / CLOSE);
      }
      for (const hazard of state.hazards) {
        if (burns(hazard, x, y, time)) pain = Math.max(pain, hazard.damage);
      }
      if (pain > 0 && time > safeUntil) {
        cost += pain;
        safeUntil = time + PLAYER.invulnerable;
      }
      if (cost > limit) return { cost, x, y, corners, ghosts };
    }
    corners.push({ x, y });
  }
  return { cost, x, y, corners, ghosts };
}
