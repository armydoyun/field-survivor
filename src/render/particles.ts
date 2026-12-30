import { COLOR, FONT } from './palette.ts';
import { isVisible } from './scene.ts';
import type { Scene } from './scene.ts';

const LIMIT = 600;

export interface Particle {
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

/** 떠올랐다 사라지는 글자 */
export interface Label {
  x: number;
  y: number;
  text: string;
  size: number;
  color: string;
  age: number;
  total: number;
}

/** 가루가 사방으로 흩어진다. 상한을 넘으면 오래된 것부터 버린다. */
export function burst(
  list: Particle[],
  at: { x: number; y: number },
  count: number,
  speed: number,
  color: string,
): void {
  for (let index = 0; index < count; index += 1) {
    const angle = Math.random() * Math.PI * 2;
    const pace = speed * (0.3 + Math.random() * 0.7);
    const total = 0.3 + Math.random() * 0.35;
    list.push({
      x: at.x,
      y: at.y,
      vx: Math.cos(angle) * pace,
      vy: Math.sin(angle) * pace,
      size: 1.5 + Math.random() * 3,
      color,
      life: total,
      total,
      spin: Math.random() * 6,
    });
  }
  if (list.length > LIMIT) list.splice(0, list.length - LIMIT);
}

export function advanceParticles(list: Particle[], dt: number): Particle[] {
  const drag = Math.exp(-4 * dt);
  for (const particle of list) {
    particle.life -= dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= drag;
    particle.vy *= drag;
  }
  return list.filter((particle) => particle.life > 0);
}

export function drawParticles(scene: Scene, list: readonly Particle[]): void {
  const { pen } = scene;
  for (const particle of list) {
    if (!isVisible(scene, particle, 5)) continue;
    pen.globalAlpha = particle.life / particle.total;
    pen.fillStyle = particle.color;
    pen.save();
    pen.translate(particle.x, particle.y);
    pen.rotate(particle.spin);
    pen.fillRect(-particle.size, -particle.size / 2, particle.size * 2, particle.size);
    pen.restore();
  }
  pen.globalAlpha = 1;
}

export function drawLabels(scene: Scene, labels: readonly Label[]): void {
  const { pen } = scene;
  pen.textAlign = 'center';
  pen.textBaseline = 'middle';
  pen.lineJoin = 'round';
  for (const label of labels) {
    const ratio = label.age / label.total;
    // 툭 튀어나왔다가 제 크기로 돌아온다.
    const pop = 1 + 0.5 * Math.max(0, 1 - label.age / 0.12);
    pen.save();
    pen.translate(label.x, label.y - 26 * ratio);
    pen.scale(pop, pop);
    pen.globalAlpha = Math.min(1, (1 - ratio) * 3);
    pen.font = `800 ${label.size}px ${FONT}`;
    pen.strokeStyle = COLOR.paperBright;
    pen.lineWidth = Math.max(3, label.size / 5);
    pen.strokeText(label.text, 0, 0);
    pen.fillStyle = label.color;
    pen.fillText(label.text, 0, 0);
    pen.restore();
  }
  pen.globalAlpha = 1;
}
