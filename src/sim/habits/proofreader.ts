/** 교정자 '교정 표시': 잉크 선에 닿은 적에게 ✓가 붙고, 올가미로 지우면 경험치가 두 배다. */
import { PROOF } from '../../data/habits.ts';
import { LOOP } from '../../data/rules.ts';
import type { Enemy, SimContext } from '../types.ts';

export function isChecked(enemy: Readonly<Enemy>, time: number): boolean {
  return (enemy.memory.checked ?? 0) > time;
}

/** 보스는 빼고, 지금 선에 몸이 닿은 적 */
export function proofread(ctx: SimContext): void {
  const { trail, time } = ctx.state;
  if (trail.length === 0) return;
  for (const { x, y } of trail.points) {
    for (const enemy of ctx.near(x, y, LOOP.inkReach)) {
      if (enemy.rank !== 'boss') enemy.memory.checked = time + PROOF.hold;
    }
  }
}
