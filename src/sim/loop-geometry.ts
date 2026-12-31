/** 잉크 선 자르기와 닫힌 고리 찾기. 계산만 하고 상태는 바꾸지 않는다. */
import { LOOP } from '../data/rules.ts';
import { closestOnSegment, distance, mix, polygonArea } from './geometry.ts';
import type { Point } from './types.ts';

/** 머리에서 거꾸로 재어 maxLength를 넘는 꼬리를 잘라 낸다. 남은 길이를 돌려준다. */
export function trimTrail(points: Point[], maxLength: number): number {
  let length = 0;
  for (let index = points.length - 1; index > 0; index -= 1) {
    const gap = distance(points[index], points[index - 1]);
    if (length + gap >= maxLength) {
      const cut = gap > 0 ? (maxLength - length) / gap : 0;
      points[index - 1] = mix(points[index], points[index - 1], cut);
      points.splice(0, index - 1);
      return maxLength;
    }
    length += gap;
  }
  return length;
}

/** 머리가 지나온 길에 reach만큼 다가갔을 때 생길 수 있는 고리 중 가장 넓은 것 */
export interface LoopCandidate {
  points: Point[];
  area: number;
  /** 머리와 닫히는 자리 사이의 거리 */
  gap: number;
}

/**
 * 닫힐 자리를 찾는다. 머리 뒤 LOOP.skip까지의 길은 보지 않는다.
 * 여러 곳에 닿으면 가장 넓은 고리를 고른다. 플레이어에게 가장 이롭고 눈으로 본 모양과도 맞다.
 * 화면은 더 큰 reach로 불러 '곧 닫힘'을 미리 보여 준다.
 */
export function findLoop(points: readonly Point[], reach: number): LoopCandidate | null {
  const head = points[points.length - 1];
  let best: LoopCandidate | null = null;
  let behind = 0;
  for (let index = points.length - 1; index > 0; index -= 1) {
    const newer = points[index];
    const older = points[index - 1];
    const gap = distance(newer, older);
    const start = behind;
    behind += gap;
    if (behind < LOOP.skip) continue;
    const from = start < LOOP.skip ? mix(newer, older, (LOOP.skip - start) / gap) : newer;
    const join = closestOnSegment(head, from, older);
    const near = distance(head, join);
    if (near > reach) continue;
    const loop = [join, ...points.slice(index)];
    const area = polygonArea(loop);
    if (area >= LOOP.minArea && area > (best?.area ?? 0)) best = { points: loop, area, gap: near };
  }
  return best;
}
