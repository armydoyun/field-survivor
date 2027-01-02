/** 적의 상태 표시: 자리의 순서와 그 그림. 목록의 차례가 그리는 차례다. */
import { FOE_STATUSES } from '../../data/statuses.ts';
import type { StatusSlot } from '../../data/statuses.ts';
import type { FoeStatusId } from '../../data/schema.ts';
import { foeStatusLeft } from '../../sim/index.ts';
import type { Enemy, Point } from '../../sim/types.ts';
import type { Scene } from '../scene.ts';
import { drawCheck } from './check.ts';
import { drawEllipsis } from './hush.ts';
import { drawStapled } from './stun.ts';

type Draw = (scene: Scene, enemy: Enemy, at: Point, left: number) => void;

const ART: Record<FoeStatusId, Draw> = {
  stun: (scene, { radius }, at) => drawStapled(scene, at, radius),
  check: (scene, { radius, id }, at, left) => drawCheck(scene, at, { radius, seed: id, left }),
  hush: (scene, { radius, id }, at) => drawEllipsis(scene, at, radius, id),
};

const IDS = Object.keys(FOE_STATUSES) as FoeStatusId[];

/** slots 자리에 걸려 있는 상태를 그린다. */
export function drawFoeStatuses(
  scene: Scene,
  enemy: Enemy,
  at: Point,
  slots: readonly StatusSlot[],
): void {
  for (const id of IDS) {
    if (!slots.includes(FOE_STATUSES[id].slot)) continue;
    const left = foeStatusLeft(id, enemy, scene.state.time);
    if (left > 0) ART[id](scene, enemy, at, left);
  }
}
