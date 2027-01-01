/** 튀는 잉크가 뾰족하지 않은가. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { drawParticles } from '../src/render/particles.ts';
import type { Particle, ParticleShape } from '../src/render/particles.ts';
import type { Scene } from '../src/render/scene.ts';

/** 가루 하나의 윤곽을 이루는 모서리마다 꺾인 각도(rad) */
function corners(shape: ParticleShape, speed: number): number[] {
  const turns: number[] = [];
  let at = [0, 0];
  let heading: number | null = null;
  const go = (fromX: number, fromY: number, toX: number, toY: number): void => {
    if (Math.hypot(toX - fromX, toY - fromY) < 1e-9) return;
    const angle = Math.atan2(toY - fromY, toX - fromX);
    if (heading !== null) turns.push(Math.abs(Math.sin((angle - heading) / 2)) * 2);
    heading = angle;
  };
  const pen = {
    beginPath() {},
    fill() {},
    stroke() {},
    moveTo: (x: number, y: number) => void (at = [x, y]),
    lineTo(x: number, y: number) {
      go(at[0], at[1], x, y);
      at = [x, y];
    },
    quadraticCurveTo(ax: number, ay: number, x: number, y: number) {
      go(at[0], at[1], ax, ay);
      heading = Math.atan2(y - ay, x - ax);
      at = [x, y];
    },
    bezierCurveTo(ax: number, ay: number, bx: number, by: number, x: number, y: number) {
      go(at[0], at[1], ax, ay);
      heading = Math.atan2(y - by, x - bx);
      at = [x, y];
    },
  };
  const [vx, vy] = [speed * 0.6, speed * 0.8];
  const item: Particle = {
    ...{ shape, x: 5, y: 5, vx, vy, size: 3 },
    ...{ color: '#000', life: 1, total: 1, spin: 0 },
  };
  drawParticles({ pen, camera: { x: 0, y: 0 } } as unknown as Scene, [item]);
  assert.ok(turns.length > 0);
  return turns;
}

test('방울 · 튀는 획 · 지우개 똥은 빠를 때나 느릴 때나 모서리가 없다', () => {
  for (const speed of [0, 10, 60, 400]) {
    for (const shape of ['drop', 'dash', 'crumb'] as const) {
      assert.ok(Math.max(...corners(shape, speed)) < 0.2, `${shape} ${speed}`);
    }
  }
});
