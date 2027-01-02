/** 고리가 닫힐 때의 덤: 별 · 경험치 흡수 · 적 탄 지우기. */
import { PICKUP } from '../../data/rules.ts';
import { addPickup, isWalkedTo } from '../drops.ts';
import { touchesPolygon } from '../geometry.ts';
import type { GameState, Point } from '../types.ts';

/** 보상 별은 주우러 갈 것 없이 이 틱에 먹는다. */
export function dropStar(state: GameState, loop: readonly Point[], value: number): void {
  let x = 0;
  let y = 0;
  for (const point of loop) {
    x += point.x / loop.length;
    y += point.y / loop.length;
  }
  addPickup(state, 'star', x, y, value).absorbed = true;
}

/**
 * 안의 경험치를 이 틱에 먹게 표시한다. 표시한 수를 돌려준다. reach(소용돌이)는 고리 바깥 이만큼 안의 것도
 * 끌려오게 한다. 이쪽은 날아와서 먹히므로 세지 않는다.
 */
export function absorbPickups(state: GameState, loop: readonly Point[], reach = 0): number {
  let absorbed = 0;
  for (const pickup of state.pickups) {
    if (isWalkedTo(pickup.kind)) continue;
    if (!touchesPolygon(pickup, pickup.radius, loop)) {
      if (reach > 0 && touchesPolygon(pickup, pickup.radius + reach, loop)) {
        pickup.pull = Math.max(pickup.pull, PICKUP.pullSpeed);
      }
      continue;
    }
    pickup.absorbed = true;
    absorbed += 1;
  }
  return absorbed;
}

/** 안(과 바깥 reach 안)의 적 탄을 없앤다. 자리는 이벤트에 남겨 화면이 지워지는 것을 보여 주게 한다. */
export function eraseBullets(state: GameState, loop: readonly Point[], reach: number): number {
  const caught = state.hazards.filter(
    (hazard) => hazard.isBullet && touchesPolygon(hazard, reach, loop),
  );
  if (caught.length === 0) return 0;
  state.hazards = state.hazards.filter((hazard) => !caught.includes(hazard));
  for (const { owner, x, y, vx, vy, shape } of caught) {
    const radius = shape.type === 'band' ? shape.width / 2 : shape.radius;
    state.events.push({ type: 'erase', owner, x, y, radius, angle: Math.atan2(vy, vx) });
  }
  return caught.length;
}
