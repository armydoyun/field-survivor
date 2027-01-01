/** 흩어지는 잉크 방울과 지우개 똥. */
import type { Point } from '../sim/types.ts';
import { CRUMB_FILL } from './eraser-crumb.ts';
import { isVisible } from './scene.ts';
import type { Scene } from './scene.ts';
import { TURN } from './sketch.ts';
import type { Pen } from './sketch.ts';

/** ARCHITECTURE.md 6절의 상한 */
export const PARTICLE_LIMIT = 600;
/** 투명도를 이만큼의 단계로 묶어 한 번에 칠한다. */
const SHADES = 4;

/** 방울의 반지름(size의 배) */
const DROP_RADIUS = 0.58;
/** 튀는 획: 앞과 꼬리의 반지름, 가장 긴 반 길이(size의 배), 빠르기(px/초)를 길이로 바꾸는 값 */
const DASH = { head: 0.5, tail: 0.36, longest: 1.7, pace: 90 } as const;
/**
 * 말린 조각의 윤곽(size의 배). long · short는 바깥 · 안쪽 모서리까지의 거리, drop은 그 높이,
 * outer · inner는 휜 정도, tip은 끝의 반원이 나온 만큼이다. 모서리가 매끈하게 이어지도록 맞춘 값이다.
 */
const CRUMB = {
  ...{ long: 1.7, short: 1.4, drop: 0.35, outer: 2.5, inner: 0.6 },
  /** 두 끝의 조절점이 나온 거리 */
  ...{ front: 0.4, back: 0.3 },
} as const;
/** 지우개 똥의 윤곽 굵기(px) */
const CRUMB_EDGE = 1;
/** 곡선 하나로 반원을 그을 때 조절점까지의 거리(반지름의 배) */
const ROUND = 4 / 3;

type Pair = readonly [number, number];

/** drop 둥근 잉크 방울 · crumb 지우개 똥 · dash 끝이 둥근 짧은 획 */
export type ParticleShape = 'drop' | 'crumb' | 'dash';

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
  const { count, speed, color, shape = 'drop', size = 3 } = spec;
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

/** 말린 지우개 똥: 가운데가 도톰하게 휜 조각. 양 끝은 가늘고 둥글다. */
function crumbPath(pen: Pen, { x, y, size, spin }: Particle): void {
  const [ux, uy] = [Math.cos(spin) * size, Math.sin(spin) * size];
  const px = (along: number, over: number) => x + ux * along - uy * over;
  const py = (along: number, over: number) => y + uy * along + ux * over;
  const { long, short, drop, outer, inner, front, back } = CRUMB;
  // 끝의 곡선이 바깥 · 안쪽 모서리와 매끈하게 이어지는 조절점
  const [high, low] = [
    drop - (front * (outer - drop)) / long,
    -drop - (back * (inner + drop)) / short,
  ];
  const [far, near] = [long + front, short + back];
  pen.moveTo(px(-long, drop), py(-long, drop));
  pen.quadraticCurveTo(px(0, outer), py(0, outer), px(long, drop), py(long, drop));
  const [endX, endY] = [px(short, -drop), py(short, -drop)];
  pen.bezierCurveTo(px(far, high), py(far, high), px(near, low), py(near, low), endX, endY);
  pen.quadraticCurveTo(px(0, inner), py(0, inner), px(-short, -drop), py(-short, -drop));
  const [backX, backY] = [px(-long, drop), py(-long, drop)];
  pen.bezierCurveTo(px(-near, low), py(-near, low), px(-far, high), py(-far, high), backX, backY);
}

/**
 * (x, y)에서 (ux, uy) 쪽으로 누운 둥근 획. 앞이 도톰하고 꼬리가 가늘다. half가 0이면 방울이다.
 * 양 끝의 반원을 곡선 하나씩으로 그어, 많이 뿌려도 뾰족한 조각을 그리는 것만큼 싸다.
 */
function blobPath(pen: Pen, at: Point, [ux, uy]: Pair, half: number, [head, tail]: Pair): void {
  const [hx, hy] = [at.x + ux * half, at.y + uy * half];
  const [tx, ty] = [at.x - ux * half, at.y - uy * half];
  const [hr, tr] = [head * ROUND, tail * ROUND];
  pen.moveTo(tx + uy * tail, ty - ux * tail);
  pen.lineTo(hx + uy * head, hy - ux * head);
  pen.bezierCurveTo(
    hx + uy * head + ux * hr,
    hy - ux * head + uy * hr,
    hx - uy * head + ux * hr,
    hy + ux * head + uy * hr,
    hx - uy * head,
    hy + ux * head,
  );
  pen.lineTo(tx - uy * tail, ty + ux * tail);
  pen.bezierCurveTo(
    tx - uy * tail - ux * tr,
    ty + ux * tail - uy * tr,
    tx + uy * tail - ux * tr,
    ty - ux * tail - uy * tr,
    tx + uy * tail,
    ty - ux * tail,
  );
}

function dropPath(pen: Pen, particle: Particle): void {
  const radius = particle.size * DROP_RADIUS;
  blobPath(pen, particle, [1, 0], 0, [radius, radius]);
}

/** 날아가는 쪽으로 눕는다. 느려질수록 짧아져 방울이 된다. */
function dashPath(pen: Pen, particle: Particle): void {
  const { vx, vy, size } = particle;
  const speed = Math.hypot(vx, vy);
  const toward: Pair = speed > 0 ? [vx / speed, vy / speed] : [1, 0];
  const stretch = Math.min(1, speed / DASH.pace / DASH.longest);
  const [head, tail] = [DASH.head * size, (DASH.head - (DASH.head - DASH.tail) * stretch) * size];
  const half = DASH.longest * stretch * size;
  blobPath(pen, particle, toward, half, [head, tail]);
}

const PATHS = { drop: dropPath, crumb: crumbPath, dash: dashPath } as const;

export function drawParticles(scene: Scene, list: readonly Particle[]): void {
  const { pen } = scene;
  const groups = new Map<string, { color: string; shade: number; items: Particle[] }>();
  for (const particle of list) {
    if (!isVisible(scene, particle, 8)) continue;
    const shade = Math.max(1, Math.ceil((particle.life / particle.total) * SHADES));
    const key = `${particle.color}:${shade}:${particle.shape === 'crumb'}`;
    let group = groups.get(key);
    if (!group) {
      group = { color: particle.color, shade, items: [] };
      groups.set(key, group);
    }
    group.items.push(particle);
  }
  for (const { color, shade, items } of groups.values()) {
    const crumbs = items[0].shape === 'crumb';
    pen.globalAlpha = shade / SHADES;
    // 지우개 똥은 옅은 몸에 주어진 색의 윤곽을 두른다.
    pen.fillStyle = crumbs ? CRUMB_FILL : color;
    pen.beginPath();
    for (const particle of items) PATHS[particle.shape](pen, particle);
    pen.fill();
    if (!crumbs) continue;
    pen.strokeStyle = color;
    pen.lineWidth = CRUMB_EDGE;
    pen.stroke();
  }
  pen.globalAlpha = 1;
}
