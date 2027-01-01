/** 내 선의 꾸밈은 세계에 고정되어 있는가: 꼬리가 잘리고 머리가 늘어도 남은 자리는 그대로다. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  anchorsOf,
  dryRuns,
  glueCrumbs,
  restingDashes,
  streakRuns,
} from '../src/render/trail-anchors.ts';
import { trimTrail } from '../src/sim/loop-geometry.ts';
import type { Point } from '../src/sim/types.ts';

/** 굽이치는 선. 토막 길이도 sim처럼 들쭉날쭉하다. */
const line = (count: number): Point[] =>
  Array.from({ length: count }, (_, index) => ({
    x: index * 7 + Math.sin(index) * 2,
    y: Math.sin(index / 5) * 40,
  }));

/** 잘린 토막에서 다시 잰 방향은 끝자리가 다를 수 있어 천분의 1px로 맞춘다. */
const round = (_: string, value: unknown) =>
  typeof value === 'number' ? Math.round(value * 1000) : value;
const keys = (items: readonly unknown[]): string[] =>
  items.map((item) => JSON.stringify(item, round));

/** after의 것은 모두 before나 머리 쪽에 새로 생긴 것이어야 한다. 꼬리 끝의 몇 개만 짧아질 수 있다. */
function kept(before: readonly unknown[], after: readonly unknown[], tail: number): void {
  const known = new Set(keys(before));
  for (const key of keys(after).slice(tail)) assert.ok(known.has(key), key);
}

test('꼬리를 잘라도 남은 구간의 부스러기 · 토막 · 가장자리 자리는 같다', () => {
  const full = line(90);
  for (const length of [500, 480.5, 477, 300]) {
    const cut = [...full];
    trimTrail(cut, length);
    assert.ok(cut.length < full.length);
    const drops = glueCrumbs(full);
    assert.ok(drops.length > 3);
    kept(drops, glueCrumbs(cut), 0);
    // 잘린 자리에 걸친 토막 하나만 짧아진다.
    kept(restingDashes(full), restingDashes(cut), 1);
    kept(anchorsOf(full), anchorsOf(cut), 1);
    for (const side of [-4.5, 0.5, 5]) {
      const points = (runs: Point[][]) => runs.flat();
      kept(points(dryRuns(full, side)), points(dryRuns(cut, side)), 0);
      kept(points(streakRuns(full, side, 1)), points(streakRuns(cut, side, 1)), 0);
    }
  }
});

test('머리가 늘어도 이미 놓인 것은 그대로다', () => {
  const full = line(90);
  const shorter = full.slice(0, 60);
  const remains = (before: readonly unknown[], after: readonly unknown[]): void => {
    const now = new Set(keys(after));
    for (const key of keys(before)) assert.ok(now.has(key), key);
  };
  remains(glueCrumbs(shorter), glueCrumbs(full));
  remains(restingDashes(shorter), restingDashes(full));
  remains(anchorsOf(shorter), anchorsOf(full));
});
