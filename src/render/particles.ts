/** 흩어지는 가루. */
import { isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { TURN } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** ARCHITECTURE.md 6절의 상한 */
export const PARTICLE_LIMIT = 600;
/** 투명도를 이만큼의 단계로 묶어 한 번에 칠한다. */
const SHADES = 4;

/** chip 종이 조각 · crumb 지우개 똥 · spark 튀는 획 */
export type ParticleShape = 'chip' | 'crumb' | 'spark';

export interface Particle {
  shape: ParticleShape;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  total: number;
  spin: number;
}

export interface BurstSpec {
  count: number;
  speed: number;
  color: string;
  shape?: ParticleShape;
  size?: number;
}

function cap(list: Particle[]): void {
  if (list.length > PARTICLE_LIMIT) list.splice(0, list.length - PARTICLE_LIMIT);
}

/** 가루가 사방으로 흩어진다. 상한을 넘으면 오래된 것부터 버린다. */
export function burst(list: Particle[], at: { x: number; y: number }, spec: BurstSpec): void {
  const { count, speed, color, shape = 'chip', size = 3 } = spec;
  for (let index = 0; index < count; index += 1) {
    const angle = Math.random() * TURN;
    const pace = speed * (0.3 + Math.random() * 0.7);
    const total = 0.28 + Math.random() * 0.35;
    list.push({
      shape,
      x: at.x,
      y: at.y,
      vx: Math.cos(angle) * pace,
      vy: Math.sin(angle) * pace,
      size: size * (0.5 + Math.random() * 0.8),
      color,
      life: total,
      total,
      spin: Math.random() * TURN,
    });
  }
  cap(list);
}

/** 이펙트를 줄였으면 덜 뿌린다. */
export function burstCalm(
  list: Particle[],
  at: { x: number; y: number },
  spec: BurstSpec,
  calm: boolean,
): void {
  burst(list, at, calm ? { ...spec, count: Math.ceil(spec.count * 0.35) } : spec);
}

export function advanceParticles(list: Particle[], dt: number): Particle[] {
  const drag = Math.exp(-4 * dt);
  for (const particle of list) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= drag;
    particle.vy *= drag;
    particle.spin += dt * 5;
  }
  return list.filter((particle) => particle.life > 0);
}

function outline(pen: Pen, particle: Particle): void {
  const { x, y, size, shape } = particle;
  if (shape === 'crumb') {
    pen.moveTo(x + size, y);
    pen.arc(x, y, size, 0, TURN);
    return;
  }
  // 양 끝이 둥근 짧은 획. 많이 그리므로 호 대신 곡선 하나로 끝을 둥글린다.
  // 튀는 획은 날아가는 방향으로 길게 눕는다.
  const angle = shape === 'spark' ? Math.atan2(particle.vy, particle.vx) : particle.spin;
  const long = shape === 'spark' ? size * 2.2 : size * 0.4;
  const thick = shape === 'spark' ? size * 0.32 : size * 0.42;
  const [ux, uy] = [Math.cos(angle), Math.sin(angle)];
  const [ax, ay] = [ux * long, uy * long];
  const [bx, by] = [-uy * thick, ux * thick];
  const [tipX, tipY] = [ux * (long + thick * 2), uy * (long + thick * 2)];
  pen.moveTo(x + ax + bx, y + ay + by);
  pen.quadraticCurveTo(x + tipX, y + tipY, x + ax - bx, y + ay - by);
  pen.lineTo(x - ax - bx, y - ay - by);
  pen.quadraticCurveTo(x - tipX, y - tipY, x - ax + bx, y - ay + by);
  pen.closePath();
}

export function drawParticles(scene: Scene, list: readonly Particle[]): void {
  const { pen } = scene;
  const groups = new Map<string, { color: string; shade: number; items: Particle[] }>();
  for (const particle of list) {
    if (!isVisible(scene, particle, 8)) continue;
    const shade = Math.max(1, Math.ceil((particle.life / particle.total) * SHADES));
    const key = `${particle.color}:${shade}`;
    let group = groups.get(key);
    if (!group) {
      group = { color: particle.color, shade, items: [] };
      groups.set(key, group);
    }
    group.items.push(particle);
  }
  for (const { color, shade, items } of groups.values()) {
    pen.globalAlpha = shade / SHADES;
    pen.fillStyle = color;
    pen.beginPath();
    for (const particle of items) outline(pen, particle);
    pen.fill();
  }
  pen.globalAlpha = 1;
}
